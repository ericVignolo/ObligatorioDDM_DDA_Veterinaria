using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Atención clínica con la API (sección C, tramo 6): agenda del veterinario, consulta, vacunas, insumos,
// adjuntos, firma, historia y enmiendas (/api/v1/veterinario/...), y la historia del cliente con sus adjuntos.
// A diferencia de los tramos anteriores no hereda de ConsultaService: la API trabaja con versiones y DTO
// propios, así que las páginas de la consulta usan este servicio directamente. ConsultaService queda para
// las pruebas de reglas en memoria. La API decide todo (RN-12 a RN-17, RN-20, RN-26 a RN-31, RN-40).
public class AtencionApiService
{
    public const string ConfirmarAlergia = "CONFIRMAR_ALERGIA";

    private readonly ApiCliente _api;
    private readonly IConfiguration _configuracion;

    public AtencionApiService(ApiCliente api, IConfiguration configuracion)
    {
        _api = api;
        _configuracion = configuracion;
    }

    // ---------- Agenda del veterinario ----------

    public async Task<RespuestaApi<List<Turno>>> AgendaAsync(DateOnly fecha)
    {
        var r = await _api.GetAsync<List<TurnoApi>>($"api/v1/veterinario/agenda?fecha={fecha:yyyy-MM-dd}");
        return Convertir(r, lista => lista.Select(AgendaApiService.ATurno).ToList());
    }

    public Task<RespuestaApi<List<ConsultaApi>>> AbiertasAsync() => _api.GetAsync<List<ConsultaApi>>("api/v1/veterinario/consultas/abiertas");

    // Inicia la atención (En espera → En curso) o retoma la consulta del turno.
    public Task<RespuestaApi<ConsultaApi>> IniciarORetomarAsync(int turnoId) => _api.PostAsync<ConsultaApi>($"api/v1/veterinario/turnos/{turnoId}/consulta");

    // ---------- Consulta ----------

    public Task<RespuestaApi<ConsultaApi>> GuardarAsync(int consultaId, int version, ConsultaFormulario f)
        => _api.PutAsync<ConsultaApi>($"api/v1/veterinario/consultas/{consultaId}", Cuerpo(version, f));

    public Task<RespuestaApi<FirmaApi>> FirmarAsync(int consultaId, int version, ConsultaFormulario f, string contrasena)
    {
        var cuerpo = new
        {
            version,
            motivo = f.Motivo ?? "",
            anamnesis = f.Anamnesis ?? "",
            examenFisico = f.ExamenFisico ?? "",
            temperaturaC = f.TemperaturaC,
            frecuenciaCardiaca = f.FrecuenciaCardiaca,
            frecuenciaRespiratoria = f.FrecuenciaRespiratoria,
            pesoKg = f.PesoKg,
            alergias = f.Alergias ?? "",
            diagnostico = f.Diagnostico ?? "",
            tipoDiagnostico = f.TipoDiagnostico,
            tratamiento = f.Tratamiento ?? "",
            indicaciones = f.Indicaciones ?? "",
            contrasena,
            confirmaAlergia = f.ConfirmaAlergia
        };
        return _api.PostAsync<FirmaApi>($"api/v1/veterinario/consultas/{consultaId}/firma", cuerpo);
    }

    public Task<RespuestaApi<ConsultaApi>> CancelarSinAtencionAsync(int consultaId, string motivo)
        => _api.PostAsync<ConsultaApi>($"api/v1/veterinario/consultas/{consultaId}/cancelacion", new { motivo = (motivo ?? "").Trim() });

    public Task<RespuestaApi<List<ProductoDisponibleApi>>> ProductosAsync(int animalId)
        => _api.GetAsync<List<ProductoDisponibleApi>>($"api/v1/veterinario/productos-sanitarios?animalId={animalId}");

    public Task<RespuestaApi<ConsultaApi>> RegistrarVacunaAsync(int consultaId, int productoId, string justificacion)
        => _api.PostAsync<ConsultaApi>($"api/v1/veterinario/consultas/{consultaId}/vacunas", new { productoSanitarioId = productoId, justificacion = (justificacion ?? "").Trim() });

    public Task<RespuestaApi<ConsultaApi>> QuitarVacunaAsync(int consultaId, int aplicacionId)
        => _api.DeleteAsync<ConsultaApi>($"api/v1/veterinario/consultas/{consultaId}/vacunas/{aplicacionId}");

    public Task<RespuestaApi<List<InsumoDisponibleApi>>> InsumosDisponiblesAsync()
        => _api.GetAsync<List<InsumoDisponibleApi>>("api/v1/veterinario/insumos");

    public Task<RespuestaApi<ConsultaApi>> RegistrarInsumoAsync(int consultaId, int articuloId, int cantidad)
        => _api.PostAsync<ConsultaApi>($"api/v1/veterinario/consultas/{consultaId}/insumos", new { articuloId, cantidad });

    public Task<RespuestaApi<ConsultaApi>> QuitarInsumoAsync(int consultaId, int articuloId)
        => _api.DeleteAsync<ConsultaApi>($"api/v1/veterinario/consultas/{consultaId}/insumos/{articuloId}");

    // ---------- Adjuntos (RF-VET-03): el veterinario sube desde el escritorio (decisión de Diego, 2026-12-07) ----------

    public Task<RespuestaApi<List<AdjuntoApi>>> AdjuntosAsync(int consultaId)
        => _api.GetAsync<List<AdjuntoApi>>($"api/v1/veterinario/consultas/{consultaId}/adjuntos");

    public Task<RespuestaApi<AdjuntoApi>> SubirAdjuntoAsync(int consultaId, byte[] contenido, string nombre, string tipo)
        => _api.EnviarArchivoAsync<AdjuntoApi>(HttpMethod.Post, $"api/v1/veterinario/consultas/{consultaId}/adjuntos", contenido, nombre, tipo);

    public Task<RespuestaApi<MensajeApi>> QuitarAdjuntoAsync(int consultaId, int adjuntoId)
        => _api.DeleteAsync<MensajeApi>($"api/v1/veterinario/consultas/{consultaId}/adjuntos/{adjuntoId}");

    public Task<RespuestaApi<ArchivoApi>> DescargarAdjuntoAsync(int adjuntoId)
        => _api.GetArchivoAsync($"api/v1/veterinario/adjuntos/{adjuntoId}");

    // ---------- Historia ----------

    // Veterinario: sin turno ni internación activos la API pide un motivo (P-RC-05); la lectura queda registrada (RN-40).
    public Task<RespuestaApi<HistoriaApi>> HistoriaVeterinarioAsync(int animalId, string motivo)
        => _api.GetAsync<HistoriaApi>($"api/v1/veterinario/animales/{animalId}/historia?motivo={Uri.EscapeDataString(motivo ?? "")}");

    public Task<RespuestaApi<ConsultaApi>> EnmendarAsync(int consultaId, EnmiendaFormulario e)
        => _api.PostAsync<ConsultaApi>($"api/v1/veterinario/consultas/{consultaId}/enmiendas", new { motivo = e.Motivo, texto = e.Texto, contrasena = e.Contrasena });

    // Cliente: solo consultas firmadas de sus animales (RN-12, RN-18).
    public Task<RespuestaApi<HistoriaApi>> HistoriaClienteAsync(int animalId)
        => _api.GetAsync<HistoriaApi>($"api/v1/animales/{animalId}/historia");

    public Task<RespuestaApi<List<AdjuntoApi>>> AdjuntosClienteAsync(int animalId)
        => _api.GetAsync<List<AdjuntoApi>>($"api/v1/animales/{animalId}/adjuntos");

    // Enlace firmado de 5 minutos (RNF-SEG-07). Devuelve la dirección completa para abrirla en el navegador.
    public async Task<RespuestaApi<string>> EnlaceAdjuntoAsync(int animalId, int adjuntoId)
    {
        var r = await _api.PostAsync<EnlaceAdjuntoApi>($"api/v1/animales/{animalId}/adjuntos/{adjuntoId}/enlace");
        var baseApi = (_configuracion["Api:Url"] ?? "https://localhost:7191/").TrimEnd('/');
        return Convertir(r, e => baseApi + e.Url);
    }

    // ---------- Carnet (cliente, RF-CLI-07) ----------

    public Task<RespuestaApi<List<ItemCarnetApi>>> AlertasSanitariasAsync() => _api.GetAsync<List<ItemCarnetApi>>("api/v1/alertas-sanitarias");

    public Task<RespuestaApi<List<ItemCarnetApi>>> CarnetAsync(int animalId) => _api.GetAsync<List<ItemCarnetApi>>($"api/v1/animales/{animalId}/carnet");

    // ---------- Consentimiento informado (cliente, A-025, RN-10) ----------

    public Task<RespuestaApi<List<ConsentimientoEstadoApi>>> ConsentimientosPendientesAsync()
        => _api.GetAsync<List<ConsentimientoEstadoApi>>("api/v1/turnos/consentimientos-pendientes");

    public Task<RespuestaApi<ConsentimientoEstadoApi>> ConsentimientoAsync(int turnoId)
        => _api.GetAsync<ConsentimientoEstadoApi>($"api/v1/turnos/{turnoId}/consentimiento");

    public Task<RespuestaApi<ConsentimientoEstadoApi>> ResponderConsentimientoAsync(int turnoId, bool acepta, string nombreCompleto)
        => _api.PostAsync<ConsentimientoEstadoApi>($"api/v1/turnos/{turnoId}/consentimiento", new { acepta, nombreCompleto = (nombreCompleto ?? "").Trim() });

    // ---------- Conversión para RegistroClinico ----------

    public static Consulta AConsulta(ConsultaApi c) => new()
    {
        Id = c.Id,
        TurnoId = c.TurnoId ?? 0,
        AnimalId = c.AnimalId,
        AutorNombre = c.Profesional,
        Estado = c.Estado,
        Version = c.Version,
        FechaInicio = c.FechaInicio,
        FechaFirma = c.FechaFirma,
        Motivo = c.Motivo,
        Anamnesis = c.Anamnesis,
        ExamenFisico = c.ExamenFisico,
        TemperaturaC = c.TemperaturaC,
        FrecuenciaCardiaca = c.FrecuenciaCardiaca,
        FrecuenciaRespiratoria = c.FrecuenciaRespiratoria,
        PesoKg = c.PesoKg,
        Alergias = c.Alergias,
        Diagnostico = c.Diagnostico,
        TipoDiagnostico = c.TipoDiagnostico == "" ? "Presuntivo" : c.TipoDiagnostico,
        Tratamiento = c.Tratamiento,
        Indicaciones = c.Indicaciones,
        AlergiaConfirmada = c.AlergiaConfirmada,
        Enmiendas = c.Enmiendas.Select(e => new Enmienda { Id = e.Id, ConsultaId = c.Id, Fecha = e.Fecha, AutorNombre = e.Autor, Motivo = e.Motivo, Texto = e.Texto }).ToList()
    };

    public static ConsultaFormulario AFormulario(ConsultaApi c) => new()
    {
        Motivo = c.Motivo,
        Anamnesis = c.Anamnesis,
        ExamenFisico = c.ExamenFisico,
        TemperaturaC = c.TemperaturaC,
        FrecuenciaCardiaca = c.FrecuenciaCardiaca,
        FrecuenciaRespiratoria = c.FrecuenciaRespiratoria,
        PesoKg = c.PesoKg,
        Alergias = c.Alergias,
        Diagnostico = c.Diagnostico,
        TipoDiagnostico = c.TipoDiagnostico == "" ? "Presuntivo" : c.TipoDiagnostico,
        Tratamiento = c.Tratamiento,
        Indicaciones = c.Indicaciones
    };

    public static string DescribirVacuna(AplicacionApi a)
        => $"{a.Producto} · {a.Laboratorio} · lote {a.Lote} · refuerzo {a.FechaRefuerzo:dd/MM/yyyy}";

    private static object Cuerpo(int version, ConsultaFormulario f) => new
    {
        version,
        motivo = f.Motivo ?? "",
        anamnesis = f.Anamnesis ?? "",
        examenFisico = f.ExamenFisico ?? "",
        temperaturaC = f.TemperaturaC,
        frecuenciaCardiaca = f.FrecuenciaCardiaca,
        frecuenciaRespiratoria = f.FrecuenciaRespiratoria,
        pesoKg = f.PesoKg,
        alergias = f.Alergias ?? "",
        diagnostico = f.Diagnostico ?? "",
        tipoDiagnostico = f.TipoDiagnostico,
        tratamiento = f.Tratamiento ?? "",
        indicaciones = f.Indicaciones ?? ""
    };

    private static RespuestaApi<TDestino> Convertir<TOrigen, TDestino>(RespuestaApi<TOrigen> r, Func<TOrigen, TDestino> convertir)
        => new()
        {
            Exito = r.Exito,
            Estado = r.Estado,
            Codigo = r.Codigo,
            Mensaje = r.Mensaje,
            Valor = r.Exito && r.Valor != null ? convertir(r.Valor) : default
        };
}
