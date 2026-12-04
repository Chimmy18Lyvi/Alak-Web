using AlakWeb.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlakWeb.Api.Controllers
{
    public class CrearSedeDto
    {
        public uint IdMunicipio { get; set; }
        public string Denominacion { get; set; } = string.Empty;
        public string TipoSede { get; set; } = "CLINICA_PARTICULAR";
        public string Telefono { get; set; } = string.Empty;
        public string CorreoOficial { get; set; } = string.Empty;
        public string? CedulaProfesional { get; set; }
        public string? DependenciaMunicipal { get; set; }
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
        public string Estado { get; set; } = string.Empty;
        public string? MotivoRechazo { get; set; }
        public DateTime FechaSolicitud { get; set; }
    }

    [Route("api/[controller]")]
    [ApiController]
    public class SedesController : ControllerBase
    {
        private readonly AlakDbContext _context;

        public SedesController(AlakDbContext context)
        {
            _context = context;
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
            Estado = s.Estado,
            MotivoRechazo = s.MotivoRechazo,
            FechaSolicitud = s.FechaSolicitud
        };

        // GET: api/Sedes?estado=PENDIENTE
        [HttpGet]
        public async Task<ActionResult<IEnumerable<SedeResponseDto>>> GetSedes([FromQuery] string? estado)
        {
            var query = _context.Sedes
                .Include(s => s.IdMunicipioNavigation)
                .AsQueryable();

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
        [HttpGet("{id}")]
        public async Task<ActionResult<SedeResponseDto>> GetSede(uint id)
        {
            var sede = await _context.Sedes
                .Include(s => s.IdMunicipioNavigation)
                .FirstOrDefaultAsync(s => s.IdSede == id);

            if (sede == null) return NotFound();
            return Ok(MapToDto(sede));
        }

        // POST: api/Sedes
        [HttpPost]
        public async Task<ActionResult<SedeResponseDto>> PostSede([FromBody] CrearSedeDto dto)
        {
            var municipio = await _context.Municipios.FindAsync(dto.IdMunicipio);
            if (municipio == null)
            {
                return BadRequest(new { message = "El municipio seleccionado no existe." });
            }

            var tiposValidos = new[] { "ORGANIZACION_CIVIL", "CLINICA_PARTICULAR", "DEPENDENCIA_GOBIERNO" };
            var tipoNormalizado = tiposValidos.Contains(dto.TipoSede) ? dto.TipoSede : "CLINICA_PARTICULAR";

            var nuevaSede = new Sede
            {
                IdMunicipio = dto.IdMunicipio,
                Denominacion = dto.Denominacion.Trim(),
                TipoSede = tipoNormalizado,
                Telefono = dto.Telefono.Trim(),
                CorreoOficial = dto.CorreoOficial.Trim(),
                CedulaProfesional = string.IsNullOrWhiteSpace(dto.CedulaProfesional) ? null : dto.CedulaProfesional.Trim(),
                DependenciaMunicipal = string.IsNullOrWhiteSpace(dto.DependenciaMunicipal) ? null : dto.DependenciaMunicipal.Trim(),
                Estado = "PENDIENTE",
                MotivoRechazo = null,
                FechaSolicitud = DateTime.Now
            };

            _context.Sedes.Add(nuevaSede);
            await _context.SaveChangesAsync();

            nuevaSede.IdMunicipioNavigation = municipio;
            return CreatedAtAction(nameof(GetSede), new { id = nuevaSede.IdSede }, MapToDto(nuevaSede));
        }

        // PUT: api/Sedes/5/aprobar
        [HttpPut("{id}/aprobar")]
        public async Task<ActionResult<SedeResponseDto>> AprobarSede(uint id)
        {
            var sede = await _context.Sedes
                .Include(s => s.IdMunicipioNavigation)
                .FirstOrDefaultAsync(s => s.IdSede == id);

            if (sede == null) return NotFound(new { message = $"Sede #{id} no encontrada." });

            sede.Estado = "APROBADA";
            sede.MotivoRechazo = null;

            await _context.SaveChangesAsync();
            return Ok(MapToDto(sede));
        }

        // PUT: api/Sedes/5/rechazar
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

            await _context.SaveChangesAsync();
            return Ok(MapToDto(sede));
        }
    }
}