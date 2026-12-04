using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using AlakWeb.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlakWeb.Api.Controllers
{
    public class CrearSedeDto
    {
        public uint? IdMunicipio { get; set; }
        public string? Municipio { get; set; }
        public string Denominacion { get; set; } = string.Empty;
        public string TipoSede { get; set; } = "CLINICA_PARTICULAR";
        public string Telefono { get; set; } = string.Empty;
        public string CorreoOficial { get; set; } = string.Empty;
        public string? CedulaProfesional { get; set; }
        public string? DependenciaMunicipal { get; set; }
        public string? Direccion { get; set; }
        public string? Responsable { get; set; }
        public List<string>? Servicios { get; set; }
        public string Contrasena { get; set; } = string.Empty;
        public string? ConfirmarContrasena { get; set; }
        public bool AceptaPolitica { get; set; } = true;
    }

    public class RechazarSedeDto
    {
        public string MotivoRechazo { get; set; } = string.Empty;
    }

    public class SedeResponseDto
    {
        public uint IdSede { get; set; }
        public uint IdMunicipio { get; set; }
        public string MunicipioNombre { get; set; } = string.Empty;
        public string Denominacion { get; set; } = string.Empty;
        public string TipoSede { get; set; } = string.Empty;
        public string Telefono { get; set; } = string.Empty;
        public string CorreoOficial { get; set; } = string.Empty;
        public string? CedulaProfesional { get; set; }
        public string? DependenciaMunicipal { get; set; }
        public string? NombramientoOficial { get; set; }
        public string? AvisoFuncionamiento { get; set; }
        public string Estado { get; set; } = string.Empty;
        public string? MotivoRechazo { get; set; }
        public DateTime FechaSolicitud { get; set; }
        public uint? IdUsuarioGestor { get; set; }
    }

    [Route("api/[controller]")]
    [ApiController]
    public class SedesController : ControllerBase
    {
        private readonly AlakDbContext _context;
        private readonly PasswordHasher<Usuario> _passwordHasher;

        public SedesController(AlakDbContext context, PasswordHasher<Usuario> passwordHasher)
        {
            _context = context;
            _passwordHasher = passwordHasher;
        }

        private static SedeResponseDto MapToDto(Sede s) => new()
        {
            IdSede = s.IdSede,
            IdMunicipio = s.IdMunicipio,
            MunicipioNombre = s.IdMunicipioNavigation?.Nombre ?? "Guadalajara",
            Denominacion = s.Denominacion,
            TipoSede = s.TipoSede,
            Telefono = s.Telefono,
            CorreoOficial = s.CorreoOficial,
            CedulaProfesional = s.CedulaProfesional,
            DependenciaMunicipal = s.DependenciaMunicipal,
            NombramientoOficial = s.NombramientoOficial,
            AvisoFuncionamiento = s.AvisoFuncionamiento,
            Estado = s.Estado,
            MotivoRechazo = s.MotivoRechazo,
            FechaSolicitud = s.FechaSolicitud
        };

        // GET: api/Sedes?estado=PENDIENTE
        [Authorize(Roles = "ADMINISTRADOR_GENERAL,REPRESENTANTE_DE_SEDE")]
        [HttpGet]
        public async Task<ActionResult<IEnumerable<SedeResponseDto>>> GetSedes([FromQuery] string? estado)
        {
            var query = _context.Sedes
                .Include(s => s.IdMunicipioNavigation)
                .AsQueryable();

            if (User.IsInRole("REPRESENTANTE_DE_SEDE"))
            {
                if (!uint.TryParse(User.FindFirstValue("idSede"), out var claimSedeId))
                    return Forbid();
                query = query.Where(s => s.IdSede == claimSedeId);
            }

            if (!string.IsNullOrWhiteSpace(estado))
            {
                query = query.Where(s => s.Estado == estado.ToUpper());
            }

            var lista = await query
                .OrderByDescending(s => s.FechaSolicitud)
                .ToListAsync();

            return Ok(lista.Select(MapToDto));
        }

        // GET: api/Sedes/5
        [Authorize(Roles = "ADMINISTRADOR_GENERAL,REPRESENTANTE_DE_SEDE")]
        [HttpGet("{id}")]
        public async Task<ActionResult<SedeResponseDto>> GetSede(uint id)
        {
            if (User.IsInRole("REPRESENTANTE_DE_SEDE"))
            {
                if (!uint.TryParse(User.FindFirstValue("idSede"), out var claimSedeId) || claimSedeId != id)
                    return Forbid();
            }

            var sede = await _context.Sedes
                .Include(s => s.IdMunicipioNavigation)
                .FirstOrDefaultAsync(s => s.IdSede == id);

            if (sede == null) return NotFound();
            return Ok(MapToDto(sede));
        }

        // POST: api/Sedes
        [AllowAnonymous]
        [HttpPost]
        public async Task<ActionResult<SedeResponseDto>> PostSede([FromBody] CrearSedeDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Denominacion) ||
                string.IsNullOrWhiteSpace(dto.Telefono) ||
                string.IsNullOrWhiteSpace(dto.CorreoOficial) ||
                string.IsNullOrWhiteSpace(dto.Contrasena))
            {
                return BadRequest(new { message = "Completa todos los campos obligatorios de la sede y la contraseña de acceso." });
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
                return BadRequest(new { message = "Debes aceptar la política de privacidad para registrar la sede." });
            }

            var correoNormalizado = dto.CorreoOficial.Trim().ToLowerInvariant();
            if (!new EmailAddressAttribute().IsValid(correoNormalizado))
            {
                return BadRequest(new { message = "El formato del correo electrónico no es válido." });
            }

            var correoOcupado = await _context.Usuarios
                .AnyAsync(u => u.Correo.ToLower() == correoNormalizado);
            if (correoOcupado)
            {
                return Conflict(new { message = "Ya existe una cuenta registrada con ese correo electrónico." });
            }

            Municipio? municipio = null;
            if (dto.IdMunicipio.HasValue && dto.IdMunicipio.Value > 0)
            {
                municipio = await _context.Municipios.FindAsync(dto.IdMunicipio.Value);
            }
            else if (!string.IsNullOrWhiteSpace(dto.Municipio))
            {
                var municipioNombre = dto.Municipio.Trim();
                var municipios = await _context.Municipios.ToListAsync();
                municipio = municipios.FirstOrDefault(m =>
                    m.Nombre.Equals(municipioNombre, StringComparison.OrdinalIgnoreCase))
                    ?? municipios.FirstOrDefault(m =>
                        m.Nombre.Contains(municipioNombre, StringComparison.OrdinalIgnoreCase) ||
                        municipioNombre.Contains(m.Nombre, StringComparison.OrdinalIgnoreCase))
                    ?? municipios.FirstOrDefault();
            }

            if (municipio == null)
            {
                return BadRequest(new { message = "El municipio seleccionado no existe." });
            }

            var tipoNormalizado = MapTipoSede(dto.TipoSede);
            var telefonoLimpio = dto.Telefono.Trim();
            if (telefonoLimpio.Length > 15) telefonoLimpio = telefonoLimpio[..15];

            var cedulaLimpia = string.IsNullOrWhiteSpace(dto.CedulaProfesional)
                ? null
                : dto.CedulaProfesional.Trim();
            if (cedulaLimpia != null && cedulaLimpia.Length > 20)
                cedulaLimpia = cedulaLimpia[..20];

            var dependencia = string.IsNullOrWhiteSpace(dto.DependenciaMunicipal)
                ? (dto.Servicios is { Count: > 0 } ? $"Servicios: {string.Join(", ", dto.Servicios)}" : null)
                : dto.DependenciaMunicipal.Trim();
            if (dependencia != null && dependencia.Length > 150)
                dependencia = dependencia[..150];

            await using var transaction = await _context.Database.BeginTransactionAsync();

            var nuevaSede = new Sede
            {
                IdMunicipio = municipio.IdMunicipio,
                Denominacion = dto.Denominacion.Trim().Length > 200
                    ? dto.Denominacion.Trim()[..200]
                    : dto.Denominacion.Trim(),
                TipoSede = tipoNormalizado,
                Telefono = telefonoLimpio,
                CorreoOficial = correoNormalizado,
                CedulaProfesional = cedulaLimpia,
                DependenciaMunicipal = dependencia,
                NombramientoOficial = string.IsNullOrWhiteSpace(dto.Responsable) ? null : dto.Responsable.Trim(),
                AvisoFuncionamiento = string.IsNullOrWhiteSpace(dto.Direccion) ? null : dto.Direccion.Trim(),
                Estado = "PENDIENTE",
                MotivoRechazo = null,
                FechaSolicitud = DateTime.Now
            };

            _context.Sedes.Add(nuevaSede);
            await _context.SaveChangesAsync();

            var nombreGestor = !string.IsNullOrWhiteSpace(dto.Responsable)
                ? dto.Responsable.Trim()
                : nuevaSede.Denominacion;
            if (nombreGestor.Length > 150) nombreGestor = nombreGestor[..150];

            var gestor = new Usuario
            {
                IdSede = nuevaSede.IdSede,
                Nombre = nombreGestor,
                Correo = correoNormalizado,
                Rol = "REPRESENTANTE_DE_SEDE",
                Activo = true,
                AceptaPolitica = true,
                CorreoConfirmado = true,
                FechaRegistro = DateTime.Now
            };
            gestor.ContrasenaHash = _passwordHasher.HashPassword(gestor, dto.Contrasena);

            _context.Usuarios.Add(gestor);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            nuevaSede.IdMunicipioNavigation = municipio;
            var response = MapToDto(nuevaSede);
            response.IdUsuarioGestor = gestor.IdUsuario;
            return CreatedAtAction(nameof(GetSede), new { id = nuevaSede.IdSede }, response);
        }

        // PUT: api/Sedes/5/aprobar
        [Authorize(Roles = "ADMINISTRADOR_GENERAL")]
        [HttpPut("{id}/aprobar")]
        public async Task<ActionResult<SedeResponseDto>> AprobarSede(uint id)
        {
            var sede = await _context.Sedes
                .Include(s => s.IdMunicipioNavigation)
                .FirstOrDefaultAsync(s => s.IdSede == id);

            if (sede == null) return NotFound(new { message = $"Sede #{id} no encontrada." });

            sede.Estado = "APROBADA";
            sede.MotivoRechazo = null;
            sede.FechaVerificacion = DateTime.Now;

            await _context.SaveChangesAsync();
            return Ok(MapToDto(sede));
        }

        // PUT: api/Sedes/5/rechazar
        [Authorize(Roles = "ADMINISTRADOR_GENERAL")]
        [HttpPut("{id}/rechazar")]
        public async Task<ActionResult<SedeResponseDto>> RechazarSede(uint id, [FromBody] RechazarSedeDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto?.MotivoRechazo))
            {
                return BadRequest(new { message = "El motivo de rechazo es obligatorio." });
            }

            var sede = await _context.Sedes
                .Include(s => s.IdMunicipioNavigation)
                .FirstOrDefaultAsync(s => s.IdSede == id);

            if (sede == null) return NotFound(new { message = $"Sede #{id} no encontrada." });

            sede.Estado = "RECHAZADA";
            sede.MotivoRechazo = dto.MotivoRechazo.Trim();
            sede.FechaVerificacion = DateTime.Now;

            await _context.SaveChangesAsync();
            return Ok(MapToDto(sede));
        }

        private static string MapTipoSede(string? type)
        {
            var raw = (type ?? string.Empty).Trim();
            var upper = raw.ToUpperInvariant();
            if (upper is "ORGANIZACION_CIVIL" or "CLINICA_PARTICULAR" or "DEPENDENCIA_GOBIERNO")
                return upper;

            var lower = raw.ToLowerInvariant();
            if (lower.Contains("dependencia") || lower.Contains("gobierno") || lower.Contains("municipal"))
                return "DEPENDENCIA_GOBIERNO";
            if (lower.Contains("clínica") || lower.Contains("clinica") || lower.Contains("particular"))
                return "CLINICA_PARTICULAR";
            return "ORGANIZACION_CIVIL";
        }
    }
}
