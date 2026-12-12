using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Administración con la API (sección C, tramo 12): /api/v1/admin, solo el Administrador (RF-ADM-01 a RF-ADM-13).
// La API valida, registra la auditoría y devuelve el mensaje de error en español.
// Los indicadores y la edición de las jornadas quedan en memoria (decisión de Diego, 2026-12-08).
public class AdministracionApiService
{
    // Nombres de los roles del personal en la API (Recepción se llama «Recepcionista»).
    public static readonly string[] Roles = { SesionApiService.RolRecepcionApi, PersonalService.Veterinario, PersonalService.Administrador };

    public static string Etiqueta(string rol) => rol == SesionApiService.RolRecepcionApi ? PersonalService.Recepcion : rol;

    private readonly ApiCliente _api;

    public AdministracionApiService(ApiCliente api)
    {
        _api = api;
    }

    // ---------- Servicios y tarifas (RF-ADM-02, RN-33) ----------

    public Task<RespuestaApi<List<ServicioAdminApi>>> ServiciosAsync() => _api.GetAsync<List<ServicioAdminApi>>("api/v1/admin/servicios");

    public Task<RespuestaApi<ServicioAdminApi>> CrearServicioAsync(ServicioApiFormulario f) => _api.PostAsync<ServicioAdminApi>("api/v1/admin/servicios", Servicio(f));

    public Task<RespuestaApi<ServicioAdminApi>> EditarServicioAsync(int id, ServicioApiFormulario f) => _api.PutAsync<ServicioAdminApi>($"api/v1/admin/servicios/{id}", Servicio(f));

    public Task<RespuestaApi<List<TarifaApi>>> TarifasAsync(int servicioId) => _api.GetAsync<List<TarifaApi>>($"api/v1/admin/servicios/{servicioId}/tarifas");

    public Task<RespuestaApi<TarifaApi>> ProgramarTarifaAsync(TarifaFormulario f)
        => _api.PostAsync<TarifaApi>("api/v1/admin/tarifas", new { prestacionId = f.PrestacionId, precio = (decimal)f.Precio, vigenteDesde = f.VigenteDesde });

    private static object Servicio(ServicioApiFormulario f) => new
    {
        nombre = (f.Nombre ?? "").Trim(),
        descripcion = (f.Descripcion ?? "").Trim(),
        precio = f.Precio,
        reservableEnLinea = f.ReservableEnLinea,
        duracionMinutos = f.DuracionMinutos,
        publicado = f.Publicado,
        requiereConsentimiento = f.RequiereConsentimiento
    };

    // ---------- Personal (RF-ADM-01) ----------

    public Task<RespuestaApi<List<PersonalApi>>> PersonalAsync() => _api.GetAsync<List<PersonalApi>>("api/v1/admin/personal");

    public Task<RespuestaApi<PersonalApi>> CrearPersonalAsync(PersonalApiFormulario f) => _api.PostAsync<PersonalApi>("api/v1/admin/personal", new
    {
        nombre = (f.Nombre ?? "").Trim(),
        apellido = (f.Apellido ?? "").Trim(),
        correo = (f.Correo ?? "").Trim(),
        rol = f.Rol,
        profesionalId = f.ProfesionalId > 0 ? f.ProfesionalId : (int?)null,
        contrasena = f.Contrasena
    });

    public Task<RespuestaApi<PersonalApi>> CambiarRolAsync(int id, string rol, int profesionalId)
        => _api.PutAsync<PersonalApi>($"api/v1/admin/personal/{id}/rol", new { rol, profesionalId = profesionalId > 0 ? profesionalId : (int?)null });

    public Task<RespuestaApi<PersonalApi>> CambiarBloqueoAsync(int id, bool bloquear) => _api.PutAsync<PersonalApi>($"api/v1/admin/personal/{id}/bloqueo", new { bloquear });

    // ---------- Horario semanal (RF-ADM-04) ----------

    public Task<RespuestaApi<JornadaApi>> JornadaAsync(int profesionalId) => _api.GetAsync<JornadaApi>($"api/v1/admin/profesionales/{profesionalId}/jornada");

    public Task<RespuestaApi<JornadaApi>> GuardarJornadaAsync(int profesionalId, IEnumerable<FranjaEdicion> franjas)
        => _api.PutAsync<JornadaApi>($"api/v1/admin/profesionales/{profesionalId}/jornada", new
        {
            franjas = franjas.Select(f => new { tipo = f.Tipo, dia = f.Dia, inicio = f.Inicio.ToString("HH:mm"), fin = f.Fin.ToString("HH:mm") }).ToList()
        });

    // ---------- Ausencias y feriados (RF-ADM-04) ----------

    public Task<RespuestaApi<List<AusenciaApi>>> AusenciasAsync() => _api.GetAsync<List<AusenciaApi>>("api/v1/admin/ausencias");

    public Task<RespuestaApi<AusenciaApi>> AgregarAusenciaAsync(AusenciaFormulario f)
        => _api.PostAsync<AusenciaApi>("api/v1/admin/ausencias", new { profesionalId = f.ProfesionalId, desde = f.Desde, hasta = f.Hasta, motivo = (f.Motivo ?? "").Trim() });

    public Task<RespuestaApi<OperacionApi>> QuitarAusenciaAsync(int id) => _api.DeleteAsync<OperacionApi>($"api/v1/admin/ausencias/{id}");

    public Task<RespuestaApi<List<FeriadoApi>>> FeriadosAsync() => _api.GetAsync<List<FeriadoApi>>("api/v1/admin/feriados");

    public Task<RespuestaApi<FeriadoApi>> AgregarFeriadoAsync(DateOnly? fecha, string motivo)
        => _api.PostAsync<FeriadoApi>("api/v1/admin/feriados", new { fecha, motivo = (motivo ?? "").Trim() });

    public Task<RespuestaApi<OperacionApi>> QuitarFeriadoAsync(DateOnly fecha) => _api.DeleteAsync<OperacionApi>($"api/v1/admin/feriados/{fecha:yyyy-MM-dd}");

    // ---------- Parámetros, boxes, guardia, stock mínimo y consentimiento ----------

    public Task<RespuestaApi<List<ParametroApi>>> ParametrosAsync() => _api.GetAsync<List<ParametroApi>>("api/v1/admin/parametros");

    public Task<RespuestaApi<ParametroApi>> CambiarParametroAsync(string clave, string valor)
        => _api.PutAsync<ParametroApi>($"api/v1/admin/parametros/{Uri.EscapeDataString(clave)}", new { valor = (valor ?? "").Trim() });

    public Task<RespuestaApi<OperacionApi>> CambiarStockMinimoAsync(int articuloId, int minimo)
        => _api.PutAsync<OperacionApi>($"api/v1/admin/inventario/articulos/{articuloId}/minimo", new { stockMinimo = minimo });

    public Task<RespuestaApi<List<BoxApi>>> BoxesAsync() => _api.GetAsync<List<BoxApi>>("api/v1/internaciones/boxes");

    public Task<RespuestaApi<BoxApi>> AgregarBoxAsync(string nombre, string tipo) => _api.PostAsync<BoxApi>("api/v1/admin/boxes", new { nombre = (nombre ?? "").Trim(), tipo });

    public Task<RespuestaApi<BoxApi>> CambiarServicioBoxAsync(int id, bool activo) => _api.PutAsync<BoxApi>($"api/v1/admin/boxes/{id}/servicio", new { activo });

    public Task<RespuestaApi<object>> CambiarGuardiaAsync(int cuentaId) => _api.PutAsync<object>("api/v1/admin/guardia", new { cuentaId });

    public Task<RespuestaApi<List<DocumentoConsentimientoApi>>> ConsentimientosAsync(int prestacionId)
        => _api.GetAsync<List<DocumentoConsentimientoApi>>($"api/v1/admin/consentimientos?prestacionId={prestacionId}");

    public Task<RespuestaApi<DocumentoConsentimientoApi>> PublicarConsentimientoAsync(int prestacionId, string version, string titulo, string texto)
        => _api.PostAsync<DocumentoConsentimientoApi>("api/v1/admin/consentimientos", new { prestacionId, version = (version ?? "").Trim(), titulo = (titulo ?? "").Trim(), texto = (texto ?? "").Trim() });

    // ---------- Indicadores (RF-ADM-07) ----------

    public Task<RespuestaApi<IndicadoresApi>> IndicadoresAsync(DateOnly dia, DateOnly desde, DateOnly hasta)
        => _api.GetAsync<IndicadoresApi>($"api/v1/admin/indicadores?dia={dia:yyyy-MM-dd}&desde={desde:yyyy-MM-dd}&hasta={hasta:yyyy-MM-dd}");

    // ---------- Auditoría (RF-ADM-08) ----------

    public Task<RespuestaApi<PaginaApi<AuditoriaApi>>> AuditoriaAsync(string entidad, DateOnly? desde, int pagina)
    {
        var ruta = $"api/v1/admin/auditoria?page={pagina}&pageSize=50";
        if (!string.IsNullOrWhiteSpace(entidad))
        {
            ruta += $"&entidad={Uri.EscapeDataString(entidad.Trim())}";
        }

        if (desde is not null)
        {
            ruta += $"&desde={desde:yyyy-MM-dd}";
        }

        return _api.GetAsync<PaginaApi<AuditoriaApi>>(ruta);
    }

    // ---------- Derechos sobre datos personales (A-028, RF-CLI-19) ----------

    public Task<RespuestaApi<List<SolicitudDerechoApi>>> TodasLasSolicitudesAsync() => _api.GetAsync<List<SolicitudDerechoApi>>("api/v1/admin/derechos");

    public Task<RespuestaApi<SolicitudDerechoApi>> ResolverSolicitudAsync(int id, bool aprobar, string motivo)
        => _api.PostAsync<SolicitudDerechoApi>($"api/v1/admin/derechos/{id}/resolucion", new { aprobar, motivo = (motivo ?? "").Trim() });

    public Task<RespuestaApi<List<PoliticaConservacion>>> PoliticasAsync() => _api.GetAsync<List<PoliticaConservacion>>("api/v1/privacidad/politicas");

    public Task<RespuestaApi<List<SolicitudDerechoApi>>> MisSolicitudesAsync() => _api.GetAsync<List<SolicitudDerechoApi>>("api/v1/privacidad/solicitudes");

    public Task<RespuestaApi<ObstaculosApi>> ObstaculosAsync() => _api.GetAsync<ObstaculosApi>("api/v1/privacidad/obstaculos");

    public Task<RespuestaApi<SolicitudDerechoApi>> PedirEliminacionAsync(bool confirmado) => _api.PostAsync<SolicitudDerechoApi>("api/v1/privacidad/eliminacion", new { confirmado });

    public Task<RespuestaApi<SolicitudDerechoApi>> CancelarSolicitudAsync(int id) => _api.PostAsync<SolicitudDerechoApi>($"api/v1/privacidad/solicitudes/{id}/cancelacion");

    // El archivo JSON con mis datos; la página lo ofrece como data URL para descargar.
    public Task<RespuestaApi<ArchivoApi>> ExportarMisDatosAsync() => _api.GetArchivoAsync("api/v1/privacidad/exportacion");
}
