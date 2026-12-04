using AlakWeb.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlakWeb.Api.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class MunicipiosController : ControllerBase
    {
        private readonly AlakDbContext _context;

        public MunicipiosController(AlakDbContext context)
        {
            _context = context;
        }

        // GET: api/Municipios
        [AllowAnonymous]
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Municipio>>> GetMunicipios()
        {
            return await _context.Municipios.ToListAsync();
        }
    }
}