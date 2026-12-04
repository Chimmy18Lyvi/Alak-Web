using System.Globalization;
using System.Security.Claims;
using AlakWeb.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlakWeb.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
public class ModeracionController : ControllerBase
{
    private readonly AlakDbContext _context;

    public ModeracionController(AlakDbContext context)
    {
        _context = context;
    }

    // GET: api/Moderacion/campanas
    [Authorize(Roles = "ADMINISTRADOR_GENERAL")]
    [HttpGet("campanas")]
    public async Task<ActionResult<IEnumerable<AuditCampaignDto>>> GetCampanasAuditoria(
        [FromQuery] string? search,
        [FromQuery] string? tipo,
        [FromQuery] string? municipio,
        [FromQuery] string? status)
    {
        var list = await QueryAuditableCampaigns()
            .OrderByDescending(c => c.FechaPublicacion)
            .ToListAsync();

        var mapped = list.Select(MapToAuditDto).AsEnumerable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var q = search.Trim().ToLowerInvariant();
            mapped = mapped.Where(c =>
                c.Titulo.ToLowerInvariant().Contains(q) ||
                c.Sede.ToLowerInvariant().Contains(q) ||
                c.Municipio.ToLowerInvariant().Contains(q));
        }

        if (!string.IsNullOrWhiteSpace(tipo) && tipo != "Todos")
        {
            mapped = mapped.Where(c => c.Tipo.Equals(tipo, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(municipio) && municipio != "Todos")
        {
            mapped = mapped.Where(c => c.Municipio.Equals(municipio, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(status) && status != "todos")
        {
            mapped = mapped.Where(c => c.Status.Equals(status, StringComparison.OrdinalIgnoreCase));
        }

        return Ok(mapped.ToList());
    }

    // GET: api/Moderacion/campanas/5
    [Authorize(Roles = "ADMINISTRADOR_GENERAL")]
    [HttpGet("campanas/{id}")]
    public async Task<ActionResult<AuditCampaignDto>> GetCampanaAuditoria(uint id)
    {
        var campana = await QueryAuditableCampaigns()
            .FirstOrDefaultAsync(c => c.IdCampana == id);

        if (campana == null) return NotFound(new { message = "Campaña no encontrada." });
        return Ok(MapToAuditDto(campana));
    }

    // PATCH: api/Moderacion/campanas/5/visibilidad
    [Authorize(Roles = "ADMINISTRADOR_GENERAL")]
    [HttpPatch("campanas/{id}/visibilidad")]
    public async Task<ActionResult<AuditCampaignDto>> ToggleVisibilidad(
        uint id,
        [FromBody] ToggleVisibilidadDto dto)
    {
        var campana = await QueryAuditableCampaigns()
            .FirstOrDefaultAsync(c => c.IdCampana == id);

        if (campana == null) return NotFound(new { message = "Campaña no encontrada." });

        campana.VisiblePublico = dto.VisiblePublico;
        var accion = dto.VisiblePublico ? "MOSTRAR" : "OCULTAR";
        var justificacion = string.IsNullOrWhiteSpace(dto.Motivo)
            ? (dto.VisiblePublico ? "Campaña restaurada al catálogo público" : "Campaña ocultada del catálogo público")
            : dto.Motivo.Trim();

        await RegistrarAccionAsync(campana.IdCampana, accion, justificacion);
        await _context.SaveChangesAsync();

        var refreshed = await QueryAuditableCampaigns().FirstAsync(c => c.IdCampana == id);
        return Ok(MapToAuditDto(refreshed));
    }

    // PUT: api/Moderacion/campanas/5/contenido
    [Authorize(Roles = "ADMINISTRADOR_GENERAL")]
    [HttpPut("campanas/{id}/contenido")]
    public async Task<ActionResult<AuditCampaignDto>> EditarContenido(
        uint id,
        [FromBody] EditarContenidoCampanaDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Titulo))
            return BadRequest(new { message = "El título de la campaña es obligatorio." });

        var campana = await QueryAuditableCampaigns()
            .FirstOrDefaultAsync(c => c.IdCampana == id);

        if (campana == null) return NotFound(new { message = "Campaña no encontrada." });

        campana.Titulo = dto.Titulo.Trim().Length > 200 ? dto.Titulo.Trim()[..200] : dto.Titulo.Trim();
        campana.Descripcion = string.IsNullOrWhiteSpace(dto.Descripcion) ? null : dto.Descripcion.Trim();

        await RegistrarAccionAsync(campana.IdCampana, "EDITAR", "Datos de campaña editados por administrador");
        await _context.SaveChangesAsync();

        var refreshed = await QueryAuditableCampaigns().FirstAsync(c => c.IdCampana == id);
        return Ok(MapToAuditDto(refreshed));
    }

    // PATCH: api/Moderacion/campanas/5/suspender
    [Authorize(Roles = "ADMINISTRADOR_GENERAL")]
    [HttpPatch("campanas/{id}/suspender")]
    public async Task<ActionResult<AuditCampaignDto>> Suspender(
        uint id,
        [FromBody] MotivoModeracionDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto?.Motivo))
            return BadRequest(new { message = "El motivo de suspensión es obligatorio." });

        var campana = await QueryAuditableCampaigns()
            .FirstOrDefaultAsync(c => c.IdCampana == id);

        if (campana == null) return NotFound(new { message = "Campaña no encontrada." });

        campana.Estado = "SUSPENDIDA";
        campana.VisiblePublico = false;

        var justif = dto.Motivo.Trim();
        if (justif.Length > 500) justif = justif[..500];

        await RegistrarAccionAsync(campana.IdCampana, "SUSPENDER", justif);
        await _context.SaveChangesAsync();

        var refreshed = await QueryAuditableCampaigns().FirstAsync(c => c.IdCampana == id);
        return Ok(MapToAuditDto(refreshed));
    }

    // PATCH: api/Moderacion/campanas/5/archivar
    [Authorize(Roles = "ADMINISTRADOR_GENERAL")]
    [HttpPatch("campanas/{id}/archivar")]
    public async Task<ActionResult<AuditCampaignDto>> Archivar(
        uint id,
        [FromBody] MotivoModeracionDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto?.Motivo))
            return BadRequest(new { message = "El motivo para archivar es obligatorio." });

        var campana = await QueryAuditableCampaigns()
            .FirstOrDefaultAsync(c => c.IdCampana == id);

        if (campana == null) return NotFound(new { message = "Campaña no encontrada." });

        campana.Estado = "ARCHIVADA";
        campana.VisiblePublico = false;

        var justif = dto.Motivo.Trim();
        if (justif.Length > 500) justif = justif[..500];

        await RegistrarAccionAsync(campana.IdCampana, "ARCHIVAR", justif);
        await _context.SaveChangesAsync();

        var refreshed = await QueryAuditableCampaigns().FirstAsync(c => c.IdCampana == id);
        return Ok(MapToAuditDto(refreshed));
    }

    // PATCH: api/Moderacion/campanas/5/reactivar
    [Authorize(Roles = "ADMINISTRADOR_GENERAL")]
    [HttpPatch("campanas/{id}/reactivar")]
    public async Task<ActionResult<AuditCampaignDto>> Reactivar(uint id)
    {
        var campana = await QueryAuditableCampaigns()
            .FirstOrDefaultAsync(c => c.IdCampana == id);

        if (campana == null) return NotFound(new { message = "Campaña no encontrada." });

        campana.Estado = campana.CupoDisponible == 0 ? "CUPO_LLENO" : "ACTIVA";
        campana.VisiblePublico = true;

        await RegistrarAccionAsync(campana.IdCampana, "REACTIVAR", "Campaña reactivada y publicada nuevamente");
        await _context.SaveChangesAsync();

        var refreshed = await QueryAuditableCampaigns().FirstAsync(c => c.IdCampana == id);
        return Ok(MapToAuditDto(refreshed));
    }

    // POST: api/Moderacion/campanas/5/reportes
    [AllowAnonymous]
    [HttpPost("campanas/{id}/reportes")]
    public async Task<ActionResult<object>> CrearReporteCiudadano(
        uint id,
        [FromBody] CrearReporteDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto?.Tipo) || string.IsNullOrWhiteSpace(dto?.Descripcion))
            return BadRequest(new { message = "Selecciona un motivo y describe la irregularidad." });

        var campana = await _context.CampanaSaluds.FindAsync(id);
        if (campana == null) return NotFound(new { message = "Campaña no encontrada." });

        uint? authUserId = null;
        string? authName = null;
        if (uint.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid))
        {
            authUserId = uid;
            authName = User.FindFirstValue(ClaimTypes.Name);
        }

        var autor = !string.IsNullOrWhiteSpace(dto.Autor)
            ? dto.Autor.Trim()
            : (!string.IsNullOrWhiteSpace(authName) ? authName : "Usuario anónimo");
        if (autor.Length > 150) autor = autor[..150];

        var reporte = new ReporteCampana
        {
            IdCampana = campana.IdCampana,
            IdUsuario = authUserId,
            Autor = autor,
            Tipo = dto.Tipo.Trim().Length > 100 ? dto.Tipo.Trim()[..100] : dto.Tipo.Trim(),
            Descripcion = dto.Descripcion.Trim(),
            Fecha = DateTime.Now
        };
        _context.ReporteCampanas.Add(reporte);

        if (campana.Estado is "ACTIVA" or "CUPO_LLENO")
        {
            campana.Estado = "REPORTADA";
        }

        var actorId = authUserId ?? await ResolveFallbackUserIdAsync();
        if (actorId > 0)
        {
            _context.RegistroModeracions.Add(new RegistroModeracion
            {
                IdUsuario = actorId,
                IdCampana = campana.IdCampana,
                Accion = "REVISAR",
                Justificacion = $"Reporte ciudadano: {reporte.Tipo}",
                Fecha = DateTime.Now
            });
        }

        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetCampanaAuditoria), new { id = campana.IdCampana }, new
        {
            id = reporte.IdReporte,
            autor = reporte.Autor,
            fecha = FormatFecha(reporte.Fecha),
            tipo = reporte.Tipo,
            descripcion = reporte.Descripcion
        });
    }

    private IQueryable<CampanaSalud> QueryAuditableCampaigns() =>
        _context.CampanaSaluds
            .Include(c => c.IdSedeNavigation)
                .ThenInclude(s => s.IdMunicipioNavigation)
            .Include(c => c.Ubicacion)
                .ThenInclude(u => u!.IdMunicipioNavigation)
            .Include(c => c.CampanaServicios)
            .Include(c => c.ReporteCampanas)
            .Include(c => c.RegistroModeracions)
                .ThenInclude(r => r.IdUsuarioNavigation);

    private async Task RegistrarAccionAsync(uint idCampana, string accion, string? justificacion)
    {
        uint actorId = 0;
        if (uint.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid))
        {
            actorId = uid;
        }
        else
        {
            actorId = await ResolveFallbackUserIdAsync();
        }

        if (actorId == 0) return;

        _context.RegistroModeracions.Add(new RegistroModeracion
        {
            IdUsuario = actorId,
            IdCampana = idCampana,
            Accion = accion,
            Justificacion = justificacion,
            Fecha = DateTime.Now
        });
    }

    private async Task<uint> ResolveFallbackUserIdAsync()
    {
        var admin = await _context.Usuarios.FirstOrDefaultAsync(u => u.Rol == "ADMINISTRADOR_GENERAL");
        if (admin != null) return admin.IdUsuario;
        var any = await _context.Usuarios.FirstOrDefaultAsync();
        return any?.IdUsuario ?? 0;
    }

    private static AuditCampaignDto MapToAuditDto(CampanaSalud c)
    {
        var servicio = c.CampanaServicios.FirstOrDefault()?.Servicio ?? "ESTERILIZACION";
        var tipoLabel = servicio switch
        {
            "VACUNACION" or "VACUNACION_ANTIRRABICA" => "Vacunación antirrábica",
            "DESPARASITACION" => "Desparasitación",
            "CONSULTA" => "Consulta preventiva",
            _ => "Esterilización"
        };

        var status = c.Estado switch
        {
            "REPORTADA" => "reportada",
            "SUSPENDIDA" => "suspendida",
            "ARCHIVADA" or "CONCLUIDA" or "CANCELADA" => "archivada",
            _ => "activa"
        };

        var reportes = c.ReporteCampanas
            .OrderByDescending(r => r.Fecha)
            .Select(r => new CampaignReportDto
            {
                Id = r.IdReporte,
                Autor = r.Autor,
                Fecha = FormatFecha(r.Fecha),
                Tipo = r.Tipo,
                Descripcion = r.Descripcion
            })
            .ToList();

        var historial = c.RegistroModeracions
            .OrderBy(r => r.Fecha)
            .Select(r => new AuditHistoryEntryDto
            {
                Fecha = FormatFecha(r.Fecha),
                Accion = FormatAccionLabel(r.Accion, r.Justificacion),
                Admin = r.IdUsuarioNavigation?.Nombre ?? "Admin General"
            })
            .ToList();

        if (historial.Count == 0)
        {
            historial.Add(new AuditHistoryEntryDto
            {
                Fecha = FormatFecha(c.FechaPublicacion),
                Accion = "Campaña publicada",
                Admin = "Sistema"
            });
        }

        return new AuditCampaignDto
        {
            Id = c.IdCampana,
            Titulo = c.Titulo,
            Sede = c.IdSedeNavigation?.Denominacion ?? "Sede ZMG",
            SedeVerificada = c.IdSedeNavigation?.Estado == "APROBADA",
            Tipo = tipoLabel,
            Municipio = c.Ubicacion?.IdMunicipioNavigation?.Nombre
                ?? c.IdSedeNavigation?.IdMunicipioNavigation?.Nombre
                ?? "Guadalajara",
            FechaPublicacion = FormatFecha(c.FechaPublicacion),
            FechaCampana = FormatDateOnly(c.FechaInicio),
            Horario = $"{c.HoraApertura:HH:mm} – {c.HoraCierre:HH:mm}",
            Ubicacion = c.Ubicacion != null
                ? $"{c.Ubicacion.NombreLugar}, {c.Ubicacion.Direccion}"
                : (c.IdSedeNavigation?.Denominacion ?? "Zona Metropolitana de Guadalajara"),
            Costo = (c.EsGratuita ?? true) && c.CuotaRecuperacion == 0
                ? "100% Gratuito"
                : $"${c.CuotaRecuperacion:0.##} MXN cuota de recuperación",
            Status = status,
            VisiblePublico = c.VisiblePublico,
            Reportes = reportes,
            Historial = historial,
            Descripcion = c.Descripcion ?? "Jornada de salud animal registrada en Alak'."
        };
    }

    private static string FormatAccionLabel(string accion, string? justificacion)
    {
        var baseText = accion switch
        {
            "OCULTAR" => "Ocultada del catálogo",
            "MOSTRAR" => "Restaurada al catálogo",
            "EDITAR" => "Contenido editado",
            "SUSPENDER" => "Suspendida",
            "ARCHIVAR" => "Archivada",
            "REACTIVAR" => "Campaña reactivada",
            "REVISAR" => "En revisión",
            "APROBAR" => "Aprobada",
            "RECHAZAR" => "Rechazada",
            _ => accion
        };
        return string.IsNullOrWhiteSpace(justificacion)
            ? baseText
            : $"{baseText}: {justificacion}";
    }

    private static string FormatFecha(DateTime dt) =>
        dt.ToString("dd MMM yyyy", new CultureInfo("es-MX"));

    private static string FormatDateOnly(DateOnly d) =>
        d.ToDateTime(TimeOnly.MinValue).ToString("dd MMM yyyy", new CultureInfo("es-MX"));
}

public class ToggleVisibilidadDto
{
    public bool VisiblePublico { get; set; }
    public string? Motivo { get; set; }
}

public class EditarContenidoCampanaDto
{
    public string Titulo { get; set; } = string.Empty;
    public string? Descripcion { get; set; }
}

public class MotivoModeracionDto
{
    public string Motivo { get; set; } = string.Empty;
}

public class CrearReporteDto
{
    public string? Autor { get; set; }
    public string Tipo { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
}

public class AuditCampaignDto
{
    public uint Id { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string Sede { get; set; } = string.Empty;
    public bool SedeVerificada { get; set; }
    public string Tipo { get; set; } = string.Empty;
    public string Municipio { get; set; } = string.Empty;
    public string FechaPublicacion { get; set; } = string.Empty;
    public string FechaCampana { get; set; } = string.Empty;
    public string Horario { get; set; } = string.Empty;
    public string Ubicacion { get; set; } = string.Empty;
    public string Costo { get; set; } = string.Empty;
    public string Status { get; set; } = "activa";
    public bool VisiblePublico { get; set; } = true;
    public List<CampaignReportDto> Reportes { get; set; } = new();
    public List<AuditHistoryEntryDto> Historial { get; set; } = new();
    public string Descripcion { get; set; } = string.Empty;
}

public class CampaignReportDto
{
    public uint Id { get; set; }
    public string Autor { get; set; } = string.Empty;
    public string Fecha { get; set; } = string.Empty;
    public string Tipo { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
}

public class AuditHistoryEntryDto
{
    public string Fecha { get; set; } = string.Empty;
    public string Accion { get; set; } = string.Empty;
    public string Admin { get; set; } = string.Empty;
}
