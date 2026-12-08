using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Cobro con la API (sección C, tramo 7): cargos, comprobantes, resumen de caja, anulación con nota de crédito
// y envío del comprobante al cliente. Como AtencionApiService, no hereda del servicio en memoria: la API devuelve
// lo cobrado, el saldo y el estado ya calculados, y decide todas las reglas (RN-32 a RN-36). Las señas de las
// cirugías (RN-35) las genera la API al reservar, así que acá no hay nada que "generar".
// CobroService queda para las pruebas de reglas en memoria.
public class CobroApiService
{
    // La API acepta hasta 50 por página; se traen las páginas que haga falta.
    private const int TamanoPagina = 50;
    private const int PaginasMaximas = 20;

    private readonly ApiCliente _api;

    public CobroApiService(ApiCliente api)
    {
        _api = api;
    }

    public List<string> Medios { get; } = new() { CobroService.Efectivo, CobroService.Debito, CobroService.Credito, CobroService.Transferencia };

    public async Task<RespuestaApi<List<CargoApi>>> CargosAsync(bool soloPendientes)
    {
        var todos = new List<CargoApi>();
        for (var pagina = 1; pagina <= PaginasMaximas; pagina++)
        {
            var r = await _api.GetAsync<PaginaApi<CargoApi>>(
                $"api/v1/recepcion/cobros/cargos?pendientes={(soloPendientes ? "true" : "false")}&page={pagina}&pageSize={TamanoPagina}");
            if (!r.Exito || r.Valor is null)
            {
                return new() { Exito = false, Estado = r.Estado, Codigo = r.Codigo, Mensaje = r.Mensaje };
            }

            todos.AddRange(r.Valor.Items);
            if (r.Valor.Items.Count < TamanoPagina || todos.Count >= r.Valor.TotalItems)
            {
                break;
            }
        }

        return new() { Exito = true, Estado = 200, Valor = todos };
    }

    // Cuenta corriente del cliente (RF-CLI-12, solo lectura): GET /api/v1/cobros.
    public async Task<RespuestaApi<List<CargoApi>>> MisCargosAsync()
    {
        var r = await _api.GetAsync<PaginaApi<CargoApi>>($"api/v1/cobros?page=1&pageSize={TamanoPagina}");
        return new() { Exito = r.Exito, Estado = r.Estado, Codigo = r.Codigo, Mensaje = r.Mensaje, Valor = r.Valor?.Items };
    }

    public Task<RespuestaApi<CargoApi>> CargoAsync(int id) => _api.GetAsync<CargoApi>($"api/v1/recepcion/cobros/cargos/{id}");

    public Task<RespuestaApi<List<PagoApi>>> ComprobantesAsync(DateOnly fecha)
        => _api.GetAsync<List<PagoApi>>($"api/v1/recepcion/cobros/pagos?fecha={fecha:yyyy-MM-dd}");

    public Task<RespuestaApi<PagoApi>> ComprobanteAsync(int id) => _api.GetAsync<PagoApi>($"api/v1/recepcion/cobros/pagos/{id}");

    public Task<RespuestaApi<ResumenCajaApi>> ResumenAsync(DateOnly fecha)
        => _api.GetAsync<ResumenCajaApi>($"api/v1/recepcion/cobros/resumen?fecha={fecha:yyyy-MM-dd}");

    // RN-36: aviso de deuda vencida al dar un turno en el mostrador; nunca bloquea.
    public Task<RespuestaApi<DeudaClienteApi>> DeudaAsync(int clienteId) => _api.GetAsync<DeudaClienteApi>($"api/v1/recepcion/cobros/deuda/{clienteId}");

    // RF-REC-05: solo Recepción cobra; la API controla que el monto no supere el saldo y la referencia de la transferencia.
    public Task<RespuestaApi<CobroRegistradoApi>> CobrarAsync(CobroFormulario datos)
        => _api.PostAsync<CobroRegistradoApi>("api/v1/recepcion/cobros/pagos", new
        {
            cargoId = datos.CargoId,
            monto = (decimal)datos.Monto,
            medio = datos.Medio ?? "",
            referencia = (datos.Referencia ?? "").Trim()
        });

    // RN-34: solo el Administrador anula, con motivo; el comprobante no se borra.
    public Task<RespuestaApi<AnulacionRegistradaApi>> AnularAsync(int pagoId, AnulacionFormulario datos)
        => _api.PostAsync<AnulacionRegistradaApi>($"api/v1/admin/cobros/pagos/{pagoId}/anulacion", new { motivo = (datos.Motivo ?? "").Trim() });

    public Task<RespuestaApi<List<NotaCreditoApi>>> NotasAsync() => _api.GetAsync<List<NotaCreditoApi>>("api/v1/admin/cobros/notas");

    // RF-REC-07: la API lo manda por el canal que eligió el cliente.
    public Task<RespuestaApi<ComunicacionEnviadaApi>> EnviarComprobanteAsync(int pagoId)
        => _api.PostAsync<ComunicacionEnviadaApi>($"api/v1/recepcion/comunicaciones/comprobantes/{pagoId}");
}
