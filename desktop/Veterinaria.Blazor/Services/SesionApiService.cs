using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Sesión contra la API (sección C, C-032, RNF-SEG-03). Hereda de SesionService para que las páginas sigan
// usando lo mismo (Iniciada, CuentaActual, PersonalActual, TieneRol…). Program.cs la registra en su lugar.
// Los permisos los controla la API en cada pedido; acá solo se decide qué mostrar.
public class SesionApiService : SesionService
{
    // Roles de la API → los textos que usa Blazor.
    public const string RolRecepcionApi = "Recepcionista";
    public const string CodigoSegundoFactorRequerido = "SEGUNDO_FACTOR_REQUERIDO";

    private static readonly string[] RolesPersonal = { "Administrador", "Veterinario", RolRecepcionApi };

    private readonly ApiCliente _api;
    private readonly TokensApi _tokens;
    private List<string> _roles = new();

    public SesionApiService(CuentaService cuentas, PersonalService personal, ApiCliente api, TokensApi tokens)
        : base(cuentas, personal)
    {
        _api = api;
        _tokens = tokens;
        _tokens.Vencida += Olvidar;
    }

    public IReadOnlyList<string> Roles => _roles;

    // RNF-SEG-04: el Administrador ingresó sin la verificación en dos pasos activa; hasta activarla, la API solo
    // le deja ver su cuenta y configurarla (pantalla /panel/dos-pasos).
    public bool DebeConfigurarSegundoFactor { get; private set; }

    // Blazor llama «Recepción» a lo que en la API es «Recepcionista».
    public static string RolApi(string rolBlazor) => rolBlazor == PersonalService.Recepcion ? RolRecepcionApi : rolBlazor;

    public override bool TieneRol(string rol) => _roles.Contains(RolApi(rol));

    public override async Task<ResultadoOperacion> IngresarAsync(InicioSesion datos)
    {
        var codigo = string.IsNullOrWhiteSpace(datos.CodigoSegundoFactor) ? null : datos.CodigoSegundoFactor.Trim();
        var respuesta = await _api.PostAsync<SesionApi>("api/v1/sesiones",
            new { correo = datos.Correo.Trim(), contrasena = datos.Contrasena, codigoSegundoFactor = codigo });

        if (!respuesta.Exito || respuesta.Valor == null)
        {
            return new ResultadoOperacion { Exito = false, Codigo = respuesta.Codigo, Mensaje = respuesta.Mensaje };
        }

        var sesion = respuesta.Valor;
        if (sesion.RequiereSegundoFactor)
        {
            return new ResultadoOperacion
            {
                Exito = false,
                Codigo = CodigoSegundoFactorRequerido,
                Mensaje = "Ingresá el código de 6 cifras de tu app autenticadora."
            };
        }

        _tokens.Guardar(sesion.TokenAcceso, sesion.TokenRefresco);
        _roles = sesion.Roles.ToList();
        DebeConfigurarSegundoFactor = sesion.DebeConfigurarSegundoFactor;

        // Los datos de la cuenta (nombre, apellido, correo…) salen de GET cuentas/yo.
        var yo = (await _api.GetAsync<CuentaApi>("api/v1/cuentas/yo")).Valor;
        var rolPersonal = RolesPersonal.FirstOrDefault(_roles.Contains);
        if (rolPersonal != null)
        {
            CuentaActual = null;
            PersonalActual = new Personal
            {
                Id = sesion.CuentaId,
                Nombre = sesion.Nombre,
                Correo = yo?.Correo ?? datos.Correo.Trim().ToLowerInvariant(),
                Rol = rolPersonal == RolRecepcionApi ? PersonalService.Recepcion : rolPersonal,
                Activo = true
            };
        }
        else
        {
            PersonalActual = null;
            CuentaActual = ACuenta(yo, sesion);
        }

        AvisarCambio();
        var mensaje = sesion.DebeConfigurarSegundoFactor
            ? "Ingresaste. Como Administrador tenés que activar la verificación en dos pasos antes de usar el panel."
            : $"Hola, {sesion.Nombre}.";
        return new ResultadoOperacion { Exito = true, Mensaje = mensaje };
    }

    public override void Salir()
    {
        var refresco = _tokens.Refresco;
        Olvidar();

        // Revoca el token de refresco en la API; si no responde, el token vence solo (7 días).
        if (refresco != "")
        {
            _ = _api.DeleteAsync<object>("api/v1/sesiones", new { tokenRefresco = refresco });
        }
    }

    // Deja la pestaña sin sesión (al salir o cuando la API dice que la sesión venció).
    private void Olvidar()
    {
        _tokens.Limpiar();
        _roles = new List<string>();
        DebeConfigurarSegundoFactor = false;
        CuentaActual = null;
        PersonalActual = null;
        AvisarCambio();
    }

    private static Cuenta ACuenta(CuentaApi? yo, SesionApi sesion)
    {
        if (yo == null)
        {
            return new Cuenta { Id = sesion.CuentaId, Nombre = sesion.Nombre, Verificada = true };
        }

        return new Cuenta
        {
            Id = yo.Id,
            Nombre = yo.Nombre,
            Apellido = yo.Apellido,
            Correo = yo.Correo,
            Telefono = yo.Telefono,
            TipoDocumento = yo.TipoDocumento,
            NumeroDocumento = yo.NumeroDocumento,
            Calle = yo.Calle,
            NumeroPuerta = yo.NumeroPuerta,
            Apartamento = yo.Apartamento,
            Localidad = yo.Localidad,
            Departamento = yo.Departamento,
            Referencias = yo.Referencias,
            Verificada = yo.Verificada
        };
    }
}
