using System.Security.Claims;
using AlakWeb.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlakWeb.Api.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class CitasController : ControllerBase
    {
        private readonly AlakDbContext _context;

        public CitasController(AlakDbContext context)
        {
            _context = context;
        }

        // GET: api/Citas
        [Authorize(Roles = "ADMINISTRADOR_GENERAL,REPRESENTANTE_DE_SEDE")]
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Citum>>> GetCitas()
        {
            var query = _context.Cita
                .Include(c => c.IdCampanaNavigation)
                .Include(c => c.IdMascotaNavigation)
                .Include(c => c.IdUsuarioNavigation)
                .AsQueryable();

            if (User.IsInRole("REPRESENTANTE_DE_SEDE"))
            {
                if (!uint.TryParse(User.FindFirstValue("idSede"), out var claimSedeId))
                    return Forbid();
                query = query.Where(c => c.IdCampanaNavigation.IdSede == claimSedeId);
            }

            return await query.ToListAsync();
        }

        // GET: api/Citas/ALAK-GDL-2026-0102
        [Authorize(Roles = "ADMINISTRADOR_GENERAL,REPRESENTANTE_DE_SEDE")]
        [HttpGet("{folio}")]
        public async Task<ActionResult<Citum>> GetCita(string folio)
        {
            var cita = await _context.Cita
                .Include(c => c.IdCampanaNavigation)
                .Include(c => c.IdMascotaNavigation)
                .FirstOrDefaultAsync(c => c.Folio == folio);

            if (cita == null) return NotFound();

            if (User.IsInRole("REPRESENTANTE_DE_SEDE"))
            {
                if (!uint.TryParse(User.FindFirstValue("idSede"), out var claimSedeId) ||
                    cita.IdCampanaNavigation.IdSede != claimSedeId)
                    return Forbid();
            }

            return cita;
        }

        // POST: api/Citas
        [Authorize]
        [HttpPost]
        public async Task<ActionResult<Citum>> PostCita(Citum cita)
        {
            if (string.IsNullOrWhiteSpace(cita.Folio))
            {
                cita.Folio = $"ALAK-GDL-{DateTime.Now:yyyy}-{Random.Shared.Next(1000, 9999)}";
            }

            _context.Cita.Add(cita);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetCita), new { folio = cita.Folio }, cita);
        }

        // POST: api/Citas/agendar-publico
        [AllowAnonymous]
        [HttpPost("agendar-publico")]
        public async Task<ActionResult<object>> AgendarCitaPublica([FromBody] AgendarPublicoDto dto)
        {
            var campana = await _context.CampanaSaluds
                .Include(c => c.IdSedeNavigation)
                .FirstOrDefaultAsync(c => c.IdCampana == dto.CampaignId);

            if (campana == null) return BadRequest("La campaña especificada no existe.");
            if (!campana.VisiblePublico || campana.Estado is "SUSPENDIDA" or "ARCHIVADA" or "CANCELADA")
                return BadRequest("La campaña no está disponible para agendar citas.");
            if (campana.CupoDisponible == 0) return BadRequest("La campaña ya no tiene cupo disponible.");

            // Usa el usuario autenticado si viene en el JWT; de lo contrario usa un usuario ciudadano por defecto
            Usuario? usuario = null;
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (uint.TryParse(userIdClaim, out var authUserId))
            {
                usuario = await _context.Usuarios.FirstOrDefaultAsync(u => u.IdUsuario == authUserId && u.Activo != false);
            }

            usuario ??= await _context.Usuarios
                .FirstOrDefaultAsync(u => u.Rol == "USUARIO_REGISTRADO");

            if (usuario == null)
            {
                usuario = new Usuario
                {
                    Nombre = "Ciudadano Alak",
                    Correo = "ciudadano@alak.mx",
                    ContrasenaHash = "demo123",
                    Rol = "USUARIO_REGISTRADO",
                    Activo = true,
                    AceptaPolitica = true,
                    CorreoConfirmado = true,
                    FechaRegistro = DateTime.Now
                };
                _context.Usuarios.Add(usuario);
                await _context.SaveChangesAsync();
            }

            // Crea el registro de la mascota tolerando campos opcionales/nulos
            var species = dto.PetSpecies ?? "PERRO";
            var ageStr = dto.PetAge ?? "";
            var weightStr = dto.PetWeight ?? "";

            var mascota = new Mascotum
            {
                IdUsuario = usuario.IdUsuario,
                Nombre = string.IsNullOrWhiteSpace(dto.PetName) ? "Mascota" : dto.PetName,
                Especie = species.ToUpper().Contains("GATO") ? "GATO" : "PERRO",
                EdadAproxMeses = ushort.TryParse(new string(ageStr.Where(char.IsDigit).ToArray()), out var m) && m > 0 ? m : (ushort)12,
                PesoKg = decimal.TryParse(new string(weightStr.Where(c => char.IsDigit(c) || c == '.').ToArray()), out var p) && p > 0 ? p : 10.0m
            };
            _context.Mascota.Add(mascota);
            await _context.SaveChangesAsync();

            var slotLimpio = string.IsNullOrWhiteSpace(dto.Slot) ? null : dto.Slot.Trim();
            if (slotLimpio != null && slotLimpio.Length > 20)
                slotLimpio = slotLimpio[..20];

            var folio = $"ALAK-GDL-{DateTime.Now:yyyy}-{Random.Shared.Next(1000, 9999)}";
            var nuevaCita = new Citum
            {
                Folio = folio,
                IdUsuario = usuario.IdUsuario,
                IdCampana = campana.IdCampana,
                IdMascota = mascota.IdMascota,
                FechaReserva = DateTime.Now,
                Estado = "CONFIRMADA",
                AceptaCompromisoAyuno = dto.Fasting,
                HorarioSlot = slotLimpio
            };

            campana.CupoDisponible -= 1;
            if (campana.CupoDisponible == 0) campana.Estado = "CUPO_LLENO";

            _context.Cita.Add(nuevaCita);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                folio = nuevaCita.Folio,
                campaignId = campana.IdCampana,
                campaignTitle = campana.Titulo,
                location = campana.IdSedeNavigation?.Denominacion ?? "Sede ZMG",
                date = campana.FechaInicio.ToString("yyyy-MM-dd"),
                slot = dto.Slot,
                createdAt = nuevaCita.FechaReserva.ToString("O")
            });
        }

        // GET: api/Citas/detalle/ALAK-GDL-2026-0102
        [Authorize(Roles = "ADMINISTRADOR_GENERAL,REPRESENTANTE_DE_SEDE")]
        [HttpGet("detalle/{folio}")]
        public async Task<ActionResult<object>> GetDetalleFolio(string folio)
        {
            var cita = await _context.Cita
                .Include(c => c.IdCampanaNavigation)
                    .ThenInclude(camp => camp.IdSedeNavigation)
                .Include(c => c.IdMascotaNavigation)
                .Include(c => c.IdUsuarioNavigation)
                .FirstOrDefaultAsync(c => c.Folio == folio.Trim().ToUpper());

            if (cita == null) return NotFound("Folio no encontrado.");

            if (User.IsInRole("REPRESENTANTE_DE_SEDE"))
            {
                if (!uint.TryParse(User.FindFirstValue("idSede"), out var claimSedeId) ||
                    cita.IdCampanaNavigation?.IdSede != claimSedeId)
                    return Forbid();
            }

            return Ok(new
            {
                folio = cita.Folio,
                estado = cita.Estado,
                fechaReserva = cita.FechaReserva,
                horario = cita.HorarioSlot,
                aceptaCompromisoAyuno = cita.AceptaCompromisoAyuno,
                campana = cita.IdCampanaNavigation?.Titulo,
                sede = cita.IdCampanaNavigation?.IdSedeNavigation?.Denominacion,
                fechaCampana = cita.IdCampanaNavigation?.FechaInicio.ToString("yyyy-MM-dd"),
                mascota = new
                {
                    nombre = cita.IdMascotaNavigation?.Nombre,
                    especie = cita.IdMascotaNavigation?.Especie,
                    edadMeses = cita.IdMascotaNavigation?.EdadAproxMeses,
                    pesoKg = cita.IdMascotaNavigation?.PesoKg
                },
                tutor = cita.IdUsuarioNavigation?.Nombre
            });
        }

        // PATCH: api/Citas/ALAK-GDL-2026-0102/estado
        [Authorize(Roles = "ADMINISTRADOR_GENERAL,REPRESENTANTE_DE_SEDE")]
        [HttpPatch("{folio}/estado")]
        public async Task<ActionResult<object>> ActualizarEstadoCita(string folio, [FromBody] CambiarEstadoCitaDto dto)
        {
            var cita = await _context.Cita
                .Include(c => c.IdCampanaNavigation)
                .FirstOrDefaultAsync(c => c.Folio == folio.Trim().ToUpper());

            if (cita == null) return NotFound("Folio no encontrado.");

            if (User.IsInRole("REPRESENTANTE_DE_SEDE"))
            {
                if (!uint.TryParse(User.FindFirstValue("idSede"), out var claimSedeId) ||
                    cita.IdCampanaNavigation?.IdSede != claimSedeId)
                    return Forbid();
            }

            var nuevoEstado = dto.Estado.Trim().ToUpper();
            var validos = new[] { "CONFIRMADA", "CANCELADA", "ATENDIDA", "NO_ASISTIO" };
            if (!validos.Contains(nuevoEstado))
                return BadRequest("Estado inválido. Usa: CONFIRMADA, CANCELADA, ATENDIDA o NO_ASISTIO.");

            // Si se cancela una cita activa, devuelve 1 lugar a la campaña
            if (nuevoEstado == "CANCELADA" && cita.Estado != "CANCELADA" && cita.IdCampanaNavigation != null)
            {
                cita.IdCampanaNavigation.CupoDisponible += 1;
                if (cita.IdCampanaNavigation.Estado == "CUPO_LLENO")
                    cita.IdCampanaNavigation.Estado = "ACTIVA";
            }

            cita.Estado = nuevoEstado;
            await _context.SaveChangesAsync();

            return Ok(new { folio = cita.Folio, estado = cita.Estado });
        }

        // GET: api/Citas/mis-citas
        [Authorize]
        [HttpGet("mis-citas")]
        public async Task<ActionResult<IEnumerable<object>>> GetMisCitas()
        {
            if (!uint.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
                return Unauthorized(new { message = "Sesión inválida." });

            var citas = await _context.Cita
                .Include(c => c.IdCampanaNavigation)
                    .ThenInclude(camp => camp.IdSedeNavigation)
                .Include(c => c.IdCampanaNavigation)
                    .ThenInclude(camp => camp.Ubicacion)
                .Include(c => c.IdMascotaNavigation)
                .Where(c => c.IdUsuario == userId)
                .OrderByDescending(c => c.FechaReserva)
                .ToListAsync();

            return Ok(citas.Select(c => new
            {
                folio = c.Folio,
                estado = c.Estado,
                fechaReserva = c.FechaReserva.ToString("O"),
                horario = c.HorarioSlot,
                aceptaCompromisoAyuno = c.AceptaCompromisoAyuno,
                campanaId = c.IdCampana,
                campana = c.IdCampanaNavigation?.Titulo ?? "Campaña",
                fechaCampana = c.IdCampanaNavigation?.FechaInicio.ToString("yyyy-MM-dd") ?? "",
                horaCampana = c.IdCampanaNavigation != null
                    ? $"{c.IdCampanaNavigation.HoraApertura:HH:mm} - {c.IdCampanaNavigation.HoraCierre:HH:mm}"
                    : "",
                sede = c.IdCampanaNavigation?.IdSedeNavigation?.Denominacion ?? "Sede Oficial",
                direccion = c.IdCampanaNavigation?.Ubicacion?.Direccion
                    ?? c.IdCampanaNavigation?.IdSedeNavigation?.DependenciaMunicipal
                    ?? "Zona Metropolitana de Guadalajara",
                mascota = new
                {
                    nombre = c.IdMascotaNavigation?.Nombre ?? "Mascota",
                    especie = c.IdMascotaNavigation?.Especie ?? "PERRO",
                    edadMeses = c.IdMascotaNavigation?.EdadAproxMeses ?? 12,
                    pesoKg = c.IdMascotaNavigation?.PesoKg ?? 10.0m
                }
            }));
        }

        // PATCH: api/Citas/mis-citas/ALAK-GDL-2026-0102/cancelar
        [Authorize]
        [HttpPatch("mis-citas/{folio}/cancelar")]
        public async Task<ActionResult<object>> CancelarMiCita(string folio)
        {
            if (!uint.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
                return Unauthorized(new { message = "Sesión inválida." });

            var cita = await _context.Cita
                .Include(c => c.IdCampanaNavigation)
                .FirstOrDefaultAsync(c => c.Folio == folio.Trim().ToUpper());

            if (cita == null)
                return NotFound(new { message = "Cita no encontrada." });

            if (cita.IdUsuario != userId)
                return Forbid();

            if (cita.Estado != "CONFIRMADA")
                return BadRequest(new { message = "Solo se pueden cancelar citas con estado CONFIRMADA." });

            cita.Estado = "CANCELADA";
            if (cita.IdCampanaNavigation != null)
            {
                cita.IdCampanaNavigation.CupoDisponible += 1;
                if (cita.IdCampanaNavigation.Estado == "CUPO_LLENO")
                    cita.IdCampanaNavigation.Estado = "ACTIVA";
            }

            await _context.SaveChangesAsync();
            return Ok(new { folio = cita.Folio, estado = cita.Estado });
        }
    }

    public class AgendarPublicoDto
    {
        public uint CampaignId { get; set; }
        public string Slot { get; set; } = string.Empty;
        public string? PetName { get; set; }
        public string? PetSpecies { get; set; }
        public string? PetAge { get; set; }
        public string? PetWeight { get; set; }
        public bool Fasting { get; set; }
        public bool Healthy { get; set; }
    }

    public class CambiarEstadoCitaDto
    {
        public string Estado { get; set; } = string.Empty;
    }
}