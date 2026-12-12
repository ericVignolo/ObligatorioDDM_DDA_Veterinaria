using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Activar la verificación en dos pasos con una app autenticadora (RNF-SEG-04). Obligatoria para el Administrador.
public class SegundoFactorApiService
{
    private readonly ApiCliente _api;

    public SegundoFactorApiService(ApiCliente api)
    {
        _api = api;
    }

    public Task<RespuestaApi<EstadoSegundoFactorApi>> EstadoAsync() => _api.GetAsync<EstadoSegundoFactorApi>("api/v1/cuentas/yo/segundo-factor");

    // Genera la clave secreta para cargar en la app (Google Authenticator, Microsoft Authenticator…).
    public Task<RespuestaApi<ConfiguracionSegundoFactorApi>> ConfigurarAsync() => _api.PostAsync<ConfiguracionSegundoFactorApi>("api/v1/cuentas/yo/segundo-factor/configuracion");

    // Con el código de 6 cifras de la app. La API cierra las sesiones: después hay que volver a ingresar.
    public Task<RespuestaApi<MensajeApi>> ActivarAsync(string codigo)
        => _api.PostAsync<MensajeApi>("api/v1/cuentas/yo/segundo-factor/activacion", new { codigo = (codigo ?? "").Trim() });

    // La clave en grupos de 4 para copiarla a mano sin errores.
    public static string EnGrupos(string secreto)
        => string.Join(" ", Enumerable.Range(0, (secreto.Length + 3) / 4).Select(i => secreto.Substring(i * 4, Math.Min(4, secreto.Length - i * 4))));
}
