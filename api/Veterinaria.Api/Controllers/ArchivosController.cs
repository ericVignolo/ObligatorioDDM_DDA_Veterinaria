using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Veterinaria.Api.DTOs;
using Veterinaria.Api.Services;

namespace Veterinaria.Api.Controllers;

// Foto del animal y adjuntos de consulta (RF-CLI-01, RF-CLI-08, RF-VET-03, CU-CLI-05, RNF-SEG-07).
// Los archivos se suben como multipart/form-data, en el campo «archivo».

// Cliente: foto de su animal y adjuntos de las consultas firmadas. 404 igual si el animal no es suyo (RN-18).
[ApiController]
[Route("api/v1/animales")]
[Authorize(Roles = "Cliente")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class AnimalArchivosController : ControllerBase
{
    private readonly IArchivoService _service;

    public AnimalArchivosController(IArchivoService service)
    {
        _service = service;
    }

    // PUT /api/v1/animales/5/foto → sube o reemplaza la foto (JPG, PNG o WebP, hasta 5 MB)
    [HttpPut("{id:int}/foto")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(MensajeDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult> GuardarFoto(int id, IFormFile? archivo)
    {
        return Problemas.Desde(await _service.GuardarFotoAsync(User.CuentaId(), id, await Archivos.LeerAsync(archivo)));
    }

    // GET /api/v1/animales/5/foto → la imagen; 404 si no tiene
    [HttpGet("{id:int}/foto")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult> ObtenerFoto(int id)
    {
        return Archivos.Responder(this, await _service.ObtenerFotoAsync(User.CuentaId(), id));
    }

    // DELETE /api/v1/animales/5/foto
    [HttpDelete("{id:int}/foto")]
    [ProducesResponseType(typeof(MensajeDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult> QuitarFoto(int id)
    {
        return Problemas.Desde(await _service.QuitarFotoAsync(User.CuentaId(), id));
    }

    // GET /api/v1/animales/5/adjuntos → adjuntos de las consultas firmadas
    [HttpGet("{id:int}/adjuntos")]
    [ProducesResponseType(typeof(List<AdjuntoReadDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult> ListarAdjuntos(int id)
    {
        return Problemas.Desde(await _service.ListarAdjuntosDeAnimalAsync(User.CuentaId(), id));
    }

    // POST /api/v1/animales/5/adjuntos/3/enlace → enlace temporal de 5 minutos
    [HttpPost("{id:int}/adjuntos/{adjuntoId:int}/enlace")]
    [ProducesResponseType(typeof(EnlaceAdjuntoDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult> CrearEnlace(int id, int adjuntoId)
    {
        return Problemas.Desde(await _service.CrearEnlaceAsync(User.CuentaId(), id, adjuntoId));
    }
}

// Veterinario: adjuntos de sus consultas. Después de firmar se puede agregar, pero no quitar (RN-14).
[ApiController]
[Route("api/v1/veterinario")]
[Authorize(Roles = "Veterinario")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class VeterinarioAdjuntosController : ControllerBase
{
    private readonly IArchivoService _service;

    public VeterinarioAdjuntosController(IArchivoService service)
    {
        _service = service;
    }

    // POST /api/v1/veterinario/consultas/7/adjuntos → 201 (JPG, PNG, WebP o PDF, hasta 10 MB)
    [HttpPost("consultas/{id:int}/adjuntos")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(AdjuntoReadDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Agregar(int id, IFormFile? archivo)
    {
        return Problemas.Desde(await _service.AgregarAdjuntoAsync(User.CuentaId(), id, archivo?.FileName ?? "", await Archivos.LeerAsync(archivo)));
    }

    // GET /api/v1/veterinario/consultas/7/adjuntos
    [HttpGet("consultas/{id:int}/adjuntos")]
    [ProducesResponseType(typeof(List<AdjuntoReadDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult> Listar(int id)
    {
        return Problemas.Desde(await _service.ListarAdjuntosAsync(User.CuentaId(), id));
    }

    // DELETE /api/v1/veterinario/consultas/7/adjuntos/3 → 409 si la consulta ya está firmada
    [HttpDelete("consultas/{id:int}/adjuntos/{adjuntoId:int}")]
    [ProducesResponseType(typeof(MensajeDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Quitar(int id, int adjuntoId)
    {
        return Problemas.Desde(await _service.QuitarAdjuntoAsync(User.CuentaId(), id, adjuntoId));
    }

    // GET /api/v1/veterinario/adjuntos/3 → el archivo
    [HttpGet("adjuntos/{adjuntoId:int}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult> Descargar(int adjuntoId)
    {
        return Archivos.Responder(this, await _service.DescargarComoVeterinarioAsync(User.CuentaId(), adjuntoId));
    }
}

// Descarga con enlace temporal: sin token, el enlace firmado es la autorización (RNF-SEG-07).
[ApiController]
[Route("api/v1/archivos")]
[AllowAnonymous]
public class ArchivosController : ControllerBase
{
    private readonly IArchivoService _service;

    public ArchivosController(IArchivoService service)
    {
        _service = service;
    }

    // GET /api/v1/archivos/descarga?t=… → 404 si venció o no es válido
    [HttpGet("descarga")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult> Descargar([FromQuery] string? t)
    {
        return Archivos.Responder(this, await _service.DescargarConEnlaceAsync(t ?? ""));
    }
}

// Lectura del archivo subido y respuesta con el contenido.
public static class Archivos
{
    // Los límites (5 y 10 MB) los controla el Service; Kestrel corta antes de 30 MB.
    public static async Task<byte[]> LeerAsync(IFormFile? archivo)
    {
        if (archivo == null || archivo.Length == 0)
        {
            return Array.Empty<byte>();
        }

        using var memoria = new MemoryStream();
        await archivo.CopyToAsync(memoria);
        return memoria.ToArray();
    }

    // Se muestra en el navegador (inline), no se guarda en caché y el navegador no adivina el tipo.
    public static ActionResult Responder(ControllerBase controller, Resultado<ArchivoDto> resultado)
    {
        if (!resultado.Exito)
        {
            return Problemas.Desde(resultado);
        }

        var archivo = resultado.Valor!;
        var disposicion = new Microsoft.Net.Http.Headers.ContentDispositionHeaderValue("inline");
        disposicion.SetHttpFileName(archivo.NombreArchivo); // con filename* para tildes y eñes
        controller.Response.Headers["Content-Disposition"] = disposicion.ToString();
        controller.Response.Headers["Cache-Control"] = "no-store";
        controller.Response.Headers["X-Content-Type-Options"] = "nosniff";
        return controller.File(archivo.Contenido, archivo.TipoContenido);
    }
}
