using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Inventario con la API (sección C, tramo 11): /api/v1/admin/inventario, solo el Administrador (RF-ADM-05).
// La API decide FEFO, el stock que no queda negativo ni debajo de lo apartado y las alertas (RN-26 a RN-31).
// El Veterinario ve los insumos disponibles con GET /api/v1/veterinario/insumos.
public class InventarioApiService
{
    private readonly ApiCliente _api;

    public InventarioApiService(ApiCliente api)
    {
        _api = api;
    }

    public Task<RespuestaApi<List<ArticuloStockApi>>> ArticulosAsync() => _api.GetAsync<List<ArticuloStockApi>>("api/v1/admin/inventario/articulos");

    public Task<RespuestaApi<List<LoteApi>>> LotesAsync(int articuloId) => _api.GetAsync<List<LoteApi>>($"api/v1/admin/inventario/articulos/{articuloId}/lotes");

    public Task<RespuestaApi<PaginaApi<MovimientoApi>>> MovimientosAsync(int articuloId)
        => _api.GetAsync<PaginaApi<MovimientoApi>>($"api/v1/admin/inventario/movimientos?page=1&pageSize=40{(articuloId > 0 ? $"&articuloId={articuloId}" : "")}");

    public Task<RespuestaApi<List<AlertaStockApi>>> AlertasAsync() => _api.GetAsync<List<AlertaStockApi>>("api/v1/admin/inventario/alertas?pendientes=true");

    public Task<RespuestaApi<LoteApi>> CompraAsync(IngresoLoteFormulario f)
        => _api.PostAsync<LoteApi>("api/v1/admin/inventario/compras", new { articuloId = f.ArticuloId, numero = (f.Numero ?? "").Trim(), vencimiento = f.Vencimiento, cantidad = f.Cantidad });

    // Ajuste: positivo si sobra, negativo si falta. Baja: unidades mayores a 0. Siempre con motivo (RN-31).
    public Task<RespuestaApi<object>> AjusteAsync(AjusteFormulario f)
        => _api.PostAsync<object>("api/v1/admin/inventario/ajustes", new { loteId = f.LoteId, cantidad = f.Cantidad, motivo = (f.Motivo ?? "").Trim() });

    public Task<RespuestaApi<object>> BajaAsync(AjusteFormulario f)
        => _api.PostAsync<object>("api/v1/admin/inventario/bajas", new { loteId = f.LoteId, cantidad = f.Cantidad, motivo = (f.Motivo ?? "").Trim() });

    public Task<RespuestaApi<object>> BajarVencidosAsync() => _api.PostAsync<object>("api/v1/admin/inventario/vencidos");

    public Task<RespuestaApi<object>> AtenderAlertaAsync(int id) => _api.PostAsync<object>($"api/v1/admin/inventario/alertas/{id}/atendida");

    public Task<RespuestaApi<List<InsumoDisponibleApi>>> InsumosVeterinarioAsync() => _api.GetAsync<List<InsumoDisponibleApi>>("api/v1/veterinario/insumos");
}
