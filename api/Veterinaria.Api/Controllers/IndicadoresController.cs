using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Veterinaria.Api.DTOs;
using Veterinaria.Api.Services;

namespace Veterinaria.Api.Controllers;

// Indicadores de gestión del Administrador (RF-ADM-07).
[ApiController]
[Route("api/v1/admin/indicadores")]
[Authorize(Roles = "Administrador")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class IndicadoresController : ControllerBase
{
    private readonly IIndicadoresService _service;

    public IndicadoresController(IIndicadoresService service)
    {
        _service = service;
    }

    // GET /api/v1/admin/indicadores?dia=2026-12-11&desde=2026-11-11&hasta=2026-12-11
    // dia: ocupación de la agenda (hoy si falta); desde y hasta: ingresos y ausencias (últimos 30 días si faltan).
    [HttpGet]
    [ProducesResponseType(typeof(IndicadoresDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> Obtener([FromQuery] DateOnly? dia, [FromQuery] DateOnly? desde, [FromQuery] DateOnly? hasta)
        => Problemas.Desde(await _service.CalcularAsync(dia, desde, hasta));
}
