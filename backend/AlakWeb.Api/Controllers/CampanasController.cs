using System.Security.Claims;
using AlakWeb.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlakWeb.Api.Controllers
{
    public class CrearCampanaDto
    {
        public uint IdSede { get; set; }
        public string Titulo { get; set; } = string.Empty;
        public string TipoServicio { get; set; } = "ESTERILIZACION";
        public string? Descripcion { get; set; }
        public string MunicipioNombre { get; set; } = "Guadalajara";
        public string NombreLugar { get; set; } = string.Empty;
        public string Direccion { get; set; } = string.Empty;
        public string FechaInicio { get; set; } = string.Empty;
        public string? FechaFin { get; set; }
        public string HoraApertura { get; set; } = "08:30";
        public string HoraCierre { get; set; } = "14:00";
        public bool EsGratuita { get; set; } = true;
        public decimal CuotaRecuperacion { get; set; } = 0m;
        public bool HabilitaCitas { get; set; } = true;
        public uint CupoMaximo { get; set; } = 30;
        public List<string>? Requisitos { get; set; }
    }

    public class ActualizarHorarioDto
    {
        public string Fecha { get; set; } = string.Empty;
        public string HoraInicio { get; set; } = string.Empty;
        public string HoraFin { get; set; } = string.Empty;
    }

    public class CampanaResponseDto
    {
        public uint IdCampana { get; set; }
        public uint IdSede { get; set; }
        public string SedeNombre { get; set; } = string.Empty;
        public string SedeEstado { get; set; } = string.Empty;
        public string SedeTelefono { get; set; } = string.Empty;
        public string Titulo { get; set; } = string.Empty;
        public string? Descripcion { get; set; }
        public string Municipio { get; set; } = string.Empty;
        public string NombreLugar { get; set; } = string.Empty;
        public string Direccion { get; set; } = string.Empty;
        public string FechaInicio { get; set; } = string.Empty;
        public string FechaFin { get; set; } = string.Empty;
        public string HoraApertura { get; set; } = string.Empty;
        public string HoraCierre { get; set; } = string.Empty;
        public bool EsGratuita { get; set; }
        public decimal CuotaRecuperacion { get; set; }
        public bool HabilitaCitas { get; set; }
        public uint CupoMaximo { get; set; }
        public uint CupoDisponible { get; set; }
        public string Estado { get; set; } = string.Empty;
        public List<string> Servicios { get; set; } = new();
        public List<string> Requisitos { get; set; } = new();
    }

    [Route("api/[controller]")]
    [ApiController]
    public class CampanasController : ControllerBase
    {
        private readonly AlakDbContext _context;

        public CampanasController(AlakDbContext context)
        {
            _context = context;
        }

        private static CampanaResponseDto MapToDto(CampanaSalud c)
        {
            var reqs = new List<string>();
            if (c.RequisitosPrequirurgico != null)
            {
                reqs.Add($"Edad mínima: {c.RequisitosPrequirurgico.EdadMinimaMeses} meses");
                reqs.Add($"Ayuno sólidos: {c.RequisitosPrequirurgico.AyunoSolidosHoras}h / líquidos: {c.RequisitosPrequirurgico.AyunoLiquidosHoras}h");
                if (!string.IsNullOrWhiteSpace(c.RequisitosPrequirurgico.CondicionHigiene))
                    reqs.Add(c.RequisitosPrequirurgico.CondicionHigiene);
                if (!string.IsNullOrWhiteSpace(c.RequisitosPrequirurgico.MedidasTraslado))
                    reqs.Add(c.RequisitosPrequirurgico.MedidasTraslado);
            }
            if (reqs.Count == 0)
            {
                reqs.Add("Mascota sana y limpia");
            }

            return new CampanaResponseDto
            {
                IdCampana = c.IdCampana,
                IdSede = c.IdSede,
                SedeNombre = c.IdSedeNavigation?.Denominacion ?? "Sede ZMG",
                SedeEstado = c.IdSedeNavigation?.Estado ?? "APROBADA",
                SedeTelefono = c.IdSedeNavigation?.Telefono ?? "33 1234 5678",
                Titulo = c.Titulo,
                Descripcion = c.Descripcion,
                Municipio = c.Ubicacion?.IdMunicipioNavigation?.Nombre
                    ?? c.IdSedeNavigation?.IdMunicipioNavigation?.Nombre
                    ?? "Guadalajara",
                NombreLugar = c.Ubicacion?.NombreLugar ?? c.IdSedeNavigation?.Denominacion ?? "Sede Oficial",
                Direccion = c.Ubicacion?.Direccion ?? "Zona Metropolitana de Guadalajara",
                FechaInicio = c.FechaInicio.ToString("yyyy-MM-dd"),
                FechaFin = c.FechaFin.ToString("yyyy-MM-dd"),
                HoraApertura = c.HoraApertura.ToString("HH:mm"),
                HoraCierre = c.HoraCierre.ToString("HH:mm"),
                EsGratuita = c.EsGratuita ?? true,
                CuotaRecuperacion = c.CuotaRecuperacion,
                HabilitaCitas = c.HabilitaCitas ?? true,
                CupoMaximo = c.CupoMaximo,
                CupoDisponible = c.CupoDisponible,
                Estado = c.Estado,
                Servicios = c.CampanaServicios.Select(s => s.Servicio).ToList(),
                Requisitos = reqs
            };
        }

        // GET: api/Campanas?idSede=2
        [AllowAnonymous]
        [HttpGet]
        public async Task<ActionResult<IEnumerable<CampanaResponseDto>>> GetCampanas([FromQuery] uint? idSede)
        {
            var query = _context.CampanaSaluds
                .Include(c => c.IdSedeNavigation)
                    .ThenInclude(s => s.IdMunicipioNavigation)
                .Include(c => c.CampanaServicios)
                .Include(c => c.RequisitosPrequirurgico)
                .Include(c => c.Ubicacion)
                    .ThenInclude(u => u!.IdMunicipioNavigation)
                .AsQueryable();

            if (idSede.HasValue && idSede.Value > 0)
            {
                query = query.Where(c => c.IdSede == idSede.Value);
            }
            else
            {
                query = query.Where(c =>
                    c.VisiblePublico &&
                    (c.Estado == "ACTIVA" || c.Estado == "CUPO_LLENO" || c.Estado == "REPORTADA"));
            }

            var lista = await query
                .OrderByDescending(c => c.FechaPublicacion)
                .ToListAsync();

            return Ok(lista.Select(MapToDto));
        }

        // GET: api/Campanas/5
        [AllowAnonymous]
        [HttpGet("{id}")]
        public async Task<ActionResult<CampanaResponseDto>> GetCampana(uint id)
        {
            var campana = await _context.CampanaSaluds
                .Include(c => c.IdSedeNavigation)
                    .ThenInclude(s => s.IdMunicipioNavigation)
                .Include(c => c.CampanaServicios)
                .Include(c => c.RequisitosPrequirurgico)
                .Include(c => c.Ubicacion)
                    .ThenInclude(u => u!.IdMunicipioNavigation)
                .FirstOrDefaultAsync(c => c.IdCampana == id);

            if (campana == null) return NotFound();
            return Ok(MapToDto(campana));
        }

        // POST: api/Campanas/crear-sede
        [Authorize(Roles = "ADMINISTRADOR_GENERAL,REPRESENTANTE_DE_SEDE")]
        [HttpPost("crear-sede")]
        public async Task<ActionResult<CampanaResponseDto>> CrearCampanaSede([FromBody] CrearCampanaDto dto)
        {
            var sedeIdObjetivo = dto.IdSede;
            if (User.IsInRole("REPRESENTANTE_DE_SEDE"))
            {
                if (!uint.TryParse(User.FindFirstValue("idSede"), out var claimSedeId))
                    return Forbid();
                if (sedeIdObjetivo > 0 && sedeIdObjetivo != claimSedeId)
                    return Forbid();
                sedeIdObjetivo = claimSedeId;
            }

            var sede = sedeIdObjetivo > 0
                ? await _context.Sedes.Include(s => s.IdMunicipioNavigation).FirstOrDefaultAsync(s => s.IdSede == sedeIdObjetivo)
                : await _context.Sedes.Include(s => s.IdMunicipioNavigation).FirstOrDefaultAsync(s => s.Estado == "APROBADA");

            if (sede == null)
                return BadRequest(new { message = "La sede seleccionada no existe." });

            if (sede.Estado != "APROBADA")
                return BadRequest(new { message = $"La sede '{sede.Denominacion}' aún no está aprobada (estado: {sede.Estado})." });

            if (string.IsNullOrWhiteSpace(dto.Titulo))
                return BadRequest(new { message = "El título de la campaña es obligatorio." });

            if (!DateOnly.TryParse(dto.FechaInicio, out var fechaInicio))
                fechaInicio = DateOnly.FromDateTime(DateTime.Now.AddDays(7));

            if (!DateOnly.TryParse(dto.FechaFin, out var fechaFin) || fechaFin < fechaInicio)
                fechaFin = fechaInicio;

            if (!TimeOnly.TryParse(dto.HoraApertura, out var horaApertura))
                horaApertura = new TimeOnly(8, 30);

            if (!TimeOnly.TryParse(dto.HoraCierre, out var horaCierre) || horaCierre <= horaApertura)
                horaCierre = horaApertura.AddHours(5);

            var cupo = dto.CupoMaximo > 0 ? dto.CupoMaximo : 30u;

            var nuevaCampana = new CampanaSalud
            {
                IdSede = sede.IdSede,
                Titulo = dto.Titulo.Trim(),
                Descripcion = string.IsNullOrWhiteSpace(dto.Descripcion)
                    ? $"Jornada organizada por {sede.Denominacion}"
                    : dto.Descripcion.Trim(),
                FechaInicio = fechaInicio,
                FechaFin = fechaFin,
                HoraApertura = horaApertura,
                HoraCierre = horaCierre,
                EsGratuita = dto.EsGratuita,
                CuotaRecuperacion = dto.EsGratuita ? 0m : dto.CuotaRecuperacion,
                HabilitaCitas = dto.HabilitaCitas,
                CupoMaximo = cupo,
                CupoDisponible = cupo,
                Estado = "ACTIVA",
                VisiblePublico = true,
                FechaPublicacion = DateTime.Now
            };

            _context.CampanaSaluds.Add(nuevaCampana);
            await _context.SaveChangesAsync();

            // 1. Guardar Ubicación física
            var municipio = await _context.Municipios
                .FirstOrDefaultAsync(m => m.Nombre.ToLower() == (dto.MunicipioNombre ?? "").Trim().ToLower())
                ?? sede.IdMunicipioNavigation
                ?? await _context.Municipios.FirstAsync();

            var ubicacion = new Ubicacion
            {
                IdCampana = nuevaCampana.IdCampana,
                IdMunicipio = municipio.IdMunicipio,
                NombreLugar = string.IsNullOrWhiteSpace(dto.NombreLugar) ? sede.Denominacion : dto.NombreLugar.Trim(),
                Direccion = string.IsNullOrWhiteSpace(dto.Direccion) ? "Instalaciones de la sede" : dto.Direccion.Trim()
            };
            _context.Ubicacions.Add(ubicacion);

            // 2. Guardar Servicio
            var servicioValido = NormalizarServicio(dto.TipoServicio);
            _context.CampanaServicios.Add(new CampanaServicio
            {
                IdCampana = nuevaCampana.IdCampana,
                Servicio = servicioValido
            });

            // 3. Guardar Requisitos Prequirúrgicos
            var reqTexto = dto.Requisitos != null && dto.Requisitos.Count > 0
                ? string.Join(" · ", dto.Requisitos)
                : "Mascota sana y limpia";

            _context.RequisitosPrequirurgicos.Add(new RequisitosPrequirurgico
            {
                IdCampana = nuevaCampana.IdCampana,
                EdadMinimaMeses = 4,
                PesoMinimoKg = 2.0m,
                AyunoSolidosHoras = servicioValido == "ESTERILIZACION" ? (byte)8 : (byte)0,
                AyunoLiquidosHoras = servicioValido == "ESTERILIZACION" ? (byte)4 : (byte)0,
                CondicionHigiene = reqTexto,
                MedidasTraslado = "Transportadora o correa segura"
            });

            await _context.SaveChangesAsync();

            nuevaCampana.IdSedeNavigation = sede;
            ubicacion.IdMunicipioNavigation = municipio;
            nuevaCampana.Ubicacion = ubicacion;

            return Ok(MapToDto(nuevaCampana));
        }

        // PATCH: api/Campanas/5/cupo
        [Authorize(Roles = "ADMINISTRADOR_GENERAL,REPRESENTANTE_DE_SEDE")]
        [HttpPatch("{id}/cupo")]
        public async Task<ActionResult<object>> ToggleCupoCampana(uint id)
        {
            var campana = await _context.CampanaSaluds.FindAsync(id);
            if (campana == null) return NotFound(new { message = "Campaña no encontrada." });

            if (User.IsInRole("REPRESENTANTE_DE_SEDE"))
            {
                if (!uint.TryParse(User.FindFirstValue("idSede"), out var claimSedeId) || campana.IdSede != claimSedeId)
                    return Forbid();
            }

            if (campana.CupoDisponible > 0)
            {
                campana.CupoDisponible = 0;
                campana.Estado = "CUPO_LLENO";
            }
            else
            {
                campana.CupoDisponible = campana.CupoMaximo > 0 ? campana.CupoMaximo : 30u;
                campana.Estado = "ACTIVA";
            }

            await _context.SaveChangesAsync();
            return Ok(new
            {
                idCampana = campana.IdCampana,
                cupoDisponible = campana.CupoDisponible,
                estado = campana.Estado
            });
        }

        // PATCH: api/Campanas/5/horario
        [Authorize(Roles = "ADMINISTRADOR_GENERAL,REPRESENTANTE_DE_SEDE")]
        [HttpPatch("{id}/horario")]
        public async Task<ActionResult<CampanaResponseDto>> ActualizarHorario(
            uint id,
            [FromBody] ActualizarHorarioDto dto)
        {
            var campana = await _context.CampanaSaluds
                .Include(c => c.IdSedeNavigation)
                    .ThenInclude(s => s.IdMunicipioNavigation)
                .Include(c => c.CampanaServicios)
                .Include(c => c.RequisitosPrequirurgico)
                .Include(c => c.Ubicacion)
                    .ThenInclude(u => u!.IdMunicipioNavigation)
                .FirstOrDefaultAsync(c => c.IdCampana == id);

            if (campana == null)
                return NotFound(new { message = "Campaña no encontrada." });

            if (User.IsInRole("REPRESENTANTE_DE_SEDE"))
            {
                if (!uint.TryParse(User.FindFirstValue("idSede"), out var claimSedeId) ||
                    campana.IdSede != claimSedeId)
                    return Forbid();
            }

            if (!DateOnly.TryParse(dto.Fecha, out var nuevaFecha))
                return BadRequest(new { message = "Fecha inválida. Usa formato YYYY-MM-DD." });

            if (!TimeOnly.TryParse(dto.HoraInicio, out var horaInicio) ||
                !TimeOnly.TryParse(dto.HoraFin, out var horaFin))
            {
                return BadRequest(new { message = "Formato de hora inválido. Usa HH:mm." });
            }

            if (horaFin <= horaInicio)
                return BadRequest(new { message = "La hora de fin debe ser posterior a la hora de inicio." });

            campana.FechaInicio = nuevaFecha;
            campana.FechaFin = nuevaFecha;
            campana.HoraApertura = horaInicio;
            campana.HoraCierre = horaFin;

            await _context.SaveChangesAsync();
            return Ok(MapToDto(campana));
        }

        private static string NormalizarServicio(string? tipo)
        {
            var t = (tipo ?? "").ToUpperInvariant();
            if (t.Contains("ESTERILIZ")) return "ESTERILIZACION";
            if (t.Contains("VACUN") || t.Contains("ANTIRR")) return "VACUNACION_ANTIRRABICA";
            if (t.Contains("DESPARASIT")) return "DESPARASITACION";
            return "CONSULTA";
        }
    }
}