using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Registro, verificación y recuperación con la API (sección C, tramo 3): POST /api/v1/cuentas, /verificacion,
// /verificacion/reenvio, /recuperacion y /recuperacion/confirmar. La API vuelve a validar todo y decide.
// Hereda de CuentaService y se registra en su lugar; lo de «Mi cuenta» sigue en memoria hasta su tramo.
public class CuentaApiService : CuentaService
{
    private readonly ApiCliente _api;

    public CuentaApiService(DocumentoLegalService documentosLegales, ApiCliente api) : base(documentosLegales)
    {
        _api = api;
    }

    public override async Task<ResultadoOperacion> RegistrarAsync(RegistroCliente datos)
    {
        var correo = datos.Correo.Trim().ToLowerInvariant();
        var respuesta = await _api.PostAsync<RespuestaCodigoApi>("api/v1/cuentas", new
        {
            nombre = datos.Nombre,
            apellido = datos.Apellido,
            correo,
            telefono = datos.Telefono,
            tipoDocumento = datos.TipoDocumento,
            numeroDocumento = datos.NumeroDocumento,
            calle = datos.Calle,
            numeroPuerta = datos.NumeroPuerta,
            apartamento = datos.Apartamento ?? "",
            localidad = datos.Localidad,
            departamento = datos.Departamento,
            referencias = datos.Referencias ?? "",
            contrasena = datos.Contrasena,
            aceptaTerminos = datos.AceptaTerminos,
            aceptaPrivacidad = datos.AceptaPrivacidad
        });

        if (!respuesta.Exito)
        {
            return Error(respuesta);
        }

        CorreoPendiente = correo;
        CodigoDesarrollo = respuesta.Valor?.CodigoDesarrollo ?? "";
        return new ResultadoOperacion { Exito = true, Mensaje = respuesta.Valor?.Mensaje ?? "" };
    }

    public override async Task<ResultadoOperacion> VerificarAsync(string correo, string codigo)
    {
        var respuesta = await _api.PostAsync<MensajeApi>("api/v1/cuentas/verificacion", new { correo, codigo = (codigo ?? "").Trim() });
        if (!respuesta.Exito)
        {
            return Error(respuesta);
        }

        CorreoPendiente = "";
        CodigoDesarrollo = "";
        return new ResultadoOperacion { Exito = true, Mensaje = respuesta.Valor?.Mensaje ?? "" };
    }

    public override async Task<ResultadoOperacion> ReenviarCodigoAsync(string correo)
    {
        var respuesta = await _api.PostAsync<RespuestaCodigoApi>("api/v1/cuentas/verificacion/reenvio", new { correo });
        if (!respuesta.Exito)
        {
            return Error(respuesta);
        }

        CodigoDesarrollo = respuesta.Valor?.CodigoDesarrollo ?? "";
        return new ResultadoOperacion { Exito = true, Mensaje = respuesta.Valor?.Mensaje ?? "" };
    }

    public override async Task<ResultadoOperacion> SolicitarRecuperacionAsync(string correo)
    {
        CorreoRecuperacion = correo.Trim().ToLowerInvariant();
        var respuesta = await _api.PostAsync<RespuestaCodigoApi>("api/v1/cuentas/recuperacion", new { correo = CorreoRecuperacion });
        if (!respuesta.Exito)
        {
            return Error(respuesta);
        }

        CodigoDesarrollo = respuesta.Valor?.CodigoDesarrollo ?? "";
        return new ResultadoOperacion { Exito = true, Mensaje = respuesta.Valor?.Mensaje ?? "" };
    }

    public override async Task<ResultadoOperacion> RestablecerAsync(string correo, string codigo, string nuevaContrasena)
    {
        var respuesta = await _api.PostAsync<MensajeApi>("api/v1/cuentas/recuperacion/confirmar",
            new { correo, codigo = (codigo ?? "").Trim(), contrasena = nuevaContrasena });
        if (!respuesta.Exito)
        {
            return Error(respuesta);
        }

        CorreoRecuperacion = "";
        CodigoDesarrollo = "";
        return new ResultadoOperacion { Exito = true, Mensaje = respuesta.Valor?.Mensaje ?? "" };
    }

    private static ResultadoOperacion Error<T>(RespuestaApi<T> respuesta)
        => new() { Exito = false, Codigo = respuesta.Codigo, Mensaje = respuesta.Mensaje };
}
