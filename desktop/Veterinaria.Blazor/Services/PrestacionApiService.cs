using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Catálogo público desde la API (sección C, tramo 2): GET /api/v1/servicios y /servicios/{id}.
// Hereda de PrestacionService y se registra en su lugar: las páginas que todavía no se conectaron siguen
// usando los métodos en memoria (mismos ids que la semilla de la API).
public class PrestacionApiService : PrestacionService
{
    private readonly ApiCliente _api;

    public PrestacionApiService(ApiCliente api)
    {
        _api = api;
    }

    public override async Task<List<Prestacion>> ObtenerPublicasAsync()
    {
        var respuesta = await _api.GetAsync<PaginaApi<ServicioApi>>("api/v1/servicios?page=1&pageSize=50");
        UltimoError = respuesta.Exito ? "" : respuesta.Mensaje;
        return respuesta.Valor?.Items.Select(APrestacion).ToList() ?? new List<Prestacion>();
    }

    public override async Task<Prestacion?> ObtenerPorIdAsync(int id)
    {
        var respuesta = await _api.GetAsync<ServicioApi>($"api/v1/servicios/{id}");

        // 404 = no existe o no está publicado: no es un error de conexión.
        UltimoError = respuesta.Exito || respuesta.Estado == 404 ? "" : respuesta.Mensaje;
        return respuesta.Valor == null ? null : APrestacion(respuesta.Valor);
    }

    public static Prestacion APrestacion(ServicioApi s) => new()
    {
        Id = s.Id,
        Nombre = s.Nombre,
        Descripcion = s.Descripcion,
        PrecioDesde = s.PrecioReferencia.Importe,
        ReservableEnLinea = s.ReservableEnLinea,
        DuracionMinutos = s.DuracionMinutos,
        Publicado = true
    };
}
