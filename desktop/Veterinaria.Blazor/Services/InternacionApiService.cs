using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Internación con la API (sección C, tramo 8): /api/v1/internaciones. Recepción admite y anula; el Veterinario
// hace el ingreso clínico, publica, rectifica y da el alta. La API decide todo (RN-22 a RN-25) y filtra las notas
// internas para quien no es veterinario (RN-23). Como AtencionApiService, no hereda del servicio en memoria.
public class InternacionApiService
{
    private readonly ApiCliente _api;

    public InternacionApiService(ApiCliente api)
    {
        _api = api;
    }

    public Task<RespuestaApi<List<InternacionApi>>> AbiertasAsync() => _api.GetAsync<List<InternacionApi>>("api/v1/internaciones");

    public Task<RespuestaApi<List<InternacionApi>>> AltasAsync() => _api.GetAsync<List<InternacionApi>>("api/v1/internaciones/altas");

    public Task<RespuestaApi<InternacionApi>> ObtenerAsync(int id) => _api.GetAsync<InternacionApi>($"api/v1/internaciones/{id}");

    public Task<RespuestaApi<List<BoxApi>>> BoxesAsync() => _api.GetAsync<List<BoxApi>>("api/v1/internaciones/boxes");

    // Los boxes libres que sirven para la especie del animal (RN-22).
    public Task<RespuestaApi<List<BoxApi>>> BoxesLibresAsync(int internacionId) => _api.GetAsync<List<BoxApi>>($"api/v1/internaciones/{internacionId}/boxes-libres");

    public Task<RespuestaApi<InternacionApi>> AdmitirAsync(AdmisionFormulario f)
        => _api.PostAsync<InternacionApi>("api/v1/internaciones", new
        {
            animalId = f.AnimalId,
            motivo = (f.Motivo ?? "").Trim(),
            telefonoContacto = (f.TelefonoContacto ?? "").Trim(),
            observaciones = (f.Observaciones ?? "").Trim()
        });

    public Task<RespuestaApi<InternacionApi>> AnularAsync(int id, string motivo)
        => _api.PostAsync<InternacionApi>($"api/v1/internaciones/{id}/anulacion", new { motivo = (motivo ?? "").Trim() });

    public Task<RespuestaApi<InternacionApi>> IngresarAsync(int id, IngresoClinicoFormulario f)
        => _api.PostAsync<InternacionApi>($"api/v1/internaciones/{id}/ingreso", new { boxId = f.BoxId, planTerapeutico = (f.PlanTerapeutico ?? "").Trim() });

    public Task<RespuestaApi<InternacionApi>> PublicarAsync(int id, NovedadFormulario f)
        => _api.PostAsync<InternacionApi>($"api/v1/internaciones/{id}/novedades", new { tipo = f.Tipo, texto = (f.Texto ?? "").Trim(), visible = f.Visible });

    // RN-24: la original se conserva; la rectificación hereda si es visible o interna.
    public Task<RespuestaApi<InternacionApi>> RectificarAsync(int id, int novedadId, string texto)
        => _api.PostAsync<InternacionApi>($"api/v1/internaciones/{id}/novedades/{novedadId}/rectificacion", new { texto = (texto ?? "").Trim() });

    // RN-25: la evolución final y las indicaciones se ven recién con el alta.
    public Task<RespuestaApi<InternacionApi>> DarAltaAsync(int id, AltaFormulario f)
        => _api.PostAsync<InternacionApi>($"api/v1/internaciones/{id}/alta", new
        {
            evolucionFinal = (f.EvolucionFinal ?? "").Trim(),
            indicacionesDomicilio = (f.IndicacionesDomicilio ?? "").Trim()
        });

    // ---------- Cliente (RF-CLI-09): solo lo visible y el alta ----------

    public Task<RespuestaApi<List<InternacionApi>>> MiasAsync() => _api.GetAsync<List<InternacionApi>>("api/v1/mis-internaciones");

    public Task<RespuestaApi<InternacionApi>> MiaAsync(int id) => _api.GetAsync<InternacionApi>($"api/v1/mis-internaciones/{id}");
}
