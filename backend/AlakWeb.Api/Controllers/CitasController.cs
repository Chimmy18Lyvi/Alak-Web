using AlakWeb.Api.Models;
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
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Citum>>> GetCitas()
        {
            return await _context.Cita
                .Include(c => c.IdCampanaNavigation)
                .Include(c => c.IdMascotaNavigation)
                .Include(c => c.IdUsuarioNavigation)
                .ToListAsync();
        }

        // GET: api/Citas/ALAK-GDL-2026-0102
        [HttpGet("{folio}")]
        public async Task<ActionResult<Citum>> GetCita(string folio)
        {
            var cita = await _context.Cita
                .Include(c => c.IdCampanaNavigation)
                .Include(c => c.IdMascotaNavigation)
                .FirstOrDefaultAsync(c => c.Folio == folio);

            if (cita == null) return NotFound();
            return cita;
        }

        // POST: api/Citas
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
        [HttpPost("agendar-publico")]
        public async Task<ActionResult<object>> AgendarCitaPublica([FromBody] AgendarPublicoDto dto)
        {
            var campana = await _context.CampanaSaluds
                .Include(c => c.IdSedeNavigation)
                .FirstOrDefaultAsync(c => c.IdCampana == dto.CampaignId);

            if (campana == null) return BadRequest("La campaña especificada no existe.");
            if (campana.CupoDisponible == 0) return BadRequest("La campaña ya no tiene cupo disponible.");

            // Obtiene el primer usuario disponible (o crea uno ciudadano por defecto si la tabla está vacía)
            var usuario = await _context.Usuarios.FirstOrDefaultAsync();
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

            var folio = $"ALAK-GDL-{DateTime.Now:yyyy}-{Random.Shared.Next(1000, 9999)}";
            var nuevaCita = new Citum
            {
                Folio = folio,
                IdUsuario = usuario.IdUsuario,
                IdCampana = campana.IdCampana,
                IdMascota = mascota.IdMascota,
                FechaReserva = DateTime.Now,
                Estado = "CONFIRMADA",
                AceptaCompromisoAyuno = dto.Fasting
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
}