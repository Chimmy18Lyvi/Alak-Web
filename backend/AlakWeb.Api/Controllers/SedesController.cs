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

    [Route("api/[controller]")]
    [ApiController]
    public class SedesController : ControllerBase
    {
        private readonly AlakDbContext _context;

        public SedesController(AlakDbContext context)
        {
            _context = context;
        }

        // GET: api/Sedes?estado=PENDIENTE
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Sede>>> GetSedes([FromQuery] string? estado)
        {
            var query = _context.Sedes
                .Include(s => s.IdMunicipioNavigation)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(estado))
            {
                query = query.Where(s => s.Estado == estado.ToUpper());
            }

            return await query.OrderByDescending(s => s.FechaSolicitud).ToListAsync();
        }

        // GET: api/Sedes/5
        [HttpGet("{id}")]
        public async Task<ActionResult<Sede>> GetSede(uint id)
        {
            var sede = await _context.Sedes
                .Include(s => s.IdMunicipioNavigation)
                .FirstOrDefaultAsync(s => s.IdSede == id);

            if (sede == null) return NotFound();
            return sede;
        }

        // POST: api/Sedes
        [HttpPost]
        public async Task<ActionResult<Sede>> PostSede([FromBody] CrearSedeDto dto)
        {
            var municipioExiste = await _context.Municipios.AnyAsync(m => m.IdMunicipio == dto.IdMunicipio);
            if (!municipioExiste)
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
                FechaSolicitud = DateTime.Now
            };

            _context.Sedes.Add(nuevaSede);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetSede), new { id = nuevaSede.IdSede }, nuevaSede);
        }
    }
}