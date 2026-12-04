using AlakWeb.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlakWeb.Api.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SedesController : ControllerBase
    {
        private readonly AlakDbContext _context;

        public SedesController(AlakDbContext context)
        {
            _context = context;
        }

        // GET: api/Sedes
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Sede>>> GetSedes()
        {
            return await _context.Sedes
                .Include(s => s.IdMunicipioNavigation)
                .OrderByDescending(s => s.FechaSolicitud)
                .ToListAsync();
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
        public async Task<ActionResult<Sede>> PostSede(Sede sede)
        {
            _context.Sedes.Add(sede);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetSede), new { id = sede.IdSede }, sede);
        }

        // POST: api/Sedes/solicitud
        [HttpPost("solicitud")]
        public async Task<ActionResult<object>> SolicitarSede([FromBody] SolicitarSedeDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.OrgName) ||
                string.IsNullOrWhiteSpace(dto.Type) ||
                string.IsNullOrWhiteSpace(dto.Municipio) ||
                string.IsNullOrWhiteSpace(dto.Phone) ||
                string.IsNullOrWhiteSpace(dto.Email))
            {
                return BadRequest(new { message = "Completa todos los campos obligatorios de la sede." });
            }

            var municipioNombre = dto.Municipio.Trim();
            var municipios = await _context.Municipios.ToListAsync();
            var municipio = municipios.FirstOrDefault(m =>
                m.Nombre.Equals(municipioNombre, StringComparison.OrdinalIgnoreCase))
                ?? municipios.FirstOrDefault(m =>
                    m.Nombre.Contains(municipioNombre, StringComparison.OrdinalIgnoreCase) ||
                    municipioNombre.Contains(m.Nombre, StringComparison.OrdinalIgnoreCase))
                ?? municipios.FirstOrDefault();

            if (municipio == null)
            {
                return BadRequest(new { message = "No hay municipios registrados en la base de datos." });
            }

            var tipoSede = MapTipoSede(dto.Type);
            var telefonoLimpio = dto.Phone.Trim();
            if (telefonoLimpio.Length > 15) telefonoLimpio = telefonoLimpio[..15];

            var cedulaLimpia = string.IsNullOrWhiteSpace(dto.Cedula) ? null : dto.Cedula.Trim();
            if (cedulaLimpia != null && cedulaLimpia.Length > 20) cedulaLimpia = cedulaLimpia[..20];

            var infoExtra = string.Join(" · ", new[]
            {
                string.IsNullOrWhiteSpace(dto.ContactName) ? null : $"Resp: {dto.ContactName.Trim()}",
                string.IsNullOrWhiteSpace(dto.Address) ? null : dto.Address.Trim(),
                dto.Services is { Count: > 0 } ? $"Servicios: {string.Join(", ", dto.Services)}" : null
            }.Where(x => x != null));

            if (infoExtra.Length > 150) infoExtra = infoExtra[..150];

            var nuevaSede = new Sede
            {
                IdMunicipio = municipio.IdMunicipio,
                Denominacion = dto.OrgName.Trim().Length > 200 ? dto.OrgName.Trim()[..200] : dto.OrgName.Trim(),
                TipoSede = tipoSede,
                Telefono = telefonoLimpio,
                CorreoOficial = dto.Email.Trim().ToLowerInvariant(),
                CedulaProfesional = cedulaLimpia,
                NombramientoOficial = string.IsNullOrWhiteSpace(dto.ContactName) ? null : dto.ContactName.Trim(),
                AvisoFuncionamiento = string.IsNullOrWhiteSpace(dto.Address) ? null : dto.Address.Trim(),
                DependenciaMunicipal = string.IsNullOrWhiteSpace(infoExtra) ? null : infoExtra,
                Estado = "PENDIENTE",
                FechaSolicitud = DateTime.Now
            };

            _context.Sedes.Add(nuevaSede);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetSede), new { id = nuevaSede.IdSede }, new
            {
                id = nuevaSede.IdSede,
                entidad = nuevaSede.Denominacion,
                tipo = dto.Type,
                municipio = municipio.Nombre,
                telefono = nuevaSede.Telefono,
                email = nuevaSede.CorreoOficial,
                cedula = nuevaSede.CedulaProfesional ?? "PENDIENTE",
                responsable = dto.ContactName,
                direccion = dto.Address,
                status = "pendiente",
                fechaIngreso = nuevaSede.FechaSolicitud.ToString("yyyy-MM-dd")
            });
        }

        private static string MapTipoSede(string type)
        {
            var normalized = type.Trim().ToLowerInvariant();
            if (normalized.Contains("dependencia") || normalized.Contains("gobierno") || normalized.Contains("municipal"))
                return "DEPENDENCIA_GOBIERNO";
            if (normalized.Contains("clínica") || normalized.Contains("clinica") || normalized.Contains("particular"))
                return "CLINICA_PARTICULAR";
            return "ORGANIZACION_CIVIL";
        }
    }

    public class SolicitarSedeDto
    {
        public string OrgName { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public string Municipio { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Cedula { get; set; } = string.Empty;
        public List<string> Services { get; set; } = new();
        public string ContactName { get; set; } = string.Empty;
    }
}