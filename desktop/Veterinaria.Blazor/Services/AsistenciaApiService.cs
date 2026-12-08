using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Asistencia con la API (sección C, tramo 9): tablero de Recepción (/api/v1/recepcion/asistencias) y
// solicitudes del Veterinario (/api/v1/veterinario/asistencias). La API ordena la cola, revisa los plazos
// (rojo sin aceptar, reevaluación de 24 h), calcula el costo y decide todas las reglas (RN-46 a RN-59).
// Devuelve el modelo SolicitudAsistencia de Blazor para que las páginas sigan usando sus ayudas (EstaActiva, …).
public class AsistenciaApiService
{
    private readonly ApiCliente _api;

    public AsistenciaApiService(ApiCliente api)
    {
        _api = api;
    }

    // ---------- Recepción ----------

    public async Task<RespuestaApi<List<SolicitudAsistencia>>> ColaAsync() => Lista(await _api.GetAsync<List<SolicitudAsistenciaApi>>("api/v1/recepcion/asistencias"));

    // Cobertura, escalado y tarifas vigentes (Recepción y Administrador). Los copia en el servicio en memoria,
    // que es el que usa la página para el encabezado y el costo estimado.
    public async Task<bool> CargarParametrosAsync(AsistenciaService destino)
    {
        var r = await _api.GetAsync<ParametrosAsistenciaApi>("api/v1/recepcion/asistencias/parametros");
        if (!r.Exito || r.Valor is null)
        {
            return false;
        }

        destino.Cobertura = r.Valor.CoberturaKm;
        destino.MinutosEscalarRojo = r.Valor.MinutosEscaladoRojo;
        destino.Base = r.Valor.TarifaBase;
        destino.PorKm = r.Valor.TarifaKm;
        destino.PorAnimalExtra = r.Valor.TarifaAnimalExtra;
        return true;
    }

    public async Task<RespuestaApi<List<SolicitudAsistencia>>> CerradasAsync() => Lista(await _api.GetAsync<List<SolicitudAsistenciaApi>>("api/v1/recepcion/asistencias/cerradas"));

    public async Task<RespuestaApi<SolicitudAsistencia>> ObtenerAsync(int id, bool comoVeterinario)
        => Una(await _api.GetAsync<SolicitudAsistenciaApi>($"api/v1/{(comoVeterinario ? "veterinario" : "recepcion")}/asistencias/{id}"));

    public Task<RespuestaApi<List<VeterinarioElegibleApi>>> ElegiblesAsync(int id) => _api.GetAsync<List<VeterinarioElegibleApi>>($"api/v1/recepcion/asistencias/{id}/elegibles");

    // Solicitud telefónica (RF-REC-08). Sin animal registrado va la especie (RN-59).
    public async Task<RespuestaApi<SolicitudAsistencia>> CrearTelefonicaAsync(SolicitudTelefonicaFormulario f, int? especieId)
        => Una(await _api.PostAsync<SolicitudAsistenciaApi>("api/v1/recepcion/asistencias", new
        {
            clienteId = f.ClienteId,
            animalId = f.AnimalId == 0 ? (int?)null : f.AnimalId,
            especieId = f.AnimalId == 0 ? especieId : null,
            cantidad = f.Cantidad,
            sintomas = (f.Sintomas ?? "").Trim(),
            nivel = f.Nivel,
            modalidad = f.Modalidad,
            direccion = (f.Direccion ?? "").Trim(),
            referencias = (f.Referencias ?? "").Trim(),
            distanciaKm = f.Modalidad == AsistenciaService.Visita ? f.DistanciaKm : 0,
            telefonoContacto = (f.TelefonoContacto ?? "").Trim(),
            claveIdempotencia = f.ClaveIdempotencia
        }));

    public async Task<RespuestaApi<SolicitudAsistencia>> AsignarAsync(int id, int veterinarioCuentaId)
        => Una(await _api.PostAsync<SolicitudAsistenciaApi>($"api/v1/recepcion/asistencias/{id}/asignacion", new { veterinarioId = veterinarioCuentaId }));

    public async Task<RespuestaApi<SolicitudAsistencia>> EmpeoramientoAsync(int id, CambioNivelFormulario f)
        => Una(await _api.PostAsync<SolicitudAsistenciaApi>($"api/v1/recepcion/asistencias/{id}/empeoramiento", new { nivel = f.Nivel, motivo = (f.Motivo ?? "").Trim() }));

    public async Task<RespuestaApi<SolicitudAsistencia>> CerrarAsync(int id, string estado, string motivo)
        => Una(await _api.PostAsync<SolicitudAsistenciaApi>($"api/v1/recepcion/asistencias/{id}/cierre", new { estado, motivo = (motivo ?? "").Trim() }));

    // ---------- Veterinario ----------

    public async Task<RespuestaApi<List<SolicitudAsistencia>>> MiasAsync() => Lista(await _api.GetAsync<List<SolicitudAsistenciaApi>>("api/v1/veterinario/asistencias"));

    public async Task<RespuestaApi<SolicitudAsistencia>> AceptarAsync(int id) => Una(await _api.PostAsync<SolicitudAsistenciaApi>($"api/v1/veterinario/asistencias/{id}/aceptacion"));

    public async Task<RespuestaApi<SolicitudAsistencia>> RechazarAsync(int id, string motivo)
        => Una(await _api.PostAsync<SolicitudAsistenciaApi>($"api/v1/veterinario/asistencias/{id}/rechazo", new { motivo = (motivo ?? "").Trim() }));

    public async Task<RespuestaApi<SolicitudAsistencia>> AvanzarAsync(int id) => Una(await _api.PostAsync<SolicitudAsistenciaApi>($"api/v1/veterinario/asistencias/{id}/avance"));

    public async Task<RespuestaApi<SolicitudAsistencia>> FinalizarAsync(int id, string resultado)
        => Una(await _api.PostAsync<SolicitudAsistenciaApi>($"api/v1/veterinario/asistencias/{id}/finalizacion", new { resultado = (resultado ?? "").Trim() }));

    public async Task<RespuestaApi<SolicitudAsistencia>> CambiarNivelAsync(int id, CambioNivelFormulario f)
        => Una(await _api.PostAsync<SolicitudAsistenciaApi>($"api/v1/veterinario/asistencias/{id}/nivel", new { nivel = f.Nivel, motivo = (f.Motivo ?? "").Trim() }));

    // ---------- Conversión ----------

    public static SolicitudAsistencia ASolicitud(SolicitudAsistenciaApi s) => new()
    {
        Id = s.Id,
        ClienteId = s.ClienteId,
        ClienteNombre = s.Cliente,
        AnimalId = s.AnimalId ?? 0,
        AnimalNombre = s.Animal,
        Especie = s.Especie,
        Cantidad = s.Cantidad,
        Sintomas = s.Sintomas,
        Modalidad = s.Modalidad,
        Direccion = s.Direccion,
        Referencias = s.Referencias,
        UbicacionGps = s.UbicacionGps,
        DistanciaKm = s.DistanciaKm,
        TelefonoContacto = s.TelefonoContacto,
        Canal = s.Canal,
        NivelCliente = s.NivelCliente,
        Nivel = s.Nivel,
        Estado = s.Estado,
        FechaCreacion = s.FechaCreacion,
        OfrecidaANombres = s.OfrecidaA,
        VeterinarioId = s.VeterinarioId ?? 0,
        VeterinarioNombre = s.Veterinario,
        FechaAceptacion = s.FechaAceptacion,
        EtaMinutos = s.EtaMinutos,
        Costo = s.Costo,
        ReevaluacionPedida = s.ReevaluacionPedida,
        MotivoCoordinacion = s.MotivoCoordinacion,
        MotivoCierre = s.MotivoCierre,
        Resultado = s.Resultado,
        ParaProximoDiaSegunApi = s.ParaProximoDia,
        EventosApi = s.Eventos
            .OrderByDescending(e => e.Fecha)
            .Select(e => new EventoAsistencia { Id = (int)e.Id, SolicitudId = s.Id, Fecha = e.Fecha, Tipo = e.Tipo, Texto = e.Texto, Autor = e.Autor, NivelAnterior = e.NivelAnterior, NivelNuevo = e.NivelNuevo })
            .ToList()
    };

    private static RespuestaApi<List<SolicitudAsistencia>> Lista(RespuestaApi<List<SolicitudAsistenciaApi>> r)
        => new() { Exito = r.Exito, Estado = r.Estado, Codigo = r.Codigo, Mensaje = r.Mensaje, Valor = r.Valor?.Select(ASolicitud).ToList() };

    private static RespuestaApi<SolicitudAsistencia> Una(RespuestaApi<SolicitudAsistenciaApi> r)
        => new() { Exito = r.Exito, Estado = r.Estado, Codigo = r.Codigo, Mensaje = r.Valor?.Mensaje is { Length: > 0 } m ? m : r.Mensaje, Valor = r.Valor == null ? null : ASolicitud(r.Valor) };
}
