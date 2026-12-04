using AlakWeb.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlakWeb.Api.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class CampanasController : ControllerBase
    {
        private readonly AlakDbContext _context;

        public CampanasController(AlakDbContext context)
        {
            _context = context;
        }

        // GET: api/Campanas
        [HttpGet]
        public async Task<ActionResult<IEnumerable<CampanaSalud>>> GetCampanas()
        {
            return await _context.CampanaSaluds
                .Include(c => c.IdSedeNavigation)
                    .ThenInclude(s => s.IdMunicipioNavigation)
                .Include(c => c.CampanaServicios)
                .Include(c => c.RequisitosPrequirurgico)
                .Include(c => c.Ubicacion)
                .OrderByDescending(c => c.FechaPublicacion)
                .ToListAsync();
        }

        // GET: api/Campanas/5
        [HttpGet("{id}")]
        public async Task<ActionResult<CampanaSalud>> GetCampana(uint id)
        {
            var campana = await _context.CampanaSaluds
                .Include(c => c.IdSedeNavigation)
                    .ThenInclude(s => s.IdMunicipioNavigation)
                .Include(c => c.CampanaServicios)
                .Include(c => c.RequisitosPrequirurgico)
                .Include(c => c.Ubicacion)
                .FirstOrDefaultAsync(c => c.IdCampana == id);

            if (campana == null) return NotFound();
            return campana;
        }

        // POST: api/Campanas
        [HttpPost]
        public async Task<ActionResult<CampanaSalud>> PostCampana(CampanaSalud campana)
        {
            _context.CampanaSaluds.Add(campana);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetCampana), new { id = campana.IdCampana }, campana);
        }

        // POST: api/Campanas/crear-sede
        [HttpPost("crear-sede")]
        public async Task<ActionResult<object>> CrearCampanaSede([FromBody] CrearCampanaDto dto)
        {
            var sede = dto.IdSede.HasValue && dto.IdSede.Value > 0
                ? await _context.Sedes.FindAsync(dto.IdSede.Value)
                : await _context.Sedes.FirstOrDefaultAsync();

            if (sede == null)
                return BadRequest("No existe ninguna sede registrada en la base de datos.");

            if (!DateOnly.TryParse(dto.FechaInicio, out var fechaInicio))
                fechaInicio = DateOnly.FromDateTime(DateTime.Now.AddDays(7));

            if (!DateOnly.TryParse(dto.FechaFin, out var fechaFin))
                fechaFin = fechaInicio;

            if (!TimeOnly.TryParse(dto.HoraApertura, out var horaApertura))
                horaApertura = new TimeOnly(8, 30);

            if (!TimeOnly.TryParse(dto.HoraCierre, out var horaCierre))
                horaCierre = new TimeOnly(14, 0);

            var cupo = dto.CupoMaximo > 0 ? dto.CupoMaximo : 30u;

            var nuevaCampana = new CampanaSalud
            {
                IdSede = sede.IdSede,
                Titulo = dto.Titulo,
                Descripcion = dto.Descripcion,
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
                FechaPublicacion = DateTime.Now
            };

            _context.CampanaSaluds.Add(nuevaCampana);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                idCampana = nuevaCampana.IdCampana,
                titulo = nuevaCampana.Titulo,
                sede = sede.Denominacion,
                fechaInicio = nuevaCampana.FechaInicio.ToString("yyyy-MM-dd"),
                cupoDisponible = nuevaCampana.CupoDisponible,
                estado = nuevaCampana.Estado
            });
        }

        // PATCH: api/Campanas/5/cupo
        [HttpPatch("{id}/cupo")]
        public async Task<ActionResult<object>> ToggleCupoCampana(uint id)
        {
            var campana = await _context.CampanaSaluds.FindAsync(id);
            if (campana == null) return NotFound("Campaña no encontrada.");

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
    }

    public class CrearCampanaDto
    {
        public uint? IdSede { get; set; }
        public string Titulo { get; set; } = string.Empty;
        public string? Descripcion { get; set; }
        public string FechaInicio { get; set; } = string.Empty;
        public string? FechaFin { get; set; }
        public string HoraApertura { get; set; } = "08:30";
        public string HoraCierre { get; set; } = "14:00";
        public bool EsGratuita { get; set; } = true;
        public decimal CuotaRecuperacion { get; set; } = 0m;
        public bool HabilitaCitas { get; set; } = true;
        public uint CupoMaximo { get; set; } = 30;
    }
}