using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Comunicaciones con la API (sección C, tramo 10): bandeja de salida de Recepción (/api/v1/recepcion/comunicaciones),
// aviso de la clínica, alerta sanitaria (/difusion/alerta-sanitaria), avisos de refuerzo (/admin/avisos-refuerzo)
// y, del cliente, su bandeja y sus preferencias (/comunicaciones). La API respeta el canal elegido (RN-43, D-COM-02).
public class ComunicacionesApiService
{
    private readonly ApiCliente _api;

    public ComunicacionesApiService(ApiCliente api)
    {
        _api = api;
    }

    // Los tipos de la API tienen los ids 1 a 5 en el mismo orden que ComunicacionesService.Tipos.
    public static int IdDeTipo(string nombre) => Array.IndexOf(new[]
    {
        ComunicacionesService.ResumenClinico, ComunicacionesService.Comprobante, ComunicacionesService.AvisoOperativo,
        ComunicacionesService.AvisoRefuerzo, ComunicacionesService.AlertaSanitaria
    }, nombre) + 1;

    // ---------- Recepción y Administración ----------

    public Task<RespuestaApi<PaginaApi<ComunicacionApi>>> SalidaAsync(string estado, string tipo, string texto, int pageSize = 50)
    {
        var tipoId = string.IsNullOrEmpty(tipo) ? 0 : IdDeTipo(tipo);
        var ruta = $"api/v1/recepcion/comunicaciones?page=1&pageSize={pageSize}"
            + (string.IsNullOrEmpty(estado) ? "" : $"&estado={Uri.EscapeDataString(estado)}")
            + (tipoId > 0 ? $"&tipoId={tipoId}" : "")
            + (string.IsNullOrWhiteSpace(texto) ? "" : $"&texto={Uri.EscapeDataString(texto.Trim())}");
        return _api.GetAsync<PaginaApi<ComunicacionApi>>(ruta);
    }

    public Task<RespuestaApi<ColaProcesadaApi>> ProcesarColaAsync() => _api.PostAsync<ColaProcesadaApi>("api/v1/recepcion/comunicaciones/cola");

    public Task<RespuestaApi<ComunicacionApi>> ReintentarAsync(long id) => _api.PostAsync<ComunicacionApi>($"api/v1/recepcion/comunicaciones/{id}/reintento");

    public Task<RespuestaApi<ComunicacionApi>> ReenviarAsync(long id) => _api.PostAsync<ComunicacionApi>($"api/v1/recepcion/comunicaciones/{id}/reenvio");

    public Task<RespuestaApi<DifusionResultadoApi>> AvisoAsync(string titulo, string mensaje)
        => _api.PostAsync<DifusionResultadoApi>("api/v1/recepcion/comunicaciones/avisos", new { titulo = (titulo ?? "").Trim(), mensaje = (mensaje ?? "").Trim() });

    // Administrador o Veterinario: a los clientes con animales de esa especie que la activaron (sin especie: todos).
    public Task<RespuestaApi<DifusionResultadoApi>> AlertaSanitariaAsync(string titulo, string mensaje, int? especieId)
        => _api.PostAsync<DifusionResultadoApi>("api/v1/difusion/alerta-sanitaria", new { titulo = (titulo ?? "").Trim(), mensaje = (mensaje ?? "").Trim(), especieId });

    // Administrador: encola los avisos de los refuerzos próximos; se puede repetir sin duplicar.
    public Task<RespuestaApi<AvisosGeneradosApi>> GenerarAvisosRefuerzoAsync() => _api.PostAsync<AvisosGeneradosApi>("api/v1/admin/avisos-refuerzo");

    // ---------- Cliente ----------

    public Task<RespuestaApi<BandejaApi>> BandejaAsync() => _api.GetAsync<BandejaApi>("api/v1/comunicaciones?page=1&pageSize=50");

    public Task<RespuestaApi<object>> MarcarLeidaAsync(long id) => _api.PostAsync<object>($"api/v1/comunicaciones/{id}/leida");

    public Task<RespuestaApi<List<PreferenciaApi>>> PreferenciasAsync() => _api.GetAsync<List<PreferenciaApi>>("api/v1/comunicaciones/preferencias");

    public Task<RespuestaApi<PreferenciaApi>> CambiarPreferenciaAsync(int tipoId, string canal)
        => _api.PutAsync<PreferenciaApi>($"api/v1/comunicaciones/preferencias/{tipoId}", new { canal });
}
