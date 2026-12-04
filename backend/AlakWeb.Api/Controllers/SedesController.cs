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