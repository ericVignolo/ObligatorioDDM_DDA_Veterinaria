using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Registro, verificación y recuperación con la API (sección C, tramo 3): POST /api/v1/cuentas, /verificacion,
// /verificacion/reenvio, /recuperacion y /recuperacion/confirmar. La API vuelve a validar todo y decide.
// Hereda de CuentaService y se registra en su lugar. «Mi cuenta» (tramo 13): PUT cuentas/yo y cuentas/yo/contrasena.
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

    public override bool PermiteCambioCorreo => false;

    public override async Task<ResultadoOperacion> ActualizarPerfilAsync(Cuenta cuenta, PerfilFormulario datos)
    {
        var respuesta = await _api.PutAsync<CuentaApi>("api/v1/cuentas/yo", new
        {
            nombre = datos.Nombre?.Trim() ?? "",
            apellido = datos.Apellido?.Trim() ?? "",
            telefono = datos.Telefono?.Trim() ?? "",
            calle = datos.Calle?.Trim() ?? "",
            numeroPuerta = datos.NumeroPuerta?.Trim() ?? "",
            apartamento = (datos.Apartamento ?? "").Trim(),
            localidad = datos.Localidad?.Trim() ?? "",
            departamento = datos.Departamento ?? "",
            referencias = (datos.Referencias ?? "").Trim()
        });
        if (!respuesta.Exito || respuesta.Valor == null)
        {
            return Error(respuesta);
        }

        // Se actualiza la cuenta de la sesión con lo que guardó la API.
        var c = respuesta.Valor;
        cuenta.Nombre = c.Nombre;
        cuenta.Apellido = c.Apellido;
        cuenta.Telefono = c.Telefono;
        cuenta.Calle = c.Calle;
        cuenta.NumeroPuerta = c.NumeroPuerta;
        cuenta.Apartamento = c.Apartamento;
        cuenta.Localidad = c.Localidad;
        cuenta.Departamento = c.Departamento;
        cuenta.Referencias = c.Referencias;
        return new ResultadoOperacion { Exito = true, Mensaje = "Guardamos los cambios de tu cuenta." };
    }

    public override async Task<ResultadoOperacion> CambiarContrasenaAsync(int cuentaId, CambioContrasenaFormulario datos)
    {
        var respuesta = await _api.PutAsync<MensajeApi>("api/v1/cuentas/yo/contrasena",
            new { contrasenaActual = datos.ContrasenaActual ?? "", contrasena = datos.Contrasena ?? "" });
        return respuesta.Exito
            ? new ResultadoOperacion { Exito = true, Mensaje = respuesta.Valor?.Mensaje ?? "Tu contraseña cambió. Ingresá con la contraseña nueva." }
            : Error(respuesta);
    }

    private static ResultadoOperacion Error<T>(RespuestaApi<T> respuesta)
        => new() { Exito = false, Codigo = respuesta.Codigo, Mensaje = respuesta.Mensaje };
}
