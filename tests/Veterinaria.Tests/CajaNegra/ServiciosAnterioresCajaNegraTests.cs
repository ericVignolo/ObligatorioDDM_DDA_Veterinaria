using System.Reflection;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Veterinaria.Api.Controllers;
using Veterinaria.Api.Repositories;
using Veterinaria.Api.Services;
using ApiModelos = Veterinaria.Api.Models;
using Turno = Veterinaria.Blazor.Models.Turno;

namespace Veterinaria.Tests.CajaNegra;

// Pruebas de caja negra de «servicios ya realizados» (precisión de RF-VET-01 y RF-REC-01, 2026-12-03),
// escritas solo desde la especificación, los modelos, los DTOs y las firmas públicas, sin ver la implementación.
// Reglas: solo cuentan turnos Finalizados, solo del animal pedido, del más reciente al más antiguo;
// la «última vez del mismo servicio» no cuenta el turno que se está mirando y es null si nunca.
// API: tope de 20 en la lista, pero la última vez se busca en todos; animal inexistente o inactivo → 404.
public class ServiciosAnterioresCajaNegraTests
{
    private const int Ferreira = 1;
    private const int Acosta = 3;
    private const int Consulta = 1;
    private const int Vacunacion = 2;
    private const int Toby = 1;
    private const int Mishi = 2;
    private const int Canela = 4;

    // ---------- Escritorio (sección A) ----------

    // Reserva un turno con Ferreira en un día que atiende y le fija estado e inicio (pasado) a mano.
    private static Turno TurnoCon(Fabrica f, int clienteId, int animalId, int prestacionId, int hora, int minuto, string estado, int haceDias)
    {
        var dia = f.DiaQueAtiende(Ferreira);
        var r = f.Agenda.Reservar(clienteId, animalId, prestacionId, Ferreira, Fabrica.A(dia, hora, minuto), out var turno);
        Assert.True(r.Exito, r.Mensaje);
        Assert.NotNull(turno);
        turno!.Estado = estado;
        turno.Inicio = DateTime.Today.AddDays(-haceDias).AddHours(hora).AddMinutes(minuto);
        turno.Fin = turno.Inicio.AddMinutes(prestacionId == Vacunacion ? 15 : 30);
        return turno;
    }

    private static (Fabrica f, int clienteId, int animalId) ClienteConAnimal()
    {
        var f = new Fabrica();
        var cuenta = f.ClienteVerificado();
        var animal = f.AnimalDe(cuenta.Id, nombre: "Rocco");
        return (f, cuenta.Id, animal.Id);
    }

    [Fact]
    public void Escritorio_solo_cuenta_los_turnos_finalizados()
    {
        var (f, cliente, animal) = ClienteConAnimal();
        var finalizado = TurnoCon(f, cliente, animal, Consulta, 9, 0, "Finalizado", 10);
        TurnoCon(f, cliente, animal, Consulta, 9, 30, "Cancelado", 11);
        TurnoCon(f, cliente, animal, Consulta, 10, 0, "Ausente", 12);
        TurnoCon(f, cliente, animal, Consulta, 10, 30, "En curso", 13);
        TurnoCon(f, cliente, animal, Consulta, 11, 0, "En espera", 14);
        TurnoCon(f, cliente, animal, Consulta, 12, 0, Veterinaria.Blazor.Services.AgendaService.PendienteSena, 15);
        TurnoCon(f, cliente, animal, Consulta, 12, 30, "Confirmado", 16);

        var servicios = f.Agenda.ServiciosAnteriores(animal);

        Assert.Single(servicios);
        Assert.Equal(finalizado.Id, servicios[0].Id);
        Assert.All(servicios, t => Assert.Equal("Finalizado", t.Estado));
    }

    [Fact]
    public void Escritorio_solo_trae_los_del_animal_pedido()
    {
        var (f, cliente, animal) = ClienteConAnimal();
        var otro = f.AnimalDe(cliente, nombre: "Pancho");
        TurnoCon(f, cliente, animal, Consulta, 9, 0, "Finalizado", 5);
        TurnoCon(f, cliente, otro.Id, Consulta, 9, 30, "Finalizado", 6);

        var servicios = f.Agenda.ServiciosAnteriores(animal);

        Assert.Single(servicios);
        Assert.All(servicios, t => Assert.Equal(animal, t.AnimalId));
    }

    [Fact]
    public void Escritorio_ordena_del_mas_reciente_al_mas_antiguo()
    {
        var (f, cliente, animal) = ClienteConAnimal();
        var medio = TurnoCon(f, cliente, animal, Consulta, 9, 0, "Finalizado", 50);
        var reciente = TurnoCon(f, cliente, animal, Vacunacion, 9, 30, "Finalizado", 5);
        var antiguo = TurnoCon(f, cliente, animal, Consulta, 10, 0, "Finalizado", 200);

        var ids = f.Agenda.ServiciosAnteriores(animal).Select(t => t.Id).ToList();

        Assert.Equal(new[] { reciente.Id, medio.Id, antiguo.Id }, ids);
    }

    [Fact]
    public void Escritorio_animal_sin_servicios_devuelve_lista_vacia()
    {
        var (f, _, animal) = ClienteConAnimal();

        Assert.Empty(f.Agenda.ServiciosAnteriores(animal));
    }

    [Fact]
    public void Escritorio_ultimo_del_mismo_servicio_es_el_finalizado_mas_reciente_de_esa_prestacion()
    {
        var (f, cliente, animal) = ClienteConAnimal();
        TurnoCon(f, cliente, animal, Vacunacion, 9, 0, "Finalizado", 300);
        var ultima = TurnoCon(f, cliente, animal, Vacunacion, 9, 30, "Finalizado", 40);
        TurnoCon(f, cliente, animal, Consulta, 10, 0, "Finalizado", 2);
        TurnoCon(f, cliente, animal, Vacunacion, 10, 30, "Cancelado", 3);

        var resultado = f.Agenda.UltimoDelMismoServicio(animal, Vacunacion);

        Assert.NotNull(resultado);
        Assert.Equal(ultima.Id, resultado!.Id);
    }

    [Fact]
    public void Escritorio_ultimo_del_mismo_servicio_no_cuenta_el_turno_que_se_mira()
    {
        var (f, cliente, animal) = ClienteConAnimal();
        var anterior = TurnoCon(f, cliente, animal, Vacunacion, 9, 0, "Finalizado", 100);
        var mirado = TurnoCon(f, cliente, animal, Vacunacion, 9, 30, "Finalizado", 1);

        var resultado = f.Agenda.UltimoDelMismoServicio(animal, Vacunacion, mirado.Id);

        Assert.NotNull(resultado);
        Assert.Equal(anterior.Id, resultado!.Id);
    }

    [Fact]
    public void Escritorio_ultimo_del_mismo_servicio_es_null_si_solo_esta_el_turno_mirado()
    {
        var (f, cliente, animal) = ClienteConAnimal();
        var mirado = TurnoCon(f, cliente, animal, Vacunacion, 9, 0, "Finalizado", 1);

        Assert.Null(f.Agenda.UltimoDelMismoServicio(animal, Vacunacion, mirado.Id));
    }

    [Fact]
    public void Escritorio_ultimo_del_mismo_servicio_es_null_si_nunca_lo_tuvo()
    {
        var (f, cliente, animal) = ClienteConAnimal();
        TurnoCon(f, cliente, animal, Consulta, 9, 0, "Finalizado", 10);
        TurnoCon(f, cliente, animal, Vacunacion, 9, 30, "Cancelado", 20);

        Assert.Null(f.Agenda.UltimoDelMismoServicio(animal, Vacunacion));
    }

    [Fact]
    public void Escritorio_ultimo_del_mismo_servicio_no_mira_otros_animales()
    {
        var (f, cliente, animal) = ClienteConAnimal();
        var otro = f.AnimalDe(cliente, nombre: "Pancho");
        TurnoCon(f, cliente, otro.Id, Vacunacion, 9, 0, "Finalizado", 10);

        Assert.Null(f.Agenda.UltimoDelMismoServicio(animal, Vacunacion));
    }

    [Fact]
    public void Demo_Mishi_tiene_una_vacunacion_finalizada_hace_330_dias_con_Ferreira()
    {
        var f = new Fabrica();

        var servicios = f.Agenda.ServiciosAnteriores(Mishi);

        var vacuna = Assert.Single(servicios, t => t.PrestacionId == Vacunacion);
        Assert.Equal(Ferreira, vacuna.ProfesionalId);
        Assert.Equal(100, vacuna.ClienteId);
        Assert.Equal("Finalizado", vacuna.Estado);
        Assert.Equal(DateOnly.FromDateTime(DateTime.Today.AddDays(-330)), DateOnly.FromDateTime(vacuna.Inicio));
        Assert.All(servicios, t => Assert.Equal(Mishi, t.AnimalId));

        var ultima = f.Agenda.UltimoDelMismoServicio(Mishi, Vacunacion);
        Assert.NotNull(ultima);
        Assert.Equal(vacuna.Id, ultima!.Id);
    }

    [Fact]
    public void Demo_Toby_tiene_una_vacunacion_finalizada_hace_60_dias()
    {
        var f = new Fabrica();

        var ultima = f.Agenda.UltimoDelMismoServicio(Toby, Vacunacion);

        Assert.NotNull(ultima);
        Assert.Equal("Finalizado", ultima!.Estado);
        Assert.Equal(DateOnly.FromDateTime(DateTime.Today.AddDays(-60)), DateOnly.FromDateTime(ultima.Inicio));
    }

    [Fact]
    public void Demo_Canela_tiene_una_consulta_finalizada_hace_30_dias_con_Acosta()
    {
        var f = new Fabrica();

        var ultima = f.Agenda.UltimoDelMismoServicio(Canela, Consulta);

        Assert.NotNull(ultima);
        Assert.Equal(Acosta, ultima!.ProfesionalId);
        Assert.Equal("Finalizado", ultima.Estado);
        Assert.Equal(DateOnly.FromDateTime(DateTime.Today.AddDays(-30)), DateOnly.FromDateTime(ultima.Inicio));
    }

    [Fact]
    public void Demo_los_servicios_anteriores_no_aparecen_entre_los_turnos_de_hoy_y_manana()
    {
        var f = new Fabrica();
        var hoy = DateOnly.FromDateTime(DateTime.Today);
        var proximos = f.Agenda.TurnosEntre(hoy, hoy.AddDays(1));

        Assert.DoesNotContain(proximos, t => t.Estado == "Finalizado" && t.Inicio < DateTime.Today);
        Assert.All(f.Agenda.ServiciosAnteriores(Mishi), t => Assert.True(t.Inicio < DateTime.Today));
    }

    // ---------- API ----------

    private class Reloj : TimeProvider
    {
        public DateTime Ahora { get; set; } = new(2026, 11, 23, 8, 0, 0);
        public override TimeZoneInfo LocalTimeZone => TimeZoneInfo.Utc;
        public override DateTimeOffset GetUtcNow() => new(DateTime.SpecifyKind(Ahora, DateTimeKind.Utc));
    }

    // Doble del repositorio que cumple el contrato de ITurnoRepository para lo que usa esta consulta.
    private class TurnosEnMemoria : ITurnoRepository
    {
        public List<ApiModelos.Profesional> Profesionales { get; } = new();
        public List<ApiModelos.Prestacion> Prestaciones { get; } = new();
        public List<ApiModelos.Animal> Animales { get; } = new();
        public List<ApiModelos.Turno> Turnos { get; } = new();

        public Task<ApiModelos.Profesional?> ObtenerProfesionalAsync(int id) => Task.FromResult(Profesionales.FirstOrDefault(p => p.Id == id));
        public Task<int?> ObtenerProfesionalIdDeCuentaAsync(int cuentaId) => Task.FromResult<int?>(null);
        public Task<ApiModelos.Prestacion?> ObtenerPrestacionAsync(int id) => Task.FromResult(Prestaciones.FirstOrDefault(p => p.Id == id));
        public Task<ApiModelos.Animal?> ObtenerAnimalDeClienteAsync(int animalId, int clienteId)
            => Task.FromResult(Animales.FirstOrDefault(a => a.Id == animalId && a.Activo && a.Responsables.Any(r => r.CuentaId == clienteId && r.Hasta == null)));
        public Task<List<ApiModelos.Turno>> ObtenerTurnosAsync(int profesionalId, int animalId, DateTime desde, DateTime hasta)
            => Task.FromResult(Turnos.Where(t => (t.ProfesionalId == profesionalId || t.AnimalId == animalId) && t.Inicio < hasta && t.Fin > desde).ToList());
        public Task<HashSet<DateOnly>> ObtenerFeriadosAsync(DateOnly desde, DateOnly hasta) => Task.FromResult(new HashSet<DateOnly>());
        public Task<Dictionary<string, string>> ObtenerParametrosAsync() => Task.FromResult(new Dictionary<string, string>());
        public Task<int> ContarAusenciasAsync(int clienteId, DateTime desde) => Task.FromResult(0);
        public Task<List<ApiModelos.Turno>> ObtenerDeClienteAsync(int clienteId, bool proximos, DateTime ahora, int saltar, int tomar)
            => Task.FromResult(new List<ApiModelos.Turno>());
        public Task<int> ContarDeClienteAsync(int clienteId, bool proximos, DateTime ahora) => Task.FromResult(0);
        public Task<ApiModelos.Turno?> ObtenerAsync(int id) => Task.FromResult(Turnos.FirstOrDefault(t => t.Id == id));
        public Task<List<ApiModelos.Turno>> ObtenerDelDiaAsync(DateOnly fecha, int? profesionalId, string? estado)
            => Task.FromResult(new List<ApiModelos.Turno>());
        public Task<ApiModelos.Animal?> ObtenerAnimalAsync(int animalId) => Task.FromResult(Animales.FirstOrDefault(a => a.Id == animalId && a.Activo));
        public Task<List<ApiModelos.Turno>> ObtenerFinalizadosDeAnimalAsync(int animalId)
            => Task.FromResult(Turnos.Where(t => t.AnimalId == animalId && t.Estado == "Finalizado").OrderByDescending(t => t.Inicio).ToList());
        public Task<List<ApiModelos.Cuenta>> BuscarClientesAsync(string texto, int saltar, int tomar) => Task.FromResult(new List<ApiModelos.Cuenta>());
        public Task<int> ContarClientesAsync(string texto) => Task.FromResult(0);
        public Task<List<ApiModelos.Animal>> ObtenerAnimalesDeClienteAsync(int clienteId) => Task.FromResult(new List<ApiModelos.Animal>());
        public void Agregar(ApiModelos.Turno turno) => Turnos.Add(turno);
        public void AgregarAuditoria(ApiModelos.Auditoria registro) { }
        public Task GuardarAsync() => Task.CompletedTask;
        public Task<T> EnTransaccionConBloqueoAsync<T>(int profesionalId, int animalId, Func<Task<T>> accion) => accion();
    }

    private class EscenarioApi
    {
        public TurnosEnMemoria Repo { get; } = new();
        public TurnoService Servicio { get; }
        private int _siguienteId = 1;

        public EscenarioApi()
        {
            Repo.Profesionales.Add(new ApiModelos.Profesional { Id = 1, Nombre = "Dra. Lucía Ferreira", Activo = true, Publicado = true });
            Repo.Profesionales.Add(new ApiModelos.Profesional { Id = 3, Nombre = "Dr. Pablo Acosta", Activo = true, Publicado = true });
            Repo.Prestaciones.Add(new ApiModelos.Prestacion { Id = 1, Nombre = "Consulta clínica general", DuracionMinutos = 30 });
            Repo.Prestaciones.Add(new ApiModelos.Prestacion { Id = 2, Nombre = "Vacunación", DuracionMinutos = 15 });
            Repo.Animales.Add(Animal(100, "Luna", true));
            Repo.Animales.Add(Animal(101, "Sombra", false));
            Repo.Animales.Add(Animal(102, "Pancho", true));
            Servicio = new TurnoService(Repo, new Reloj());
        }

        private static ApiModelos.Animal Animal(int id, string nombre, bool activo)
        {
            var a = new ApiModelos.Animal { Id = id, Nombre = nombre, EspecieId = 1, Especie = new ApiModelos.Especie { Id = 1, Nombre = "Perro" }, Activo = activo };
            a.Responsables.Add(new ApiModelos.Responsabilidad { CuentaId = 10, AnimalId = id });
            return a;
        }

        public ApiModelos.Turno Turno(int animalId, int prestacionId, int profesionalId, DateTime inicio, string estado = "Finalizado")
        {
            var t = new ApiModelos.Turno
            {
                Id = _siguienteId++,
                ClienteId = 10,
                AnimalId = animalId,
                Animal = Repo.Animales.First(a => a.Id == animalId),
                PrestacionId = prestacionId,
                Prestacion = Repo.Prestaciones.First(p => p.Id == prestacionId),
                ProfesionalId = profesionalId,
                Profesional = Repo.Profesionales.First(p => p.Id == profesionalId),
                Inicio = inicio,
                Fin = inicio.AddMinutes(30),
                Estado = estado
            };
            Repo.Turnos.Add(t);
            return t;
        }
    }

    private static readonly DateTime Base = new(2026, 11, 20, 10, 0, 0);

    [Fact]
    public async Task Api_lista_solo_finalizados_del_animal_del_mas_reciente_al_mas_antiguo()
    {
        var e = new EscenarioApi();
        var antiguo = e.Turno(100, Consulta, Ferreira, Base.AddDays(-200));
        var reciente = e.Turno(100, Vacunacion, Acosta, Base.AddDays(-3));
        var medio = e.Turno(100, Consulta, Ferreira, Base.AddDays(-40));
        e.Turno(100, Consulta, Ferreira, Base.AddDays(-1), "Cancelado");
        e.Turno(100, Consulta, Ferreira, Base.AddDays(-2), "Ausente");
        e.Turno(102, Consulta, Ferreira, Base.AddDays(-5));

        var r = await e.Servicio.ServiciosAnterioresAsync(100, null);

        Assert.True(r.Exito);
        Assert.Equal(100, r.Valor!.AnimalId);
        Assert.Equal("Luna", r.Valor.Animal);
        Assert.Equal(new[] { reciente.Id, medio.Id, antiguo.Id }, r.Valor.Servicios.Select(s => s.TurnoId).ToArray());
    }

    [Fact]
    public async Task Api_cada_servicio_trae_fecha_servicio_y_profesional()
    {
        var e = new EscenarioApi();
        var t = e.Turno(100, Vacunacion, Acosta, Base.AddDays(-10));

        var r = await e.Servicio.ServiciosAnterioresAsync(100, null);

        var s = Assert.Single(r.Valor!.Servicios);
        Assert.Equal(t.Id, s.TurnoId);
        Assert.Equal(t.Inicio, s.Fecha);
        Assert.Equal(Vacunacion, s.PrestacionId);
        Assert.Equal("Vacunación", s.Prestacion);
        Assert.Equal("Dr. Pablo Acosta", s.Profesional);
    }

    [Fact]
    public async Task Api_sin_prestacion_la_ultima_vez_es_null()
    {
        var e = new EscenarioApi();
        e.Turno(100, Vacunacion, Ferreira, Base.AddDays(-10));

        var r = await e.Servicio.ServiciosAnterioresAsync(100, null);

        Assert.True(r.Exito);
        Assert.Null(r.Valor!.UltimoDelMismoServicio);
    }

    [Fact]
    public async Task Api_ultima_vez_del_mismo_servicio_es_la_mas_reciente_de_esa_prestacion()
    {
        var e = new EscenarioApi();
        e.Turno(100, Vacunacion, Ferreira, Base.AddDays(-400));
        var ultima = e.Turno(100, Vacunacion, Acosta, Base.AddDays(-30));
        e.Turno(100, Consulta, Ferreira, Base.AddDays(-2));
        e.Turno(100, Vacunacion, Ferreira, Base.AddDays(-1), "Cancelado");

        var r = await e.Servicio.ServiciosAnterioresAsync(100, Vacunacion);

        Assert.NotNull(r.Valor!.UltimoDelMismoServicio);
        Assert.Equal(ultima.Id, r.Valor.UltimoDelMismoServicio!.TurnoId);
        Assert.Equal(Vacunacion, r.Valor.UltimoDelMismoServicio.PrestacionId);
    }

    [Fact]
    public async Task Api_ultima_vez_es_null_si_nunca_tuvo_ese_servicio()
    {
        var e = new EscenarioApi();
        e.Turno(100, Consulta, Ferreira, Base.AddDays(-10));
        e.Turno(102, Vacunacion, Ferreira, Base.AddDays(-10));

        var r = await e.Servicio.ServiciosAnterioresAsync(100, Vacunacion);

        Assert.True(r.Exito);
        Assert.Null(r.Valor!.UltimoDelMismoServicio);
    }

    [Fact]
    public async Task Api_animal_inexistente_devuelve_404_animal_no_encontrado()
    {
        var e = new EscenarioApi();

        var r = await e.Servicio.ServiciosAnterioresAsync(999, null);

        Assert.False(r.Exito);
        Assert.Equal(404, r.Estado);
        Assert.Equal("ANIMAL_NO_ENCONTRADO", r.Codigo);
    }

    [Fact]
    public async Task Api_animal_inactivo_devuelve_404_animal_no_encontrado()
    {
        var e = new EscenarioApi();
        e.Turno(101, Consulta, Ferreira, Base.AddDays(-10));

        var r = await e.Servicio.ServiciosAnterioresAsync(101, Consulta);

        Assert.False(r.Exito);
        Assert.Equal(404, r.Estado);
        Assert.Equal("ANIMAL_NO_ENCONTRADO", r.Codigo);
    }

    [Fact]
    public void Api_el_tope_de_la_lista_es_20()
    {
        Assert.Equal(20, TurnoService.MaximoServiciosAnteriores);
    }

    [Fact]
    public async Task Api_la_lista_tiene_como_maximo_20_y_son_los_mas_recientes()
    {
        var e = new EscenarioApi();
        var turnos = Enumerable.Range(1, 25).Select(i => e.Turno(100, Consulta, Ferreira, Base.AddDays(-i))).ToList();

        var r = await e.Servicio.ServiciosAnterioresAsync(100, null);

        Assert.Equal(20, r.Valor!.Servicios.Count);
        Assert.Equal(turnos.Take(20).Select(t => t.Id), r.Valor.Servicios.Select(s => s.TurnoId));
    }

    [Fact]
    public async Task Api_la_ultima_vez_se_busca_en_todos_aunque_quede_fuera_del_tope()
    {
        var e = new EscenarioApi();
        var vacunaVieja = e.Turno(100, Vacunacion, Ferreira, Base.AddDays(-500));
        for (var i = 1; i <= 25; i++)
        {
            e.Turno(100, Consulta, Ferreira, Base.AddDays(-i));
        }

        var r = await e.Servicio.ServiciosAnterioresAsync(100, Vacunacion);

        Assert.Equal(20, r.Valor!.Servicios.Count);
        Assert.DoesNotContain(r.Valor.Servicios, s => s.TurnoId == vacunaVieja.Id);
        Assert.NotNull(r.Valor.UltimoDelMismoServicio);
        Assert.Equal(vacunaVieja.Id, r.Valor.UltimoDelMismoServicio!.TurnoId);
    }

    [Fact]
    public async Task Api_animal_sin_servicios_devuelve_lista_vacia()
    {
        var e = new EscenarioApi();

        var r = await e.Servicio.ServiciosAnterioresAsync(100, Vacunacion);

        Assert.True(r.Exito);
        Assert.Empty(r.Valor!.Servicios);
        Assert.Null(r.Valor.UltimoDelMismoServicio);
    }

    // ---------- Endpoints y permisos ----------

    private static string[] Roles(MemberInfo miembro)
        => miembro.GetCustomAttributes<AuthorizeAttribute>()
            .Where(a => !string.IsNullOrEmpty(a.Roles))
            .SelectMany(a => a.Roles!.Split(',', StringSplitOptions.TrimEntries))
            .ToArray();

    // Roles efectivos: si el método restringe, manda el método; si no, los del controlador.
    private static string[] RolesEfectivos(Type controlador, MethodInfo metodo)
    {
        var delMetodo = Roles(metodo);
        return delMetodo.Length > 0 ? delMetodo : Roles(controlador);
    }

    private static MethodInfo Metodo(Type controlador)
    {
        var metodo = controlador.GetMethod("ServiciosAnteriores", BindingFlags.Public | BindingFlags.Instance);
        Assert.NotNull(metodo);
        return metodo!;
    }

    private static string RutaCompleta(Type controlador, MethodInfo metodo)
    {
        var baseRuta = controlador.GetCustomAttribute<RouteAttribute>()?.Template ?? "";
        var get = metodo.GetCustomAttribute<HttpGetAttribute>();
        Assert.NotNull(get);
        return $"{baseRuta}/{get!.Template}";
    }

    [Fact]
    public void Endpoint_de_recepcion_es_GET_en_la_ruta_especificada()
    {
        var m = Metodo(typeof(RecepcionController));
        var ruta = RutaCompleta(typeof(RecepcionController), m).Replace(":int", "");

        Assert.Equal("api/v1/recepcion/animales/{animalId}/servicios-anteriores", ruta);
    }

    [Fact]
    public void Endpoint_de_recepcion_lo_usan_Recepcionista_y_Administrador()
    {
        var m = Metodo(typeof(RecepcionController));
        var roles = RolesEfectivos(typeof(RecepcionController), m);

        Assert.Contains("Recepcionista", roles);
        Assert.Contains("Administrador", roles);
        Assert.DoesNotContain("Cliente", roles);
        Assert.Null(m.GetCustomAttribute<AllowAnonymousAttribute>());
    }

    [Fact]
    public void Endpoint_de_veterinario_es_GET_en_la_ruta_especificada()
    {
        var m = Metodo(typeof(VeterinarioController));
        var ruta = RutaCompleta(typeof(VeterinarioController), m).Replace(":int", "");

        Assert.Equal("api/v1/veterinario/animales/{animalId}/servicios-anteriores", ruta);
    }

    [Fact]
    public void Endpoint_de_veterinario_lo_usa_solo_el_Veterinario()
    {
        var m = Metodo(typeof(VeterinarioController));
        var roles = RolesEfectivos(typeof(VeterinarioController), m);

        Assert.Equal(new[] { "Veterinario" }, roles);
        Assert.Null(m.GetCustomAttribute<AllowAnonymousAttribute>());
    }

    [Fact]
    public void El_cliente_no_tiene_endpoint_de_servicios_anteriores()
    {
        Assert.Null(typeof(TurnosController).GetMethod("ServiciosAnteriores"));
        Assert.DoesNotContain(typeof(TurnosController).GetMethods(),
            m => m.GetCustomAttributes<HttpGetAttribute>().Any(g => (g.Template ?? "").Contains("servicios-anteriores")));
    }
}
