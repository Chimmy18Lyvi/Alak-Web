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
    }
}