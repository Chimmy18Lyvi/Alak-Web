using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using AlakWeb.Api.Models;
using AlakWeb.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlakWeb.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
public class AuthController : ControllerBase
{
    private readonly AlakDbContext _context;
    private readonly JwtTokenService _jwtTokenService;
    private readonly PasswordHasher<Usuario> _passwordHasher;

    public AuthController(
        AlakDbContext context,
        JwtTokenService jwtTokenService,
        PasswordHasher<Usuario> passwordHasher)
    {
        _context = context;
        _jwtTokenService = jwtTokenService;
        _passwordHasher = passwordHasher;
    }

    // POST: api/Auth/register
    // Solo permite registrar cuentas ciudadanas (USUARIO_REGISTRADO).
    // Nunca permite crear cuentas ADMINISTRADOR_GENERAL.
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponseDto>> Register([FromBody] RegisterDto dto)
    {
        if (!string.IsNullOrWhiteSpace(dto.Rol) &&
            dto.Rol.Trim().Equals("ADMINISTRADOR_GENERAL", StringComparison.OrdinalIgnoreCase))
        {
            return StatusCode(StatusCodes.Status403Forbidden,
                new { message = "No está permitido crear usuarios con rol de administrador." });
        }

        if (string.IsNullOrWhiteSpace(dto.Nombre) ||
            string.IsNullOrWhiteSpace(dto.Correo) ||
            string.IsNullOrWhiteSpace(dto.Contrasena))
        {
            return BadRequest(new { message = "Por favor completa todos los campos obligatorios." });
        }

        if (dto.Contrasena.Length < 6)
        {
            return BadRequest(new { message = "La contraseña debe tener al menos 6 caracteres." });
        }

        if (!string.IsNullOrEmpty(dto.ConfirmarContrasena) && dto.Contrasena != dto.ConfirmarContrasena)
        {
            return BadRequest(new { message = "Las contraseñas no coinciden." });
        }

        if (!dto.AceptaPolitica)
        {
            return BadRequest(new { message = "Debes aceptar la política de privacidad para registrarte." });
        }

        var correoNormalizado = dto.Correo.Trim().ToLowerInvariant();
        if (!new EmailAddressAttribute().IsValid(correoNormalizado))
        {
            return BadRequest(new { message = "El formato del correo electrónico no es válido." });
        }

        var existeCorreo = await _context.Usuarios
            .AnyAsync(u => u.Correo.ToLower() == correoNormalizado);

        if (existeCorreo)
        {
            return Conflict(new { message = "Ya existe una cuenta registrada con ese correo electrónico." });
        }

        var nuevoUsuario = new Usuario
        {
            Nombre = dto.Nombre.Trim(),
            Correo = correoNormalizado,
            Rol = "USUARIO_REGISTRADO",
            Activo = true,
            AceptaPolitica = true,
            CorreoConfirmado = true,
            FechaRegistro = DateTime.Now
        };

        nuevoUsuario.ContrasenaHash = _passwordHasher.HashPassword(nuevoUsuario, dto.Contrasena);

        _context.Usuarios.Add(nuevoUsuario);
        await _context.SaveChangesAsync();

        var (token, expiresAt) = _jwtTokenService.GenerateToken(nuevoUsuario);

        return CreatedAtAction(nameof(Me), new AuthResponseDto
        {
            Token = token,
            ExpiresAt = expiresAt,
            Usuario = MapUsuarioDto(nuevoUsuario, null)
        });
    }

    // POST: api/Auth/login
    // Permite iniciar sesión a ciudadanos, representantes de sede y al usuario admin único existente.
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login([FromBody] LoginDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Correo) || string.IsNullOrWhiteSpace(dto.Contrasena))
        {
            return BadRequest(new { message = "Por favor ingresa tu correo y contraseña." });
        }

        var correoNormalizado = dto.Correo.Trim().ToLowerInvariant();
        var usuario = await _context.Usuarios
            .Include(u => u.IdSedeNavigation)
            .FirstOrDefaultAsync(u => u.Correo.ToLower() == correoNormalizado);

        if (usuario == null)
        {
            return Unauthorized(new { message = "Correo o contraseña incorrectos." });
        }

        if (usuario.Activo == false)
        {
            return StatusCode(StatusCodes.Status403Forbidden,
                new { message = "Tu cuenta se encuentra desactivada. Contacta al administrador." });
        }

        if (!VerifyPasswordAndUpgradeIfLegacy(usuario, dto.Contrasena, out var upgraded))
        {
            return Unauthorized(new { message = "Correo o contraseña incorrectos." });
        }

        if (upgraded)
        {
            await _context.SaveChangesAsync();
        }

        var (token, expiresAt) = _jwtTokenService.GenerateToken(usuario);

        return Ok(new AuthResponseDto
        {
            Token = token,
            ExpiresAt = expiresAt,
            Usuario = MapUsuarioDto(usuario, usuario.IdSedeNavigation?.Denominacion)
        });
    }

    // GET: api/Auth/me
    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UsuarioAuthDto>> Me()
    {
        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!uint.TryParse(userIdStr, out var userId))
        {
            return Unauthorized(new { message = "Token inválido." });
        }

        var usuario = await _context.Usuarios
            .Include(u => u.IdSedeNavigation)
            .FirstOrDefaultAsync(u => u.IdUsuario == userId);

        if (usuario == null || usuario.Activo == false)
        {
            return Unauthorized(new { message = "Usuario no encontrado o inactivo." });
        }

        return Ok(MapUsuarioDto(usuario, usuario.IdSedeNavigation?.Denominacion));
    }

    private bool VerifyPasswordAndUpgradeIfLegacy(Usuario usuario, string plainPassword, out bool upgraded)
    {
        upgraded = false;
        try
        {
            var result = _passwordHasher.VerifyHashedPassword(usuario, usuario.ContrasenaHash, plainPassword);
            if (result == PasswordVerificationResult.Success)
                return true;

            if (result == PasswordVerificationResult.SuccessRehashNeeded)
            {
                usuario.ContrasenaHash = _passwordHasher.HashPassword(usuario, plainPassword);
                upgraded = true;
                return true;
            }

            return false;
        }
        catch (FormatException)
        {
            // Compatibilidad con registros demo sin hash en BD (ej. ciudadano@alak.mx)
            if (usuario.ContrasenaHash == plainPassword)
            {
                usuario.ContrasenaHash = _passwordHasher.HashPassword(usuario, plainPassword);
                upgraded = true;
                return true;
            }
            return false;
        }
    }

    private static UsuarioAuthDto MapUsuarioDto(Usuario usuario, string? sedeNombre) => new()
    {
        IdUsuario = usuario.IdUsuario,
        Nombre = usuario.Nombre,
        Correo = usuario.Correo,
        Rol = usuario.Rol,
        IdSede = usuario.IdSede,
        SedeNombre = sedeNombre
    };
}

public class RegisterDto
{
    public string Nombre { get; set; } = string.Empty;
    public string Correo { get; set; } = string.Empty;
    public string Contrasena { get; set; } = string.Empty;
    public string? ConfirmarContrasena { get; set; }
    public bool AceptaPolitica { get; set; } = true;
    public string? Rol { get; set; }
}

public class LoginDto
{
    public string Correo { get; set; } = string.Empty;
    public string Contrasena { get; set; } = string.Empty;
}

public class AuthResponseDto
{
    public string Token { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public UsuarioAuthDto Usuario { get; set; } = new();
}

public class UsuarioAuthDto
{
    public uint IdUsuario { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string Correo { get; set; } = string.Empty;
    public string Rol { get; set; } = string.Empty;
    public uint? IdSede { get; set; }
    public string? SedeNombre { get; set; }
}
