using AlakWeb.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlakWeb.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
public class MetricasController : ControllerBase
{
    private readonly AlakDbContext _context;

    public MetricasController(AlakDbContext context)
    {
        _context = context;
    }

    // GET: api/Metricas/impacto
    [AllowAnonymous]
    [HttpGet("impacto")]
    public async Task<ActionResult<IEnumerable<ImpactStatDto>>> GetImpactStats()
    {
        var campanasActivas = await _context.CampanaSaluds
            .CountAsync(c =>
                c.VisiblePublico &&
                (c.Estado == "ACTIVA" || c.Estado == "CUPO_LLENO" || c.Estado == "REPORTADA"));

        var sedesVerificadas = await _context.Sedes
            .CountAsync(s => s.Estado == "APROBADA");

        var municipiosCobertura = await _context.Municipios
            .CountAsync(m => m.Estado != false);

        var stats = new List<ImpactStatDto>
        {
            new()
            {
                Val = campanasActivas.ToString(),
                Label = "Campañas activas disponibles",
                Color = "#D97736"
            },
            new()
            {
                Val = sedesVerificadas.ToString(),
                Label = "Sedes oficiales y clínicas certificadas",
                Color = "#2E5A44"
            },
            new()
            {
                Val = municipiosCobertura.ToString(),
                Label = "Municipios con cobertura ZMG",
                Color = "#D97736"
            },
            new()
            {
                Val = "💚",
                Label = "Gratis & Bajo Costo — Cuotas claras y transparentes",
                Color = "#2E5A44"
            }
        };

        return Ok(stats);
    }
}

public class ImpactStatDto
{
    public string Val { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public string Color { get; set; } = string.Empty;
}
