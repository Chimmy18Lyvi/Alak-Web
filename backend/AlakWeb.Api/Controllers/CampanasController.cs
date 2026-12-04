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
    }
}