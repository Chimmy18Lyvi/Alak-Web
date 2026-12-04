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
            var campana = await _context.CampanaSaluds.FindAsync(cita.IdCampana);
            if (campana == null) return BadRequest("La campaña especificada no existe.");
            if (campana.CupoDisponible == 0) return BadRequest("La campaña ya no tiene cupo disponible.");

            if (string.IsNullOrWhiteSpace(cita.Folio))
            {
                cita.Folio = $"ALAK-GDL-{DateTime.Now:yyyy}-{Random.Shared.Next(1000, 9999)}";
            }

            campana.CupoDisponible -= 1;
            if (campana.CupoDisponible == 0)
            {
                campana.Estado = "CUPO_LLENO";
            }

            _context.Cita.Add(cita);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetCita), new { folio = cita.Folio }, cita);
        }
    }
}