using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Cliente HTTP de la API (sección C, C-032). Lo usan los XxxApiService. Se registra con AddHttpClient y la
// dirección sale de appsettings (Api:Url).
// - Agrega el token de acceso a cada pedido.
// - Con un 401 renueva la sesión una vez (POST sesiones/refresco) y repite el pedido.
// - Devuelve los errores con el mensaje en español de la API (Problem Details).
public class ApiCliente
{
    public const string SinConexion = "No pudimos conectar con el servidor. Probá de nuevo en unos minutos.";
    public const string SesionVencida = "Tu sesión venció. Volvé a ingresar.";

    private readonly HttpClient _http;
    private readonly TokensApi _tokens;

    public ApiCliente(HttpClient http, TokensApi tokens)
    {
        _http = http;
        _tokens = tokens;
    }

    public Task<RespuestaApi<T>> GetAsync<T>(string ruta)
        => EnviarAsync<T>(() => new HttpRequestMessage(HttpMethod.Get, ruta));

    public Task<RespuestaApi<T>> PostAsync<T>(string ruta, object? cuerpo = null)
        => EnviarAsync<T>(() => ConCuerpo(HttpMethod.Post, ruta, cuerpo));

    public Task<RespuestaApi<T>> PutAsync<T>(string ruta, object? cuerpo = null)
        => EnviarAsync<T>(() => ConCuerpo(HttpMethod.Put, ruta, cuerpo));

    public Task<RespuestaApi<T>> DeleteAsync<T>(string ruta, object? cuerpo = null)
        => EnviarAsync<T>(() => ConCuerpo(HttpMethod.Delete, ruta, cuerpo));

    // Sube un archivo en multipart/form-data, en el campo «archivo» (foto del animal, adjuntos).
    public Task<RespuestaApi<T>> EnviarArchivoAsync<T>(HttpMethod metodo, string ruta, byte[] contenido, string nombre, string tipo)
        => EnviarAsync<T>(() =>
        {
            var archivo = new ByteArrayContent(contenido);
            archivo.Headers.ContentType = new MediaTypeHeaderValue(tipo);
            var formulario = new MultipartFormDataContent { { archivo, "archivo", nombre } };
            return new HttpRequestMessage(metodo, ruta) { Content = formulario };
        });

    // Baja un archivo (por ejemplo, la foto de un animal) con su tipo. La página lo muestra como data URL,
    // porque el navegador no puede mandar el token en un <img>.
    public async Task<RespuestaApi<ArchivoApi>> GetArchivoAsync(string ruta)
    {
        try
        {
            var (respuesta, error) = await MandarConRenovacionAsync<ArchivoApi>(() => new HttpRequestMessage(HttpMethod.Get, ruta));
            if (respuesta == null)
            {
                return error!;
            }

            using (respuesta)
            {
                if (!respuesta.IsSuccessStatusCode)
                {
                    var (codigo, mensaje) = await LeerProblemaAsync(respuesta);
                    return new RespuestaApi<ArchivoApi> { Estado = (int)respuesta.StatusCode, Codigo = codigo, Mensaje = mensaje };
                }

                return new RespuestaApi<ArchivoApi>
                {
                    Exito = true,
                    Estado = (int)respuesta.StatusCode,
                    Valor = new ArchivoApi
                    {
                        Contenido = await respuesta.Content.ReadAsByteArrayAsync(),
                        Tipo = respuesta.Content.Headers.ContentType?.MediaType ?? "application/octet-stream"
                    }
                };
            }
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            return new RespuestaApi<ArchivoApi> { Estado = 0, Codigo = "SIN_CONEXION", Mensaje = SinConexion };
        }
    }

    private static HttpRequestMessage ConCuerpo(HttpMethod metodo, string ruta, object? cuerpo)
    {
        var pedido = new HttpRequestMessage(metodo, ruta);
        if (cuerpo != null)
        {
            pedido.Content = JsonContent.Create(cuerpo, cuerpo.GetType());
        }

        return pedido;
    }

    private async Task<RespuestaApi<T>> EnviarAsync<T>(Func<HttpRequestMessage> crear)
    {
        try
        {
            var (respuesta, error) = await MandarConRenovacionAsync<T>(crear);
            if (respuesta == null)
            {
                return error!;
            }

            using (respuesta)
            {
                return await LeerAsync<T>(respuesta);
            }
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            return new RespuestaApi<T> { Estado = 0, Codigo = "SIN_CONEXION", Mensaje = SinConexion };
        }
    }

    // Manda el pedido; con un 401 renueva una vez y lo repite. Si la sesión venció devuelve el error.
    private async Task<(HttpResponseMessage? Respuesta, RespuestaApi<T>? Error)> MandarConRenovacionAsync<T>(Func<HttpRequestMessage> crear)
    {
        var tokenUsado = _tokens.Acceso;
        var respuesta = await MandarAsync(crear(), tokenUsado);

        if (respuesta.StatusCode == HttpStatusCode.Unauthorized && tokenUsado != "")
        {
            respuesta.Dispose();
            if (!await RenovarAsync(tokenUsado))
            {
                _tokens.AvisarVencida();
                return (null, new RespuestaApi<T> { Estado = 401, Codigo = "SESION_INVALIDA", Mensaje = SesionVencida });
            }

            respuesta = await MandarAsync(crear(), _tokens.Acceso);
        }

        return (respuesta, null);
    }

    private Task<HttpResponseMessage> MandarAsync(HttpRequestMessage pedido, string token)
    {
        if (token != "")
        {
            pedido.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        }

        return _http.SendAsync(pedido);
    }

    // Devuelve true si hay un token de acceso nuevo para repetir el pedido.
    private async Task<bool> RenovarAsync(string tokenVencido)
    {
        await _tokens.Candado.WaitAsync();
        try
        {
            // Otro pedido ya renovó mientras este esperaba.
            if (_tokens.Acceso != "" && _tokens.Acceso != tokenVencido)
            {
                return true;
            }

            if (_tokens.Refresco == "")
            {
                return false;
            }

            using var respuesta = await _http.PostAsJsonAsync("api/v1/sesiones/refresco", new { tokenRefresco = _tokens.Refresco });
            if (!respuesta.IsSuccessStatusCode)
            {
                return false;
            }

            var sesion = await respuesta.Content.ReadFromJsonAsync<SesionApi>();
            if (sesion == null || sesion.TokenAcceso == "")
            {
                return false;
            }

            _tokens.Guardar(sesion.TokenAcceso, sesion.TokenRefresco);
            return true;
        }
        finally
        {
            _tokens.Candado.Release();
        }
    }

    private static async Task<RespuestaApi<T>> LeerAsync<T>(HttpResponseMessage respuesta)
    {
        var estado = (int)respuesta.StatusCode;
        if (respuesta.IsSuccessStatusCode)
        {
            var valor = respuesta.StatusCode == HttpStatusCode.NoContent || respuesta.Content.Headers.ContentLength == 0
                ? default
                : await respuesta.Content.ReadFromJsonAsync<T>();
            return new RespuestaApi<T> { Exito = true, Estado = estado, Valor = valor };
        }

        var (codigo, mensaje) = await LeerProblemaAsync(respuesta);
        return new RespuestaApi<T> { Estado = estado, Codigo = codigo, Mensaje = mensaje };
    }

    // Problem Details: «detail» y la extensión «code»; en errores de validación, los mensajes de «errors».
    private static async Task<(string Codigo, string Mensaje)> LeerProblemaAsync(HttpResponseMessage respuesta)
    {
        var porDefecto = respuesta.StatusCode switch
        {
            HttpStatusCode.Unauthorized => SesionVencida,
            HttpStatusCode.Forbidden => "No tenés permiso para hacer esto.",
            HttpStatusCode.NotFound => "No encontramos lo que buscabas.",
            HttpStatusCode.TooManyRequests => "Hiciste muchos pedidos seguidos. Esperá un minuto y volvé a intentar.",
            _ => "Algo salió mal. Probá de nuevo en unos minutos."
        };

        try
        {
            var texto = await respuesta.Content.ReadAsStringAsync();
            if (string.IsNullOrWhiteSpace(texto))
            {
                return ("", porDefecto);
            }

            using var json = JsonDocument.Parse(texto);
            var raiz = json.RootElement;
            var codigo = raiz.TryGetProperty("code", out var c) && c.ValueKind == JsonValueKind.String ? c.GetString() ?? "" : "";

            if (raiz.TryGetProperty("errors", out var errores) && errores.ValueKind == JsonValueKind.Object)
            {
                var mensajes = errores.EnumerateObject()
                    .SelectMany(e => e.Value.ValueKind == JsonValueKind.Array ? e.Value.EnumerateArray().Select(m => m.GetString() ?? "") : Array.Empty<string>())
                    .Where(m => m != "")
                    .Distinct()
                    .ToList();
                if (mensajes.Count > 0)
                {
                    return (codigo == "" ? "DATOS_INVALIDOS" : codigo, string.Join(" ", mensajes));
                }
            }

            var detalle = raiz.TryGetProperty("detail", out var d) && d.ValueKind == JsonValueKind.String ? d.GetString() ?? "" : "";
            return (codigo, detalle == "" ? porDefecto : detalle);
        }
        catch (JsonException)
        {
            return ("", porDefecto);
        }
    }
}
