using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using AlakWeb.Api.Models;
using AlakWeb.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlakWeb.Api.Controllers
{
    public class DocumentoSedeUploadDto
    {
        public string Tipo { get; set; } = "CEDULA_PROFESIONAL";
        public string NombreArchivo { get; set; } = string.Empty;
        public string ContenidoBase64 { get; set; } = string.Empty;
        public string? Formato { get; set; }
    }

    public class DocumentoSedeResponseDto
    {
        public uint IdDocumento { get; set; }
        public uint IdSede { get; set; }
        public string Tipo { get; set; } = string.Empty;
        public string NombreArchivo { get; set; } = string.Empty;
        public string Formato { get; set; } = string.Empty;
        public uint TamanoBytes { get; set; }
        public string RutaAlmacenamiento { get; set; } = string.Empty;
        public DateTime FechaCarga { get; set; }
    }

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
        public string? ArchivoBase64 { get; set; }
        public string? NombreArchivo { get; set; }
        public string? TipoDocumento { get; set; }
        public List<DocumentoSedeUploadDto>? Documentos { get; set; }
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
        public List<DocumentoSedeResponseDto> Documentos { get; set; } = new();
    }

    [Route("api/[controller]")]
    [ApiController]
    public class SedesController : ControllerBase
    {
        private readonly AlakDbContext _context;
        private readonly PasswordHasher<Usuario> _passwordHasher;
        private readonly BlobStorageService _blobStorage;

        public SedesController(
            AlakDbContext context,
            PasswordHasher<Usuario> passwordHasher,
            BlobStorageService blobStorage)
        {
            _context = context;
            _passwordHasher = passwordHasher;
            _blobStorage = blobStorage;
        }

        private static DocumentoSedeResponseDto MapDocToDto(DocumentoSede d) => new()
        {
            IdDocumento = d.IdDocumento,
            IdSede = d.IdSede,
            Tipo = d.Tipo,
            NombreArchivo = d.NombreArchivo,
            Formato = d.Formato,
            TamanoBytes = d.TamanoBytes,
            RutaAlmacenamiento = d.RutaAlmacenamiento,
            FechaCarga = d.FechaCarga
        };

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
            FechaSolicitud = s.FechaSolicitud,
            Documentos = s.DocumentoSedes
                .OrderByDescending(d => d.FechaCarga)
                .Select(MapDocToDto)
                .ToList()
        };

        // GET: api/Sedes?estado=PENDIENTE
        [Authorize(Roles = "ADMINISTRADOR_GENERAL,REPRESENTANTE_DE_SEDE")]
        [HttpGet]
        public async Task<ActionResult<IEnumerable<SedeResponseDto>>> GetSedes([FromQuery] string? estado)
        {
            var query = _context.Sedes
                .Include(s => s.IdMunicipioNavigation)
                .Include(s => s.DocumentoSedes)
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
                .Include(s => s.DocumentoSedes)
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

            List<(string Tipo, ParsedBase64Document Parsed)> parsedDocs;
            try
            {
                parsedDocs = ParseIncomingDocuments(dto);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }

            if (parsedDocs.Count > 0 && !_blobStorage.IsConfigured)
            {
                return StatusCode(500, new { message = "Azure Blob Storage no está configurado en el servidor." });
            }

            await using var transaction = await _context.Database.BeginTransactionAsync();
            var uploadedBlobs = new List<string>();

            try
            {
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

                foreach (var (tipoDoc, parsed) in parsedDocs)
                {
                    var blobName = await _blobStorage.UploadAsync(
                        nuevaSede.IdSede,
                        tipoDoc,
                        parsed.Formato,
                        parsed.Bytes);
                    uploadedBlobs.Add(blobName);

                    var docEntity = new DocumentoSede
                    {
                        IdSede = nuevaSede.IdSede,
                        Tipo = tipoDoc,
                        NombreArchivo = parsed.NombreArchivo,
                        Formato = parsed.Formato,
                        TamanoBytes = (uint)parsed.Bytes.Length,
                        RutaAlmacenamiento = blobName,
                        FechaCarga = DateTime.Now
                    };
                    _context.DocumentoSedes.Add(docEntity);
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                nuevaSede.IdMunicipioNavigation = municipio;
                var response = MapToDto(nuevaSede);
                response.IdUsuarioGestor = gestor.IdUsuario;
                return CreatedAtAction(nameof(GetSede), new { id = nuevaSede.IdSede }, response);
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                foreach (var blob in uploadedBlobs)
                {
                    await _blobStorage.DeleteIfExistsAsync(blob);
                }
                return StatusCode(502, new { message = $"Error al registrar la sede o subir archivos a Azure Storage: {ex.Message}" });
            }
        }

        // GET: api/Sedes/5/documentos
        [Authorize(Roles = "ADMINISTRADOR_GENERAL,REPRESENTANTE_DE_SEDE")]
        [HttpGet("{id}/documentos")]
        public async Task<ActionResult<IEnumerable<DocumentoSedeResponseDto>>> GetDocumentosSede(uint id)
        {
            if (!CanAccessSede(id))
                return Forbid();

            var sedeExiste = await _context.Sedes.AnyAsync(s => s.IdSede == id);
            if (!sedeExiste)
                return NotFound(new { message = $"Sede #{id} no encontrada." });

            var docs = await _context.DocumentoSedes
                .Where(d => d.IdSede == id)
                .OrderByDescending(d => d.FechaCarga)
                .ToListAsync();

            return Ok(docs.Select(MapDocToDto));
        }

        // POST: api/Sedes/5/documentos
        [Authorize(Roles = "ADMINISTRADOR_GENERAL,REPRESENTANTE_DE_SEDE")]
        [HttpPost("{id}/documentos")]
        public async Task<ActionResult<DocumentoSedeResponseDto>> SubirDocumentoSede(
            uint id,
            [FromBody] DocumentoSedeUploadDto dto)
        {
            if (!CanAccessSede(id))
                return Forbid();

            var sedeExiste = await _context.Sedes.AnyAsync(s => s.IdSede == id);
            if (!sedeExiste)
                return NotFound(new { message = $"Sede #{id} no encontrada." });

            ParsedBase64Document parsed;
            string tipoNormalizado;
            try
            {
                parsed = _blobStorage.ParseBase64Document(dto.NombreArchivo, dto.ContenidoBase64, dto.Formato);
                tipoNormalizado = MapTipoDocumento(dto.Tipo);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }

            if (!_blobStorage.IsConfigured)
                return StatusCode(500, new { message = "Azure Blob Storage no está configurado en el servidor." });

            string? blobName = null;
            try
            {
                blobName = await _blobStorage.UploadAsync(id, tipoNormalizado, parsed.Formato, parsed.Bytes);

                var doc = new DocumentoSede
                {
                    IdSede = id,
                    Tipo = tipoNormalizado,
                    NombreArchivo = parsed.NombreArchivo,
                    Formato = parsed.Formato,
                    TamanoBytes = (uint)parsed.Bytes.Length,
                    RutaAlmacenamiento = blobName,
                    FechaCarga = DateTime.Now
                };

                _context.DocumentoSedes.Add(doc);
                await _context.SaveChangesAsync();

                return CreatedAtAction(
                    nameof(DescargarDocumentoSede),
                    new { id, idDocumento = doc.IdDocumento },
                    MapDocToDto(doc));
            }
            catch (Exception ex)
            {
                if (blobName != null)
                {
                    await _blobStorage.DeleteIfExistsAsync(blobName);
                }
                return StatusCode(502, new { message = $"Error al subir documento a Azure Storage: {ex.Message}" });
            }
        }

        // GET: api/Sedes/5/documentos/10/archivo
        [Authorize(Roles = "ADMINISTRADOR_GENERAL,REPRESENTANTE_DE_SEDE")]
        [HttpGet("{id}/documentos/{idDocumento}/archivo")]
        public async Task<IActionResult> DescargarDocumentoSede(uint id, uint idDocumento)
        {
            if (!CanAccessSede(id))
                return Forbid();

            var doc = await _context.DocumentoSedes
                .FirstOrDefaultAsync(d => d.IdSede == id && d.IdDocumento == idDocumento);

            if (doc == null)
                return NotFound(new { message = "Documento no encontrado." });

            try
            {
                var blob = await _blobStorage.DownloadAsync(doc.RutaAlmacenamiento);
                if (blob == null)
                    return NotFound(new { message = "El archivo ya no existe en Azure Blob Storage." });

                return File(blob.Value.Stream, blob.Value.ContentType, doc.NombreArchivo);
            }
            catch (Exception ex)
            {
                return StatusCode(502, new { message = $"Error al obtener archivo desde Azure Storage: {ex.Message}" });
            }
        }

        // PUT: api/Sedes/5/aprobar
        [Authorize(Roles = "ADMINISTRADOR_GENERAL")]
        [HttpPut("{id}/aprobar")]
        public async Task<ActionResult<SedeResponseDto>> AprobarSede(uint id)
        {
            var sede = await _context.Sedes
                .Include(s => s.IdMunicipioNavigation)
                .Include(s => s.DocumentoSedes)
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
                .Include(s => s.DocumentoSedes)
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

        private bool CanAccessSede(uint idSede)
        {
            if (User.IsInRole("ADMINISTRADOR_GENERAL"))
                return true;

            if (User.IsInRole("REPRESENTANTE_DE_SEDE"))
                return uint.TryParse(User.FindFirstValue("idSede"), out var claimSedeId) && claimSedeId == idSede;

            return false;
        }

        private List<(string Tipo, ParsedBase64Document Parsed)> ParseIncomingDocuments(CrearSedeDto dto)
        {
            var items = new List<DocumentoSedeUploadDto>();

            if (dto.Documentos is { Count: > 0 })
            {
                items.AddRange(dto.Documentos.Where(d => !string.IsNullOrWhiteSpace(d.ContenidoBase64)));
            }

            if (!string.IsNullOrWhiteSpace(dto.ArchivoBase64))
            {
                items.Add(new DocumentoSedeUploadDto
                {
                    Tipo = string.IsNullOrWhiteSpace(dto.TipoDocumento) ? "CEDULA_PROFESIONAL" : dto.TipoDocumento,
                    NombreArchivo = dto.NombreArchivo ?? string.Empty,
                    ContenidoBase64 = dto.ArchivoBase64
                });
            }

            var parsedList = new List<(string Tipo, ParsedBase64Document Parsed)>();
            foreach (var item in items)
            {
                var tipo = MapTipoDocumento(item.Tipo);
                var parsed = _blobStorage.ParseBase64Document(item.NombreArchivo, item.ContenidoBase64, item.Formato);
                parsedList.Add((tipo, parsed));
            }

            return parsedList;
        }

        private static string MapTipoDocumento(string? tipo)
        {
            var upper = (tipo ?? string.Empty).Trim().ToUpperInvariant();
            return upper switch
            {
                "CEDULA_PROFESIONAL" or "ACTA_CONSTITUTIVA" or "AVISO_FUNCIONAMIENTO" or "NOMBRAMIENTO_OFICIAL" or "OTRO" => upper,
                _ => "OTRO"
            };
        }
    }
}
