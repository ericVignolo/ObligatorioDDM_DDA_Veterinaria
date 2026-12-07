using System.Reflection;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Routing;
using Veterinaria.Api.Controllers;
using Veterinaria.Api.Services;

namespace Veterinaria.Tests;

// API — seguridad de la auditoría del 26/11 (Diego, 2026-12-07): C-02 clave JWT y X-01 política por defecto.
// C-03 está en ApiComunicacionesTests y A-05 en ApiCuentasTests.
public class ApiSeguridadTests
{
    private const string ClaveDemostracion = "SOLO-DESARROLLO-cambiar-en-produccion-3880ae997effa9ff4b5eb9e9d4fd47a7";

    // ---------- C-02 ----------

    [Fact]
    public void C02_fuera_de_Development_no_arranca_con_la_clave_de_demostracion()
    {
        var error = Assert.Throws<InvalidOperationException>(
            () => TokenService.ValidarClaveDeEntorno(new OpcionesJwt { Clave = ClaveDemostracion }, esDevelopment: false));

        Assert.Contains("Jwt__Clave", error.Message);
    }

    [Fact]
    public void C02_en_Development_la_clave_de_demostracion_sirve_y_afuera_una_propia_tambien()
    {
        TokenService.ValidarClaveDeEntorno(new OpcionesJwt { Clave = ClaveDemostracion }, esDevelopment: true);
        TokenService.ValidarClaveDeEntorno(new OpcionesJwt { Clave = new string('k', 48) }, esDevelopment: false);
    }

    [Fact]
    public void C02_la_clave_corta_falla_en_cualquier_ambiente()
    {
        Assert.Throws<InvalidOperationException>(() => TokenService.ValidarClaveDeEntorno(new OpcionesJwt { Clave = "corta" }, esDevelopment: true));
    }

    // ---------- X-01 ----------

    private static IEnumerable<(Type Controller, MethodInfo Accion)> Acciones()
        => typeof(TokenService).Assembly.GetTypes()
            .Where(t => typeof(ControllerBase).IsAssignableFrom(t) && !t.IsAbstract)
            .SelectMany(t => t.GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly)
                .Where(m => m.GetCustomAttributes<HttpMethodAttribute>().Any())
                .Select(m => (t, m)));

    private static bool EsPublica(Type controller, MethodInfo accion)
        => controller.GetCustomAttribute<AllowAnonymousAttribute>() != null || accion.GetCustomAttribute<AllowAnonymousAttribute>() != null;

    [Fact]
    public void X01_Program_define_la_politica_por_defecto_que_exige_sesion()
    {
        var program = File.ReadAllText(Path.Combine(Raiz(), "api", "Veterinaria.Api", "Program.cs"));

        Assert.Contains("FallbackPolicy", program);
        Assert.Contains("RequireAuthenticatedUser()", program);
    }

    [Fact]
    public void X01_solo_es_publico_lo_que_se_decidio()
    {
        var publicas = Acciones()
            .Where(a => EsPublica(a.Controller, a.Accion))
            .Select(a => $"{a.Controller.Name}.{a.Accion.Name}")
            .OrderBy(n => n)
            .ToList();

        var esperadas = new[]
        {
            "ArchivosController.Descargar",           // enlace firmado de 5 minutos (RNF-SEG-07)
            "ClinicaController.Obtener",
            "CuentasController.ConfirmarRecuperacion",
            "CuentasController.Registrar",
            "CuentasController.PedirRecuperacion",
            "CuentasController.Reenviar",
            "CuentasController.Verificar",
            "EspeciesController.Listar",
            "PrivacidadController.Politicas",
            "ProfesionalesController.Listar",
            "ProfesionalesController.Obtener",
            "ServiciosController.Listar",
            "ServiciosController.Obtener",
            "SesionesController.Cerrar",
            "SesionesController.Iniciar",
            "SesionesController.Refrescar"
        };

        Assert.Equal(esperadas.OrderBy(n => n), publicas);
    }

    [Fact]
    public void X01_lo_que_no_es_publico_pide_rol_o_sesion()
    {
        var sinProteccion = Acciones()
            .Where(a => !EsPublica(a.Controller, a.Accion))
            .Where(a => a.Controller.GetCustomAttribute<AuthorizeAttribute>() == null && a.Accion.GetCustomAttribute<AuthorizeAttribute>() == null)
            .Select(a => $"{a.Controller.Name}.{a.Accion.Name}")
            .ToList();

        // Con la política por defecto igual quedarían protegidas, pero cada acción declara su rol a propósito.
        Assert.Empty(sinProteccion);
    }

    private static string Raiz()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null && !Directory.Exists(Path.Combine(dir.FullName, "api")))
        {
            dir = dir.Parent;
        }

        return dir?.FullName ?? throw new DirectoryNotFoundException("No se encontró la raíz del repositorio.");
    }
}
