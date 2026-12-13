using System.Net;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Veterinaria.Blazor.Models;
using Veterinaria.Blazor.Services;

namespace Veterinaria.Tests;

// Blazor conectado a la API (sección C, C-032, tramo 1): cliente HTTP con token, renovación y errores en
// español, y la sesión que ingresa con la API. Sin red: un manejador falso responde como la API.
public class BlazorApiTests
{
    private class ApiFalsa : HttpMessageHandler
    {
        public List<(HttpMethod Metodo, string Ruta, string? Token, string Cuerpo)> Pedidos { get; } = new();
        public Func<HttpRequestMessage, string, HttpResponseMessage> Responder { get; set; } = (_, _) => Json(200, new { });
        public bool SinConexion { get; set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage pedido, CancellationToken cancelacion)
        {
            if (SinConexion)
            {
                throw new HttpRequestException("No se pudo conectar.");
            }

            var cuerpo = pedido.Content == null ? "" : await pedido.Content.ReadAsStringAsync(cancelacion);
            Pedidos.Add((pedido.Method, pedido.RequestUri!.AbsolutePath, pedido.Headers.Authorization?.Parameter, cuerpo));
            return Responder(pedido, cuerpo);
        }
    }

    private static HttpResponseMessage Json(int estado, object cuerpo)
        => new((HttpStatusCode)estado) { Content = new StringContent(JsonSerializer.Serialize(cuerpo), Encoding.UTF8, "application/json") };

    private static HttpResponseMessage Problema(int estado, string codigo, string detalle)
        => new((HttpStatusCode)estado)
        {
            Content = new StringContent(JsonSerializer.Serialize(new { title = "t", status = estado, detail = detalle, code = codigo }), Encoding.UTF8, "application/problem+json")
        };

    private static (ApiCliente Api, TokensApi Tokens, ApiFalsa Falsa) Cliente()
    {
        var falsa = new ApiFalsa();
        var tokens = new TokensApi();
        var http = new HttpClient(falsa) { BaseAddress = new Uri("https://localhost:7191/") };
        return (new ApiCliente(http, tokens), tokens, falsa);
    }

    private class Dato
    {
        public int Id { get; set; }
    }

    // ---------- ApiCliente ----------

    [Fact]
    public async Task Manda_el_token_de_acceso_y_lee_el_valor()
    {
        var (api, tokens, falsa) = Cliente();
        tokens.Guardar("acceso-1", "refresco-1");
        falsa.Responder = (_, _) => Json(200, new { id = 7 });

        var r = await api.GetAsync<Dato>("api/v1/animales/7");

        Assert.True(r.Exito);
        Assert.Equal(7, r.Valor!.Id);
        Assert.Equal("acceso-1", Assert.Single(falsa.Pedidos).Token);
    }

    [Fact]
    public async Task Con_401_renueva_una_vez_y_repite_el_pedido_con_el_token_nuevo()
    {
        var (api, tokens, falsa) = Cliente();
        tokens.Guardar("viejo", "refresco-1");
        falsa.Responder = (pedido, _) => pedido.RequestUri!.AbsolutePath switch
        {
            "/api/v1/sesiones/refresco" => Json(200, new { tokenAcceso = "nuevo", tokenRefresco = "refresco-2" }),
            _ when pedido.Headers.Authorization?.Parameter == "viejo" => Problema(401, "", ""),
            _ => Json(200, new { id = 1 })
        };

        var r = await api.GetAsync<Dato>("api/v1/animales/1");

        Assert.True(r.Exito);
        Assert.Equal(("nuevo", "refresco-2"), (tokens.Acceso, tokens.Refresco));
        Assert.Equal(new[] { "/api/v1/animales/1", "/api/v1/sesiones/refresco", "/api/v1/animales/1" }, falsa.Pedidos.Select(p => p.Ruta));
        Assert.Contains("refresco-1", falsa.Pedidos[1].Cuerpo);
        Assert.Equal("nuevo", falsa.Pedidos[2].Token);
    }

    [Fact]
    public async Task Si_la_renovacion_falla_la_sesion_vence_y_se_avisa()
    {
        var (api, tokens, falsa) = Cliente();
        tokens.Guardar("viejo", "refresco-1");
        var avisos = 0;
        tokens.Vencida += () => avisos++;
        falsa.Responder = (_, _) => Problema(401, "SESION_INVALIDA", "Tu sesión venció. Volvé a ingresar.");

        var r = await api.GetAsync<Dato>("api/v1/animales");

        Assert.Equal((401, "SESION_INVALIDA", ApiCliente.SesionVencida), (r.Estado, r.Codigo, r.Mensaje));
        Assert.Equal(1, avisos);
        Assert.False(tokens.Hay);
        Assert.Equal(2, falsa.Pedidos.Count); // el pedido y un solo intento de renovar
    }

    [Fact]
    public async Task Sin_sesion_un_401_no_intenta_renovar()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Problema(401, "CREDENCIALES_INVALIDAS", "El correo o la contraseña no son correctos.");

        var r = await api.PostAsync<SesionApi>("api/v1/sesiones", new { correo = "a@b.uy", contrasena = "x" });

        Assert.Equal(("CREDENCIALES_INVALIDAS", "El correo o la contraseña no son correctos."), (r.Codigo, r.Mensaje));
        Assert.Single(falsa.Pedidos);
    }

    [Fact]
    public async Task Los_errores_muestran_el_detail_y_los_de_validacion_sus_mensajes()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Problema(409, "MICROCHIP_REPETIDO", "Ese microchip ya está registrado.");
        var conflicto = await api.PostAsync<Dato>("api/v1/animales", new { });

        falsa.Responder = (_, _) => Json(400, new { title = "Datos", status = 400, errors = new { Nombre = new[] { "Ingresá el nombre." }, Sexo = new[] { "Elegí el sexo." } } });
        var validacion = await api.PostAsync<Dato>("api/v1/animales", new { });

        Assert.Equal((409, "MICROCHIP_REPETIDO", "Ese microchip ya está registrado."), (conflicto.Estado, conflicto.Codigo, conflicto.Mensaje));
        Assert.Equal(("DATOS_INVALIDOS", "Ingresá el nombre. Elegí el sexo."), (validacion.Codigo, validacion.Mensaje));
    }

    [Fact]
    public async Task Sin_conexion_devuelve_un_mensaje_claro()
    {
        var (api, _, falsa) = Cliente();
        falsa.SinConexion = true;

        var r = await api.GetAsync<Dato>("api/v1/servicios");

        Assert.Equal((false, 0, "SIN_CONEXION", ApiCliente.SinConexion), (r.Exito, r.Estado, r.Codigo, r.Mensaje));
    }

    // ---------- Tramo 2: catálogo, equipo y clínica ----------

    [Fact]
    public async Task Catalogo_lee_los_servicios_de_la_API_con_su_precio_de_referencia()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(200, new
        {
            items = new[] { new { id = 1, nombre = "Consulta general", descripcion = "d", reservableEnLinea = true, duracionMinutos = 30, precioReferencia = new { importe = 1200m, moneda = "UYU" } } },
            page = 1, pageSize = 50, totalItems = 1
        });
        var servicio = new PrestacionApiService(api);

        var lista = await servicio.ObtenerPublicasAsync();

        var p = Assert.Single(lista);
        Assert.Equal((1, "Consulta general", 1200m, true, 30), (p.Id, p.Nombre, p.PrecioDesde, p.ReservableEnLinea, p.DuracionMinutos));
        Assert.Equal("", servicio.UltimoError);
        Assert.Equal("/api/v1/servicios", falsa.Pedidos[0].Ruta);
        Assert.Null(falsa.Pedidos[0].Token); // es público: sin sesión no manda token
    }

    [Fact]
    public async Task Un_servicio_que_no_existe_no_es_un_error_de_conexion()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Problema(404, "SERVICIO_NO_ENCONTRADO", "El servicio no existe o no está disponible.");
        var servicio = new PrestacionApiService(api);

        Assert.Null(await servicio.ObtenerPorIdAsync(99));
        Assert.Equal("", servicio.UltimoError);

        falsa.SinConexion = true;
        Assert.Empty(await servicio.ObtenerPublicasAsync());
        Assert.Equal(ApiCliente.SinConexion, servicio.UltimoError);
    }

    [Fact]
    public async Task El_horario_de_la_API_se_describe_igual_que_en_memoria()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(200, new
        {
            id = 2, nombre = "Dr. Martín Silveira", especialidad = "Grandes animales", descripcion = "d",
            especies = new[] { "Caballo", "Oveja" },
            servicios = new[] { new { id = 4, nombre = "Revisión de ovinos y bovinos" } },
            horario = new object[]
            {
                new { dia = "Lunes", jornadas = new[] { new { desde = "09:00", hasta = "14:00" } }, descansos = new[] { new { desde = "11:30", hasta = "12:00" } } },
                new { dia = "Sábado", jornadas = new[] { new { desde = "09:00", hasta = "12:00" } }, descansos = Array.Empty<object>() }
            }
        });
        var servicio = new ProfesionalApiService(api);

        var p = (await servicio.ObtenerPorIdAsync(2))!;

        Assert.Equal(new[] { 4 }, p.PrestacionIds);
        Assert.Equal(new[] { "Caballo", "Oveja" }, p.Especies);
        Assert.Equal(new[] { "Lunes: 09:00 a 14:00 (descanso 11:30 a 12:00)", "Sábado: 09:00 a 12:00" }, servicio.DescribirJornada(p));
    }

    [Fact]
    public async Task La_clinica_se_lee_una_vez_por_pestana_y_sin_API_queda_la_institucional()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(200, new { nombre = "VITALIA", telefono = "+598 4544 0000", ciudad = "Nueva Palmira" });
        var clinica = new ClinicaApiService(api);

        Assert.Equal("Nueva Palmira", (await clinica.ObtenerAsync()).Ciudad);
        await clinica.ObtenerAsync();
        Assert.Single(falsa.Pedidos);

        var (api2, _, falsa2) = Cliente();
        falsa2.SinConexion = true;
        Assert.Equal(new ClinicaService().Obtener().Nombre, (await new ClinicaApiService(api2).ObtenerAsync()).Nombre);
    }

    // ---------- Tramo 3: registro, verificación y recuperación ----------

    private static RegistroCliente Registro() => new()
    {
        Nombre = "Ana", Apellido = "Pérez", Correo = " Ana@Correo.UY ", Telefono = "099 123 456", TipoDocumento = "CI",
        NumeroDocumento = "1.234.567-2", Calle = "Rambla", NumeroPuerta = "100", Localidad = "Nueva Palmira",
        Departamento = "Colonia", Contrasena = "Secreta123", RepetirContrasena = "Secreta123", AceptaTerminos = true, AceptaPrivacidad = true
    };

    [Fact]
    public async Task El_registro_va_a_la_API_y_deja_el_correo_y_el_codigo_de_desarrollo()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(201, new { mensaje = "Cuenta creada.", codigoDesarrollo = "123456" });
        var cuentas = new CuentaApiService(new DocumentoLegalService(), api);

        var r = await cuentas.RegistrarAsync(Registro());

        Assert.True(r.Exito);
        Assert.Equal(("ana@correo.uy", "123456"), (cuentas.CorreoPendiente, cuentas.CodigoDesarrollo));
        var pedido = Assert.Single(falsa.Pedidos);
        Assert.Equal("/api/v1/cuentas", pedido.Ruta);
        Assert.Contains("\"aceptaTerminos\":true", pedido.Cuerpo);
        Assert.DoesNotContain("repetirContrasena", pedido.Cuerpo, StringComparison.OrdinalIgnoreCase);
        Assert.Empty(cuentas.Todas().Where(c => c.Correo == "ana@correo.uy")); // no queda en memoria
    }

    [Fact]
    public async Task Si_la_API_rechaza_el_registro_se_muestra_su_mensaje()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Problema(409, "CUENTA_NO_DISPONIBLE", "No pudimos crear la cuenta con ese documento. Si ya tenés una, consultá en Recepción.");
        var cuentas = new CuentaApiService(new DocumentoLegalService(), api);

        var r = await cuentas.RegistrarAsync(Registro());

        Assert.Equal((false, "CUENTA_NO_DISPONIBLE"), (r.Exito, r.Codigo));
        Assert.Contains("documento", r.Mensaje);
        Assert.Equal("", cuentas.CorreoPendiente);
    }

    [Fact]
    public async Task Verificar_reenviar_y_recuperar_usan_sus_rutas()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (pedido, _) => pedido.RequestUri!.AbsolutePath switch
        {
            "/api/v1/cuentas/verificacion" => Json(200, new { mensaje = "¡Listo! Tu correo quedó verificado." }),
            "/api/v1/cuentas/recuperacion/confirmar" => Problema(400, "CODIGO_INVALIDO", "El código no es válido o venció. Pedí uno nuevo."),
            _ => Json(200, new { mensaje = "Te enviamos un código.", codigoDesarrollo = "654321" })
        };
        var cuentas = new CuentaApiService(new DocumentoLegalService(), api);

        Assert.True((await cuentas.ReenviarCodigoAsync("ana@correo.uy")).Exito);
        Assert.Equal("654321", cuentas.CodigoDesarrollo);
        Assert.True((await cuentas.VerificarAsync("ana@correo.uy", " 654321 ")).Exito);
        Assert.Contains("\"codigo\":\"654321\"", falsa.Pedidos[1].Cuerpo);

        Assert.True((await cuentas.SolicitarRecuperacionAsync(" ANA@correo.uy")).Exito);
        Assert.Equal("ana@correo.uy", cuentas.CorreoRecuperacion);
        var fallo = await cuentas.RestablecerAsync("ana@correo.uy", "000000", "NuevaClave456");
        Assert.Equal("CODIGO_INVALIDO", fallo.Codigo);

        Assert.Equal(new[] { "/api/v1/cuentas/verificacion/reenvio", "/api/v1/cuentas/verificacion", "/api/v1/cuentas/recuperacion", "/api/v1/cuentas/recuperacion/confirmar" },
            falsa.Pedidos.Select(p => p.Ruta));
    }

    // ---------- Tramo 4: «Mis animales» y la foto ----------

    private static readonly byte[] Png = { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2 };

    private static (AnimalApiService Animales, ApiFalsa Falsa) Animales()
    {
        var (api, tokens, falsa) = Cliente();
        tokens.Guardar("acceso", "refresco");
        falsa.Responder = (pedido, _) => (pedido.Method.Method, pedido.RequestUri!.AbsolutePath) switch
        {
            ("GET", "/api/v1/especies") => Json(200, new[] { new { id = 1, nombre = "Perro" }, new { id = 11, nombre = "Caballo" } }),
            ("GET", "/api/v1/animales") => Json(200, new { items = new[] { new { id = 5, nombre = "Luna", especie = "Perro", especieId = 1, tieneFoto = true }, new { id = 6, nombre = "Tom", especie = "Perro", especieId = 1, tieneFoto = false } }, page = 1, pageSize = 50, totalItems = 2 }),
            ("GET", "/api/v1/animales/5/foto") => new HttpResponseMessage(HttpStatusCode.OK) { Content = new ByteArrayContent(Png) { Headers = { ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue("image/png") } } },
            ("GET", "/api/v1/animales/5") => Json(200, new { id = 5, nombre = "Luna", especie = "Perro", especieId = 1, tieneFoto = true }),
            ("GET", _) => Problema(404, "ANIMAL_NO_ENCONTRADO", "No encontramos ese animal entre los tuyos."),
            ("POST", "/api/v1/animales") => Json(201, new { id = 9, nombre = "Lucero", especie = "Caballo", especieId = 11 }),
            ("PUT", "/api/v1/animales/5") => Json(200, new { id = 5, nombre = "Luna" }),
            _ => Json(200, new { mensaje = "ok" })
        };
        return (new AnimalApiService(api), falsa);
    }

    [Fact]
    public async Task Mis_animales_trae_la_foto_solo_de_los_que_tienen()
    {
        var (animales, falsa) = Animales();

        var lista = await animales.ObtenerDeAsync(6);

        Assert.Equal(new[] { "Luna", "Tom" }, lista.Select(a => a.Nombre));
        Assert.Equal("data:image/png;base64," + Convert.ToBase64String(Png), lista[0].Foto);
        Assert.Equal("", lista[1].Foto);
        Assert.DoesNotContain(falsa.Pedidos, p => p.Ruta == "/api/v1/animales/6/foto");
    }

    [Fact]
    public async Task Alta_manda_el_id_de_la_especie_y_sube_la_foto_en_multipart()
    {
        var (animales, falsa) = Animales();
        var foto = "data:image/png;base64," + Convert.ToBase64String(Png);

        var r = await animales.CrearAsync(new AnimalFormulario { Nombre = "Lucero", Especie = "Caballo", Sexo = "Macho", Foto = foto }, 6);

        Assert.True(r.Exito, r.Mensaje);
        Assert.Equal("Lucero quedó registrado.", r.Mensaje);
        Assert.Contains("\"especieId\":11", falsa.Pedidos.Single(p => p.Metodo == HttpMethod.Post).Cuerpo);
        var subida = falsa.Pedidos.Single(p => p.Ruta == "/api/v1/animales/9/foto");
        Assert.Equal(HttpMethod.Put, subida.Metodo);
        Assert.Contains("name=archivo", subida.Cuerpo);
        Assert.Contains("Caballo", animales.Especies);
    }

    [Fact]
    public async Task Editar_sin_foto_quita_la_que_tenia_y_sin_cambios_no_la_toca()
    {
        var (animales, falsa) = Animales();
        var luna = (await animales.ObtenerPorIdAsync(5, 6))!;

        var sinCambios = animales.ParaEditar(luna);
        await animales.EditarAsync(5, sinCambios, 6);
        Assert.DoesNotContain(falsa.Pedidos, p => p.Ruta == "/api/v1/animales/5/foto" && p.Metodo != HttpMethod.Get);

        var sinFoto = animales.ParaEditar(luna);
        sinFoto.Foto = "";
        var r = await animales.EditarAsync(5, sinFoto, 6);

        Assert.True(r.Exito);
        Assert.Contains(falsa.Pedidos, p => p.Ruta == "/api/v1/animales/5/foto" && p.Metodo == HttpMethod.Delete);
    }

    [Fact]
    public async Task RN18_un_animal_ajeno_da_null_sin_error_de_conexion_y_no_hay_ejemplos()
    {
        var (animales, _) = Animales();

        Assert.Null(await animales.ObtenerPorIdAsync(99, 6));
        Assert.Equal("", animales.UltimoError);
        Assert.False(animales.PermiteEjemplos);
    }

    [Fact]
    public void La_data_url_se_lee_con_su_tipo()
    {
        var (bytes, tipo) = AnimalApiService.LeerDataUrl("data:image/webp;base64," + Convert.ToBase64String(Png));

        Assert.Equal("image/webp", tipo);
        Assert.Equal(Png, bytes);
        Assert.Empty(AnimalApiService.LeerDataUrl("no-es-data-url").Bytes);
    }

    // ---------- Tramo 5: reserva y «Mis turnos» ----------

    private static (AgendaApiService Agenda, ApiFalsa Falsa) Agenda()
    {
        var (api, tokens, falsa) = Cliente();
        tokens.Guardar("acceso", "refresco");
        var agenda = new AgendaApiService(new ProfesionalService(), new PrestacionService(), new AnimalService(), api);
        return (agenda, falsa);
    }

    private static object TurnoJson(int id, string estado = "Confirmado", bool puedeGestionar = true) => new
    {
        id, estado, inicio = new DateTime(2026, 12, 10, 9, 0, 0), fin = new DateTime(2026, 12, 10, 9, 30, 0),
        clienteId = 6, cliente = "Ana Pérez", animalId = 5, animal = "Luna", especie = "Perro",
        prestacionId = 1, prestacion = "Consulta clínica general", profesionalId = 1, profesional = "Dra. Lucía Ferreira",
        puedeGestionar
    };

    [Fact]
    public async Task La_disponibilidad_viene_de_la_API_con_el_proximo_dia_y_el_aviso()
    {
        var (agenda, falsa) = Agenda();
        falsa.Responder = (_, _) => Json(200, new { fecha = "2026-12-10", horarios = Array.Empty<DateTime>(), proximoDiaConHorarios = "2026-12-11", avisoAusencias = "Tenés 2 ausencias sin aviso." });

        var d = await agenda.DisponibilidadAsync(6, 1, 1, 5, new DateOnly(2026, 12, 10));

        Assert.Empty(d.Horarios);
        Assert.Equal(new DateOnly(2026, 12, 11), d.ProximoDiaConHorarios);
        Assert.Equal("Tenés 2 ausencias sin aviso.", d.AvisoAusencias);
        Assert.Equal("/api/v1/turnos/disponibilidad", falsa.Pedidos[0].Ruta);
        Assert.True(agenda.UsaApi);
    }

    [Fact]
    public async Task Reservar_devuelve_el_turno_con_los_nombres_y_un_choque_trae_el_mensaje_de_la_API()
    {
        var (agenda, falsa) = Agenda();
        falsa.Responder = (_, _) => Json(201, TurnoJson(40));

        var ok = await agenda.ReservarAsync(6, 5, 1, 1, new DateTime(2026, 12, 10, 9, 0, 0));

        Assert.True(ok.Exito);
        Assert.Equal((40, "Luna", "Consulta clínica general", "Dra. Lucía Ferreira"), (ok.Turno!.Id, ok.Turno.NombreAnimal, ok.Turno.NombrePrestacion, ok.Turno.NombreProfesional));
        Assert.Contains("\"animalId\":5", falsa.Pedidos[0].Cuerpo);

        falsa.Responder = (_, _) => Problema(409, "HORARIO_OCUPADO", "Ese horario ya no está disponible. Te mostramos los horarios actualizados.");
        var choque = await agenda.ReservarAsync(6, 5, 1, 1, new DateTime(2026, 12, 10, 9, 0, 0));

        Assert.Equal((false, "HORARIO_OCUPADO"), (choque.Exito, choque.Codigo));
        Assert.Null(choque.Turno);
    }

    [Fact]
    public async Task Mis_turnos_usa_la_vista_y_respeta_puede_gestionar_de_la_API()
    {
        var (agenda, falsa) = Agenda();
        falsa.Responder = (pedido, _) => pedido.RequestUri!.Query.Contains("vista=historial")
            ? Json(200, new { items = new[] { TurnoJson(30, "Finalizado", false) }, page = 1, pageSize = 50, totalItems = 1 })
            : Json(200, new { items = new[] { TurnoJson(40) }, page = 1, pageSize = 50, totalItems = 1 });

        var proximos = await agenda.ProximosDeAsync(6);
        var historial = await agenda.HistorialDeAsync(6);

        Assert.Equal(40, Assert.Single(proximos).Id);
        Assert.True(agenda.PuedeGestionar(proximos[0]));
        Assert.False(agenda.PuedeGestionar(Assert.Single(historial)));
    }

    [Fact]
    public async Task Cancelar_y_reprogramar_usan_sus_rutas()
    {
        var (agenda, falsa) = Agenda();
        falsa.Responder = (_, _) => Json(200, TurnoJson(40));

        Assert.True((await agenda.CancelarAsync(40, 6, " no puedo ir ")).Exito);
        Assert.True((await agenda.ReprogramarAsync(40, 6, new DateTime(2026, 12, 11, 10, 0, 0))).Exito);

        Assert.Equal((HttpMethod.Post, "/api/v1/turnos/40/cancelacion"), (falsa.Pedidos[0].Metodo, falsa.Pedidos[0].Ruta));
        Assert.Contains("\"motivo\":\"no puedo ir\"", falsa.Pedidos[0].Cuerpo);
        Assert.Equal((HttpMethod.Put, "/api/v1/turnos/40/horario"), (falsa.Pedidos[1].Metodo, falsa.Pedidos[1].Ruta));
    }

    // ---------- Tramo 5: Recepción ----------

    [Fact]
    public async Task La_agenda_de_Recepcion_filtra_por_dia_profesional_y_estado()
    {
        var (agenda, falsa) = Agenda();
        falsa.Responder = (_, _) => Json(200, new[] { TurnoJson(40) });

        var turnos = await agenda.TurnosDelDiaAsync(new DateOnly(2026, 12, 10), 1, "En espera");

        Assert.Equal("Ana Pérez", Assert.Single(turnos).NombreCliente);
        Assert.Equal("/api/v1/recepcion/turnos", falsa.Pedidos[0].Ruta);
    }

    [Fact]
    public async Task Llegada_ausencia_y_cancelacion_de_Recepcion_usan_sus_rutas()
    {
        var (agenda, falsa) = Agenda();
        falsa.Responder = (_, _) => Json(200, TurnoJson(40, "En espera"));

        Assert.True((await agenda.RegistrarLlegadaAsync(40)).Exito);
        Assert.True((await agenda.RegistrarAusenciaAsync(41)).Exito);
        Assert.True((await agenda.CancelarPorRecepcionAsync(42, "Llamó para avisar")).Exito);

        Assert.Equal(new[] { "/api/v1/recepcion/turnos/40/llegada", "/api/v1/recepcion/turnos/41/ausencia", "/api/v1/recepcion/turnos/42/cancelacion" },
            falsa.Pedidos.Select(p => p.Ruta));
    }

    [Fact]
    public async Task Turno_por_mostrador_con_clientes_de_la_API_y_sobreturno()
    {
        var (agenda, falsa) = Agenda();
        falsa.Responder = (pedido, _) => pedido.RequestUri!.AbsolutePath switch
        {
            "/api/v1/recepcion/clientes" => Json(200, new { items = new[] { new { id = 6, nombre = "Ana Pérez", telefono = "+59899123456", ausenciasRecientes = 2, animales = new[] { new { id = 5, nombre = "Luna", especie = "Perro" } } } }, page = 1, pageSize = 50, totalItems = 1 }),
            _ => Json(201, TurnoJson(50))
        };

        var clientes = await agenda.ClientesMostradorAsync(Array.Empty<Cuenta>());
        var r = await agenda.ReservarPorMostradorAsync(6, 5, 1, 1, new DateTime(2026, 12, 10, 18, 0, 0), true, "Urgencia leve", null);

        var ana = Assert.Single(clientes);
        Assert.Equal((2, "Luna"), (ana.AusenciasRecientes, Assert.Single(ana.Animales).Nombre));
        Assert.Equal("Sobreturno registrado.", r.Mensaje);
        Assert.Contains("\"sobreturno\":true", falsa.Pedidos[1].Cuerpo);
        Assert.Contains("\"clienteId\":6", falsa.Pedidos[1].Cuerpo);
    }

    [Fact]
    public async Task Servicios_anteriores_usan_la_ruta_del_rol_y_no_cuentan_el_turno_actual()
    {
        var (agenda, falsa) = Agenda();
        falsa.Responder = (_, _) => Json(200, new
        {
            animalId = 5, animal = "Luna",
            servicios = new[]
            {
                new { turnoId = 40, fecha = new DateTime(2026, 12, 10), prestacionId = 2, prestacion = "Vacunación", profesional = "Dra. Lucía Ferreira" },
                new { turnoId = 12, fecha = new DateTime(2026, 1, 15), prestacionId = 2, prestacion = "Vacunación", profesional = "Dr. Martín Silveira" }
            },
            ultimoDelMismoServicio = new { turnoId = 12, fecha = new DateTime(2026, 1, 15), prestacionId = 2, prestacion = "Vacunación", profesional = "Dr. Martín Silveira" }
        });

        var recepcion = await agenda.ServiciosAnterioresAsync(5, 2, 40, comoVeterinario: false);
        await agenda.ServiciosAnterioresAsync(5, 2, 40, comoVeterinario: true);

        Assert.Equal(12, Assert.Single(recepcion.Servicios).Id);
        Assert.Equal("Dr. Martín Silveira", recepcion.Ultimo!.NombreProfesional);
        Assert.Equal("/api/v1/recepcion/animales/5/servicios-anteriores", falsa.Pedidos[0].Ruta);
        Assert.Equal("/api/v1/veterinario/animales/5/servicios-anteriores", falsa.Pedidos[1].Ruta);
    }

    // ---------- Tramo 6: consulta, historia y adjuntos ----------

    private static (AtencionApiService Atencion, ApiFalsa Falsa) Atencion()
    {
        var (api, tokens, falsa) = Cliente();
        tokens.Guardar("acceso", "refresco");
        var configuracion = new Microsoft.Extensions.Configuration.ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Api:Url"] = "https://localhost:7191/" })
            .Build();
        return (new AtencionApiService(api, configuracion), falsa);
    }

    private static object ConsultaJson(int version = 3, string estado = "Borrador") => new
    {
        id = 7, turnoId = 40, animalId = 5, animal = "Luna", especie = "Perro", prestacion = "Consulta clínica general",
        profesional = "Dra. Lucía Ferreira", estado, version, fechaInicio = new DateTime(2026, 12, 10, 9, 5, 0),
        motivo = "Control", diagnostico = "Sano", tipoDiagnostico = "Definitivo", alergiasRegistradas = new[] { "penicilina" },
        vacunas = new[] { new { id = 1, producto = "Antirrábica", laboratorio = "Lab", lote = "L-1", fechaAplicacion = "2026-12-10", fechaRefuerzo = "2027-12-10" } },
        enmiendas = new[] { new { id = 2, fecha = new DateTime(2026, 12, 11), autor = "Dra. Lucía Ferreira", motivo = "Dato", texto = "Peso corregido" } }
    };

    [Fact]
    public async Task Iniciar_o_retomar_y_guardar_mandan_la_version()
    {
        var (atencion, falsa) = Atencion();
        falsa.Responder = (_, _) => Json(200, ConsultaJson());

        var consulta = (await atencion.IniciarORetomarAsync(40)).Valor!;
        var guardada = await atencion.GuardarAsync(consulta.Id, consulta.Version, AtencionApiService.AFormulario(consulta));

        Assert.True(guardada.Exito);
        Assert.Equal((HttpMethod.Post, "/api/v1/veterinario/turnos/40/consulta"), (falsa.Pedidos[0].Metodo, falsa.Pedidos[0].Ruta));
        Assert.Equal((HttpMethod.Put, "/api/v1/veterinario/consultas/7"), (falsa.Pedidos[1].Metodo, falsa.Pedidos[1].Ruta));
        Assert.Contains("\"version\":3", falsa.Pedidos[1].Cuerpo);
        Assert.Contains("\"tipoDiagnostico\":\"Definitivo\"", falsa.Pedidos[1].Cuerpo);
    }

    [Fact]
    public async Task Firmar_con_alergia_sin_confirmar_devuelve_el_codigo_de_la_API()
    {
        var (atencion, falsa) = Atencion();
        falsa.Responder = (_, cuerpo) => cuerpo.Contains("\"confirmaAlergia\":true")
            ? Json(200, new { consulta = ConsultaJson(4, "Firmada"), cargoId = 9, monto = 1200m, mensaje = "Consulta firmada." })
            : Problema(409, AtencionApiService.ConfirmarAlergia, "El tratamiento incluye penicilina, registrado como alergia.");
        var formulario = new ConsultaFormulario { Motivo = "Control", Diagnostico = "Otitis", Tratamiento = "Penicilina" };

        var primero = await atencion.FirmarAsync(7, 3, formulario, "Vitalia2026!");
        formulario.ConfirmaAlergia = true;
        var segundo = await atencion.FirmarAsync(7, 3, formulario, "Vitalia2026!");

        Assert.Equal(AtencionApiService.ConfirmarAlergia, primero.Codigo);
        Assert.Equal(("Firmada", "Consulta firmada."), (segundo.Valor!.Consulta.Estado, segundo.Valor.Mensaje));
        Assert.Contains("\"contrasena\":\"Vitalia2026!\"", falsa.Pedidos[0].Cuerpo);
    }

    [Fact]
    public async Task La_consulta_de_la_API_se_muestra_con_sus_enmiendas_y_vacunas()
    {
        var (atencion, falsa) = Atencion();
        falsa.Responder = (_, _) => Json(200, new { animalId = 5, animal = "Luna", especie = "Perro", alergias = new[] { "penicilina" }, consultas = new[] { ConsultaJson(4, "Firmada") }, vacunas = Array.Empty<object>() });

        var historia = (await atencion.HistoriaVeterinarioAsync(5, "control de rutina")).Valor!;
        var consulta = AtencionApiService.AConsulta(historia.Consultas[0]);

        Assert.Equal(("Dra. Lucía Ferreira", "Definitivo"), (consulta.AutorNombre, consulta.TipoDiagnostico));
        Assert.Equal("Peso corregido", Assert.Single(consulta.Enmiendas).Texto);
        Assert.Equal("Antirrábica · Lab · lote L-1 · refuerzo 10/12/2027", AtencionApiService.DescribirVacuna(historia.Consultas[0].Vacunas[0]));
        Assert.Equal("/api/v1/veterinario/animales/5/historia", falsa.Pedidos[0].Ruta);
    }

    [Fact]
    public async Task Sin_turno_activo_la_historia_pide_motivo()
    {
        var (atencion, falsa) = Atencion();
        falsa.Responder = (_, _) => Problema(400, "MOTIVO_REQUERIDO", "Este animal no tiene un turno activo: indicá el motivo del acceso.");

        var r = await atencion.HistoriaVeterinarioAsync(5, "");

        Assert.Equal("MOTIVO_REQUERIDO", r.Codigo);
    }

    [Fact]
    public async Task Adjuntos_del_veterinario_y_enlace_del_cliente()
    {
        var (atencion, falsa) = Atencion();
        falsa.Responder = (pedido, _) => pedido.RequestUri!.AbsolutePath.EndsWith("/enlace")
            ? Json(200, new { url = "/api/v1/archivos/descarga?t=abc", vence = new DateTime(2026, 12, 10, 9, 10, 0) })
            : Json(201, new { id = 3, consultaId = 7, nombreArchivo = "lab.pdf", tipoContenido = "application/pdf", tamano = 9 });

        var subido = await atencion.SubirAdjuntoAsync(7, "%PDF-1.7\n"u8.ToArray(), "lab.pdf", "application/pdf");
        var enlace = await atencion.EnlaceAdjuntoAsync(5, 3);

        Assert.Equal("lab.pdf", subido.Valor!.NombreArchivo);
        Assert.Contains("name=archivo", falsa.Pedidos[0].Cuerpo);
        Assert.Equal("/api/v1/veterinario/consultas/7/adjuntos", falsa.Pedidos[0].Ruta);
        Assert.Equal("https://localhost:7191/api/v1/archivos/descarga?t=abc", enlace.Valor);
        Assert.Equal("/api/v1/animales/5/adjuntos/3/enlace", falsa.Pedidos[1].Ruta);
    }

    [Fact]
    public async Task El_consentimiento_se_lee_y_se_firma_con_el_nombre()
    {
        var (atencion, falsa) = Atencion();
        falsa.Responder = (pedido, _) => pedido.Method == HttpMethod.Post
            ? Json(200, new { turnoId = 40, estado = "Firmado", mensaje = "Consentimiento firmado." })
            : Json(200, new[] { new { turnoId = 40, estado = "Pendiente", titulo = "Castración", texto = "t" } });

        var pendientes = (await atencion.ConsentimientosPendientesAsync()).Valor!;
        var firmado = await atencion.ResponderConsentimientoAsync(40, true, " Ana Pérez ");

        Assert.Equal((40, "Pendiente"), (Assert.Single(pendientes).TurnoId, pendientes[0].Estado));
        Assert.Equal("Consentimiento firmado.", firmado.Valor!.Mensaje);
        Assert.Equal("/api/v1/turnos/40/consentimiento", falsa.Pedidos[1].Ruta);
        Assert.Contains("\"acepta\":true", falsa.Pedidos[1].Cuerpo);
        Assert.Contains("\"nombreCompleto\":\"Ana P", falsa.Pedidos[1].Cuerpo);
    }

    // ---------- SesionApiService ----------

    private static (SesionApiService Sesion, TokensApi Tokens, ApiFalsa Falsa) Sesion(params string[] roles)
    {
        var (api, tokens, falsa) = Cliente();
        falsa.Responder = (pedido, _) => pedido.RequestUri!.AbsolutePath switch
        {
            "/api/v1/sesiones" when pedido.Method == HttpMethod.Post => Json(200, new { tokenAcceso = "acceso", tokenRefresco = "refresco", cuentaId = 6, nombre = "Ana Pérez", roles }),
            "/api/v1/cuentas/yo" => Json(200, new { id = 6, nombre = "Ana", apellido = "Pérez", correo = "ana@correo.uy", verificada = true, roles }),
            _ => new HttpResponseMessage(HttpStatusCode.NoContent)
        };
        var legales = new DocumentoLegalService();
        var sesion = new SesionApiService(new CuentaService(legales), new PersonalService(), api, tokens);
        return (sesion, tokens, falsa);
    }

    [Fact]
    public async Task El_cliente_ingresa_con_la_API_y_la_cuenta_sale_de_cuentas_yo()
    {
        var (sesion, tokens, _) = Sesion("Cliente");

        var r = await sesion.IngresarAsync(new InicioSesion { Correo = " ana@correo.uy ", Contrasena = "Secreta123" });

        Assert.True(r.Exito);
        Assert.True(sesion.Iniciada);
        Assert.False(sesion.EsPersonal);
        Assert.Equal((6, "Ana", "Pérez", "ana@correo.uy"), (sesion.CuentaActual!.Id, sesion.CuentaActual.Nombre, sesion.CuentaActual.Apellido, sesion.CuentaActual.Correo));
        Assert.Equal(("acceso", "refresco"), (tokens.Acceso, tokens.Refresco));
    }

    [Fact]
    public async Task Recepcionista_de_la_API_es_Recepcion_en_Blazor()
    {
        var (sesion, _, _) = Sesion("Recepcionista");

        await sesion.IngresarAsync(new InicioSesion { Correo = "recepcion@vitalia.uy", Contrasena = "Vitalia2026!" });

        Assert.True(sesion.EsPersonal);
        Assert.Equal(PersonalService.Recepcion, sesion.PersonalActual!.Rol);
        Assert.True(sesion.TieneRol(PersonalService.Recepcion));
        Assert.False(sesion.TieneRol(PersonalService.Veterinario));
    }

    [Fact]
    public async Task Con_varios_roles_TieneRol_los_reconoce_todos()
    {
        var (sesion, _, _) = Sesion("Recepcionista", "Administrador");

        await sesion.IngresarAsync(new InicioSesion { Correo = "x@vitalia.uy", Contrasena = "x" });

        Assert.Equal(PersonalService.Administrador, sesion.PersonalActual!.Rol);
        Assert.True(sesion.TieneRol(PersonalService.Recepcion));
        Assert.True(sesion.TieneRol(PersonalService.Administrador));
    }

    [Fact]
    public async Task Con_dos_pasos_activos_pide_el_codigo_sin_iniciar_sesion()
    {
        var (sesion, tokens, falsa) = Sesion("Administrador");
        falsa.Responder = (_, cuerpo) => cuerpo.Contains("\"codigoSegundoFactor\":null")
            ? Json(200, new { requiereSegundoFactor = true })
            : Json(200, new { tokenAcceso = "a", tokenRefresco = "r", cuentaId = 5, nombre = "Gonzalo Rivas", roles = new[] { "Administrador" } });

        var primero = await sesion.IngresarAsync(new InicioSesion { Correo = "admin@vitalia.uy", Contrasena = "Vitalia2026!" });
        Assert.Equal(SesionApiService.CodigoSegundoFactorRequerido, primero.Codigo);
        Assert.False(sesion.HaySesion);
        Assert.False(tokens.Hay);

        var segundo = await sesion.IngresarAsync(new InicioSesion { Correo = "admin@vitalia.uy", Contrasena = "Vitalia2026!", CodigoSegundoFactor = "123456" });
        Assert.True(segundo.Exito);
        Assert.Contains("\"codigoSegundoFactor\":\"123456\"", falsa.Pedidos[^2].Cuerpo);
    }

    [Fact]
    public async Task Cuenta_sin_verificar_devuelve_el_codigo_de_la_API()
    {
        var (sesion, _, falsa) = Sesion("Cliente");
        falsa.Responder = (_, _) => Problema(403, "CUENTA_NO_VERIFICADA", "Todavía no verificaste tu correo.");

        var r = await sesion.IngresarAsync(new InicioSesion { Correo = "ana@correo.uy", Contrasena = "x" });

        Assert.Equal(("CUENTA_NO_VERIFICADA", "Todavía no verificaste tu correo."), (r.Codigo, r.Mensaje));
        Assert.False(sesion.HaySesion);
    }

    [Fact]
    public async Task Salir_borra_la_sesion_y_revoca_el_refresco_en_la_API()
    {
        var (sesion, tokens, falsa) = Sesion("Cliente");
        await sesion.IngresarAsync(new InicioSesion { Correo = "ana@correo.uy", Contrasena = "Secreta123" });
        var cambios = 0;
        sesion.Cambio += () => cambios++;

        sesion.Salir();
        await Task.Delay(50); // el DELETE sale sin esperar

        Assert.False(sesion.HaySesion);
        Assert.False(tokens.Hay);
        Assert.Equal(1, cambios);
        var cierre = falsa.Pedidos.Last();
        Assert.Equal((HttpMethod.Delete, "/api/v1/sesiones"), (cierre.Metodo, cierre.Ruta));
        Assert.Contains("refresco", cierre.Cuerpo);
    }

    [Fact]
    public async Task Si_la_API_dice_que_la_sesion_vencio_la_pestana_queda_sin_sesion()
    {
        var (sesion, tokens, _) = Sesion("Cliente");
        await sesion.IngresarAsync(new InicioSesion { Correo = "ana@correo.uy", Contrasena = "Secreta123" });

        tokens.AvisarVencida();

        Assert.False(sesion.HaySesion);
        Assert.Null(sesion.CuentaActual);
    }

    // ---------- Tramo 7: cobro ----------

    [Fact]
    public async Task Cargos_trae_todas_las_paginas_de_la_API()
    {
        var (api, _, falsa) = Cliente();
        var consultas = new List<string>();
        falsa.Responder = (pedido, _) =>
        {
            consultas.Add(pedido.RequestUri!.Query);
            var pagina = pedido.RequestUri.Query.Contains("page=2") ? 2 : 1;
            var cantidad = pagina == 1 ? 50 : 1;
            var items = Enumerable.Range(1, cantidad).Select(i => new { id = (pagina - 1) * 50 + i, cliente = "Ana", saldo = 100m, estado = "Pendiente" }).ToArray();
            return Json(200, new { items, page = pagina, pageSize = 50, totalItems = 51 });
        };

        var r = await new CobroApiService(api).CargosAsync(soloPendientes: true);

        Assert.True(r.Exito);
        Assert.Equal(51, r.Valor!.Count);
        Assert.Equal(2, consultas.Count);
        Assert.Contains("pendientes=true", consultas[0]);
        Assert.Contains("page=2", consultas[1]);
        Assert.All(falsa.Pedidos, p => Assert.Equal("/api/v1/recepcion/cobros/cargos", p.Ruta));
    }

    [Fact]
    public async Task Cobrar_manda_el_cobro_y_devuelve_el_comprobante()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(201, new { pago = new { id = 3, numero = "C-000003" }, cargo = new { id = 7, saldo = 0m, estado = "Pagado" }, mensaje = "Cobro registrado." });

        var r = await new CobroApiService(api).CobrarAsync(new CobroFormulario { CargoId = 7, Monto = 1200, Medio = CobroService.Transferencia, Referencia = "  OP-55 " });

        Assert.True(r.Exito);
        Assert.Equal("C-000003", r.Valor!.Pago.Numero);
        Assert.Equal("Pagado", r.Valor.Cargo.Estado);
        var pedido = falsa.Pedidos.Single();
        Assert.Equal((HttpMethod.Post, "/api/v1/recepcion/cobros/pagos"), (pedido.Metodo, pedido.Ruta));
        Assert.Contains("\"cargoId\":7", pedido.Cuerpo);
        Assert.Contains("\"monto\":1200", pedido.Cuerpo);
        Assert.Contains("\"referencia\":\"OP-55\"", pedido.Cuerpo);
    }

    [Fact]
    public async Task Cobrar_mas_que_el_saldo_muestra_el_error_de_la_API()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Problema(409, "MONTO_SUPERA_SALDO", "El monto supera el saldo del cargo.");

        var r = await new CobroApiService(api).CobrarAsync(new CobroFormulario { CargoId = 7, Monto = 99999, Medio = CobroService.Efectivo });

        Assert.False(r.Exito);
        Assert.Equal(("MONTO_SUPERA_SALDO", "El monto supera el saldo del cargo."), (r.Codigo, r.Mensaje));
    }

    [Fact]
    public async Task Anular_va_a_la_ruta_del_Administrador_con_el_motivo()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(201, new { nota = new { id = 1, numero = "NC-000001", pagoId = 3 }, mensaje = "Nota de crédito emitida." });

        var r = await new CobroApiService(api).AnularAsync(3, new AnulacionFormulario { Motivo = "  monto cargado por error " });

        Assert.True(r.Exito);
        Assert.Equal("NC-000001", r.Valor!.Nota.Numero);
        var pedido = falsa.Pedidos.Single();
        Assert.Equal((HttpMethod.Post, "/api/v1/admin/cobros/pagos/3/anulacion"), (pedido.Metodo, pedido.Ruta));
        Assert.Contains("\"motivo\":\"monto cargado por error\"", pedido.Cuerpo);
    }

    [Fact]
    public async Task Comprobantes_y_resumen_piden_el_dia_elegido()
    {
        var (api, _, falsa) = Cliente();
        var consultas = new List<string>();
        falsa.Responder = (pedido, _) =>
        {
            consultas.Add(pedido.RequestUri!.Query);
            return pedido.RequestUri.AbsolutePath.EndsWith("resumen")
                ? Json(200, new { fecha = "2026-12-07", cobradoEnElDia = 2500m, comprobantes = 2, totalPendiente = 800m })
                : Json(200, new[] { new { id = 1, numero = "C-000001", anulado = false }, new { id = 2, numero = "C-000002", anulado = true } });
        };
        var servicio = new CobroApiService(api);

        var pagos = await servicio.ComprobantesAsync(new DateOnly(2026, 12, 7));
        var resumen = await servicio.ResumenAsync(new DateOnly(2026, 12, 7));

        Assert.Equal(2, pagos.Valor!.Count);
        Assert.True(pagos.Valor[1].Anulado);
        Assert.Equal(2500m, resumen.Valor!.CobradoEnElDia);
        Assert.All(consultas, q => Assert.Contains("fecha=2026-12-07", q));
    }

    [Fact]
    public async Task Deuda_del_cliente_devuelve_el_aviso_de_la_API()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(200, new { clienteId = 10, deudaVencida = 3500m, aviso = "Tiene deuda vencida." });

        var r = await new CobroApiService(api).DeudaAsync(10);

        Assert.Equal("Tiene deuda vencida.", r.Valor!.Aviso);
        Assert.Equal("/api/v1/recepcion/cobros/deuda/10", falsa.Pedidos.Single().Ruta);
    }

    [Fact]
    public async Task Enviar_comprobante_usa_la_ruta_de_comunicaciones()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(201, new { id = 12L, canal = "Correo", estado = "Simulado" });

        var r = await new CobroApiService(api).EnviarComprobanteAsync(3);

        Assert.Equal("Simulado", r.Valor!.Estado);
        Assert.Equal((HttpMethod.Post, "/api/v1/recepcion/comunicaciones/comprobantes/3"), (falsa.Pedidos.Single().Metodo, falsa.Pedidos.Single().Ruta));
    }

    // ---------- Tramo 13: Mi cuenta ----------

    [Fact]
    public async Task Mi_cuenta_guarda_con_la_API_y_actualiza_la_cuenta_de_la_sesion()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(200, new { id = 10, nombre = "Ana María", apellido = "Pérez", telefono = "+59899123456", calle = "Rivera", numeroPuerta = "12", localidad = "Montevideo", departamento = "Montevideo" });
        var cuentas = new CuentaApiService(new DocumentoLegalService(), api);
        var cuenta = new Cuenta { Id = 10, Nombre = "Ana", Correo = "ana@correo.uy" };

        var r = await cuentas.ActualizarPerfilAsync(cuenta, new PerfilFormulario { Nombre = " Ana María ", Apellido = "Pérez", Telefono = "099123456", Calle = "Rivera", NumeroPuerta = "12", Localidad = "Montevideo", Departamento = "Montevideo" });

        Assert.True(r.Exito);
        Assert.Equal("Ana María", cuenta.Nombre);
        Assert.Equal("+59899123456", cuenta.Telefono);
        var pedido = falsa.Pedidos.Single();
        Assert.Equal((HttpMethod.Put, "/api/v1/cuentas/yo"), (pedido.Metodo, pedido.Ruta));
        Assert.Contains("\"nombre\":\"Ana Mar", pedido.Cuerpo);
        Assert.False(cuentas.PermiteCambioCorreo);
    }

    [Fact]
    public async Task Cambiar_contrasena_muestra_el_error_de_la_API()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Problema(400, "CONTRASENA_ACTUAL_INCORRECTA", "La contraseña actual no es correcta.");
        var cuentas = new CuentaApiService(new DocumentoLegalService(), api);

        var r = await cuentas.CambiarContrasenaAsync(10, new CambioContrasenaFormulario { ContrasenaActual = "x", Contrasena = "Nueva12345", RepetirContrasena = "Nueva12345" });

        Assert.False(r.Exito);
        Assert.Equal("CONTRASENA_ACTUAL_INCORRECTA", r.Codigo);
        Assert.Equal("/api/v1/cuentas/yo/contrasena", falsa.Pedidos.Single().Ruta);
    }

    [Fact]
    public async Task Mis_cargos_del_cliente_vienen_de_la_cuenta_corriente()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(200, new { items = new[] { new { id = 7, descripcion = "Consulta", saldo = 500m, estado = "Pago parcial", pagos = new[] { new { id = 1, numero = "C-000001", anulado = false } } } }, totalItems = 1 });

        var r = await new CobroApiService(api).MisCargosAsync();

        Assert.Equal("Pago parcial", r.Valor!.Single().Estado);
        Assert.Equal("C-000001", r.Valor.Single().Pagos.Single().Numero);
        Assert.Equal("/api/v1/cobros", falsa.Pedidos.Single().Ruta);
    }

    // ---------- Tramo 8: internación ----------

    [Fact]
    public async Task Internacion_admite_y_publica_con_la_API()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(201, new { id = 3, animal = "Toby", estado = "Admitida", mensaje = "Admisión registrada." });
        var servicio = new InternacionApiService(api);

        var admitida = await servicio.AdmitirAsync(new AdmisionFormulario { AnimalId = 1, Motivo = " Postoperatorio ", TelefonoContacto = "099123456" });
        var publicada = await servicio.PublicarAsync(3, new NovedadFormulario { Tipo = InternacionService.Evolucion, Texto = "Comió bien", Visible = true });

        Assert.Equal("Admitida", admitida.Valor!.Estado);
        Assert.True(publicada.Exito);
        Assert.Equal((HttpMethod.Post, "/api/v1/internaciones"), (falsa.Pedidos[0].Metodo, falsa.Pedidos[0].Ruta));
        Assert.Contains("\"motivo\":\"Postoperatorio\"", falsa.Pedidos[0].Cuerpo);
        Assert.Equal("/api/v1/internaciones/3/novedades", falsa.Pedidos[1].Ruta);
        Assert.Contains("\"visible\":true", falsa.Pedidos[1].Cuerpo);
    }

    [Fact]
    public async Task Rectificar_y_dar_alta_van_a_sus_rutas()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(200, new { id = 3, estado = "Alta" });
        var servicio = new InternacionApiService(api);

        await servicio.RectificarAsync(3, 7, "Corrección");
        var alta = await servicio.DarAltaAsync(3, new AltaFormulario { EvolucionFinal = "Bien", IndicacionesDomicilio = "Reposo" });

        Assert.Equal("Alta", alta.Valor!.Estado);
        Assert.Equal("/api/v1/internaciones/3/novedades/7/rectificacion", falsa.Pedidos[0].Ruta);
        Assert.Equal("/api/v1/internaciones/3/alta", falsa.Pedidos[1].Ruta);
    }

    [Fact]
    public async Task Ocupar_un_box_ocupado_muestra_el_error_de_la_API()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Problema(409, "BOX_OCUPADO", "Ese box ya está ocupado.");

        var r = await new InternacionApiService(api).IngresarAsync(3, new IngresoClinicoFormulario { BoxId = 1, PlanTerapeutico = "Suero" });

        Assert.Equal(("BOX_OCUPADO", "Ese box ya está ocupado."), (r.Codigo, r.Mensaje));
    }

    // ---------- Tramo 9: asistencia ----------

    [Fact]
    public async Task La_cola_de_asistencia_trae_los_nombres_y_el_historial_de_la_API()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(200, new[]
        {
            new
            {
                id = 4, clienteId = 10, cliente = "Ana Pérez", animalId = (int?)null, animal = "", especie = "Vaca", cantidad = 3,
                nivel = "Rojo", estado = "Ofrecida", ofrecidaA = new[] { "Dra. Lucía Ferreira" }, paraProximoDia = false,
                eventos = new[] { new { id = 1L, tipo = "Creada", autor = "Recepción" }, new { id = 2L, tipo = "Ofrecida", autor = "Recepción" } }
            }
        });

        var r = await new AsistenciaApiService(api).ColaAsync();

        var s = Assert.Single(r.Valor!);
        Assert.Equal(("Ana Pérez", 0, "Vaca"), (s.ClienteNombre, s.AnimalId, s.Especie));
        Assert.Equal("Dra. Lucía Ferreira", Assert.Single(s.OfrecidaANombres));
        Assert.False(s.ParaProximoDiaSegunApi);
        Assert.Equal(2, s.EventosApi.Count);
        Assert.Equal("/api/v1/recepcion/asistencias", falsa.Pedidos.Single().Ruta);
    }

    [Fact]
    public async Task Solicitud_telefonica_sin_animal_manda_la_especie()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(201, new { id = 5, estado = "Pendiente de asignación", mensaje = "Solicitud registrada." });

        var r = await new AsistenciaApiService(api).CrearTelefonicaAsync(new SolicitudTelefonicaFormulario
        {
            ClienteId = 10, AnimalId = 0, Especie = "Vaca", Cantidad = 3, Sintomas = "Cojea", Nivel = "Naranja",
            Modalidad = AsistenciaService.Visita, DistanciaKm = 12, Direccion = "Ruta 5 km 30", TelefonoContacto = "099123456"
        }, especieId: 5);

        Assert.True(r.Exito);
        Assert.Equal("Solicitud registrada.", r.Mensaje);
        var cuerpo = falsa.Pedidos.Single().Cuerpo;
        Assert.Contains("\"animalId\":null", cuerpo);
        Assert.Contains("\"especieId\":5", cuerpo);
        Assert.Contains("\"distanciaKm\":12", cuerpo);
    }

    [Fact]
    public async Task El_veterinario_acepta_y_lee_su_asistencia_por_su_ruta()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(200, new { id = 4, estado = "Aceptada", veterinarioId = 2, veterinario = "Dra. Lucía Ferreira" });
        var servicio = new AsistenciaApiService(api);

        var aceptada = await servicio.AceptarAsync(4);
        await servicio.ObtenerAsync(4, comoVeterinario: true);

        Assert.Equal(2, aceptada.Valor!.VeterinarioId);
        Assert.Equal("/api/v1/veterinario/asistencias/4/aceptacion", falsa.Pedidos[0].Ruta);
        Assert.Equal("/api/v1/veterinario/asistencias/4", falsa.Pedidos[1].Ruta);
    }

    // ---------- Tramo 10: comunicaciones ----------

    [Fact]
    public async Task La_bandeja_de_salida_filtra_por_estado_tipo_y_texto()
    {
        var (api, _, falsa) = Cliente();
        var consultas = new List<string>();
        falsa.Responder = (pedido, _) =>
        {
            consultas.Add(pedido.RequestUri!.Query);
            return Json(200, new { items = new[] { new { id = 12L, tipo = "Aviso de refuerzo", estado = "Simulado", cliente = "Ana Pérez" } }, totalItems = 1 });
        };

        var r = await new ComunicacionesApiService(api).SalidaAsync("Fallido", ComunicacionesService.AvisoRefuerzo, " ana ");

        Assert.Equal("Simulado", r.Valor!.Items.Single().Estado);
        Assert.Contains("estado=Fallido", consultas[0]);
        Assert.Contains("tipoId=4", consultas[0]);
        Assert.Contains("texto=ana", consultas[0]);
    }

    [Fact]
    public async Task Los_ids_de_los_tipos_coinciden_con_la_semilla_de_la_API()
    {
        Assert.Equal(1, ComunicacionesApiService.IdDeTipo(ComunicacionesService.ResumenClinico));
        Assert.Equal(3, ComunicacionesApiService.IdDeTipo(ComunicacionesService.AvisoOperativo));
        Assert.Equal(5, ComunicacionesApiService.IdDeTipo(ComunicacionesService.AlertaSanitaria));
        await Task.CompletedTask;
    }

    [Fact]
    public async Task Cambiar_una_preferencia_va_al_tipo_con_el_canal()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(200, new { tipoId = 5, tipo = "Alerta sanitaria", canal = "Correo" });

        var r = await new ComunicacionesApiService(api).CambiarPreferenciaAsync(5, "Correo");

        Assert.Equal("Correo", r.Valor!.Canal);
        var pedido = falsa.Pedidos.Single();
        Assert.Equal((HttpMethod.Put, "/api/v1/comunicaciones/preferencias/5"), (pedido.Metodo, pedido.Ruta));
        Assert.Contains("\"canal\":\"Correo\"", pedido.Cuerpo);
    }

    // ---------- Tramo 11: inventario ----------

    [Fact]
    public async Task Compra_y_baja_del_inventario_van_a_la_API_del_Administrador()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(201, new { id = 9, numero = "L-77" });
        var stock = new InventarioApiService(api);

        var compra = await stock.CompraAsync(new IngresoLoteFormulario { ArticuloId = 3, Numero = " L-77 ", Vencimiento = new DateOnly(2027, 6, 30), Cantidad = 20 });
        await stock.BajaAsync(new AjusteFormulario { LoteId = 9, Cantidad = 2, Motivo = " frasco roto " });

        Assert.Equal("L-77", compra.Valor!.Numero);
        Assert.Equal("/api/v1/admin/inventario/compras", falsa.Pedidos[0].Ruta);
        Assert.Contains("\"vencimiento\":\"2027-06-30\"", falsa.Pedidos[0].Cuerpo);
        Assert.Equal("/api/v1/admin/inventario/bajas", falsa.Pedidos[1].Ruta);
        Assert.Contains("\"motivo\":\"frasco roto\"", falsa.Pedidos[1].Cuerpo);
    }

    [Fact]
    public async Task Un_ajuste_que_deja_stock_negativo_muestra_el_error_de_la_API()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Problema(409, "STOCK_INSUFICIENTE", "El stock no puede quedar negativo.");

        var r = await new InventarioApiService(api).AjusteAsync(new AjusteFormulario { LoteId = 9, Cantidad = -500, Motivo = "conteo" });

        Assert.Equal(("STOCK_INSUFICIENTE", "El stock no puede quedar negativo."), (r.Codigo, r.Mensaje));
    }

    // ---------- Tramo 12: administración y derechos ----------

    [Fact]
    public async Task El_alta_de_personal_manda_apellido_contrasena_y_el_rol_con_el_nombre_de_la_API()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(201, new { id = 12, nombre = "Ana", apellido = "Pérez", rol = "Recepcionista", activa = true });
        var admin = new AdministracionApiService(api);

        var r = await admin.CrearPersonalAsync(new PersonalApiFormulario { Nombre = " Ana ", Apellido = "Pérez", Correo = "ana@vitalia.uy", Rol = AdministracionApiService.Roles[0], Contrasena = "Segura123" });

        Assert.True(r.Exito);
        Assert.Equal("/api/v1/admin/personal", falsa.Pedidos[0].Ruta);
        Assert.Contains("\"rol\":\"Recepcionista\"", falsa.Pedidos[0].Cuerpo);
        Assert.Contains("\"profesionalId\":null", falsa.Pedidos[0].Cuerpo);
        Assert.Contains("\"nombre\":\"Ana\"", falsa.Pedidos[0].Cuerpo);
        Assert.Equal("Recepción", AdministracionApiService.Etiqueta(r.Valor!.Rol));
    }

    [Fact]
    public async Task Ausencias_feriados_y_parametros_usan_sus_rutas_de_administracion()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(200, new { mensaje = "Listo." });
        var admin = new AdministracionApiService(api);

        await admin.QuitarAusenciaAsync(4);
        await admin.QuitarFeriadoAsync(new DateOnly(2026, 12, 25));
        await admin.CambiarParametroAsync("cobro.porcentaje_sena", " 40 ");
        await admin.CambiarGuardiaAsync(7);

        Assert.Equal((HttpMethod.Delete, "/api/v1/admin/ausencias/4"), (falsa.Pedidos[0].Metodo, falsa.Pedidos[0].Ruta));
        Assert.Equal((HttpMethod.Delete, "/api/v1/admin/feriados/2026-12-25"), (falsa.Pedidos[1].Metodo, falsa.Pedidos[1].Ruta));
        Assert.Equal("/api/v1/admin/parametros/cobro.porcentaje_sena", falsa.Pedidos[2].Ruta);
        Assert.Contains("\"valor\":\"40\"", falsa.Pedidos[2].Cuerpo);
        Assert.Contains("\"cuentaId\":7", falsa.Pedidos[3].Cuerpo);
    }

    [Fact]
    public async Task Una_ausencia_sobre_turnos_activos_muestra_el_error_de_la_API()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Problema(409, "TURNOS_ACTIVOS", "Hay turnos activos en esas fechas.");

        var r = await new AdministracionApiService(api).AgregarAusenciaAsync(new AusenciaFormulario { ProfesionalId = 1, Desde = new DateOnly(2026, 12, 10), Hasta = new DateOnly(2026, 12, 11), Motivo = "Licencia" });

        Assert.False(r.Exito);
        Assert.Equal("Hay turnos activos en esas fechas.", r.Mensaje);
    }

    [Fact]
    public async Task Pedir_la_eliminacion_y_resolverla_van_a_privacidad_y_a_derechos()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(201, new { id = 3, tipo = "Eliminación", estado = "Recibida" });
        var admin = new AdministracionApiService(api);

        var pedido = await admin.PedirEliminacionAsync(true);
        await admin.ResolverSolicitudAsync(3, false, " tiene deuda ");

        Assert.Equal("Recibida", pedido.Valor!.Estado);
        Assert.Equal("/api/v1/privacidad/eliminacion", falsa.Pedidos[0].Ruta);
        Assert.Contains("\"confirmado\":true", falsa.Pedidos[0].Cuerpo);
        Assert.Equal("/api/v1/admin/derechos/3/resolucion", falsa.Pedidos[1].Ruta);
        Assert.Contains("\"motivo\":\"tiene deuda\"", falsa.Pedidos[1].Cuerpo);
    }

    [Fact]
    public async Task Asistencia_copia_la_cobertura_y_las_tarifas_vigentes_de_la_API()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(200, new { coberturaKm = 45, minutosEscaladoRojo = 12, tarifaBase = 2000, tarifaKm = 50, tarifaAnimalExtra = 400 });
        var memoria = new Fabrica().Asistencias;

        var ok = await new AsistenciaApiService(api).CargarParametrosAsync(memoria);

        Assert.True(ok);
        Assert.Equal("/api/v1/recepcion/asistencias/parametros", falsa.Pedidos[0].Ruta);
        Assert.Equal((45, 12), (memoria.Cobertura, memoria.MinutosEscalarRojo));
        Assert.Equal(2000m + 50m * 10 + 400m, memoria.Costo(AsistenciaService.Visita, 10, 2));
    }

    // ---------- Sesión 2026-12-11: horario semanal ----------

    [Fact]
    public async Task Guardar_el_horario_manda_las_franjas_con_dia_y_horas_HH_mm()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(200, new { profesionalId = 1, profesional = "Dra. Lucía Ferreira", franjas = Array.Empty<object>() });
        var franjas = new[]
        {
            new FranjaEdicion { Tipo = "Jornada", Dia = 1, Inicio = new TimeOnly(8, 0), Fin = new TimeOnly(13, 30) },
            new FranjaEdicion { Tipo = "Descanso", Dia = 1, Inicio = new TimeOnly(10, 30), Fin = new TimeOnly(11, 0) }
        };

        var r = await new AdministracionApiService(api).GuardarJornadaAsync(1, franjas);

        Assert.True(r.Exito);
        Assert.Equal((HttpMethod.Put, "/api/v1/admin/profesionales/1/jornada"), (falsa.Pedidos[0].Metodo, falsa.Pedidos[0].Ruta));
        Assert.Contains("{\"tipo\":\"Jornada\",\"dia\":1,\"inicio\":\"08:00\",\"fin\":\"13:30\"}", falsa.Pedidos[0].Cuerpo);
        Assert.Contains("\"tipo\":\"Descanso\"", falsa.Pedidos[0].Cuerpo);
    }

    [Fact]
    public async Task Un_horario_que_deja_turnos_afuera_muestra_el_error_de_la_API()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Problema(409, "TURNOS_FUERA_DE_JORNADA", "Hay 1 turno(s) activo(s) que quedarían fuera del horario nuevo.");

        var r = await new AdministracionApiService(api).GuardarJornadaAsync(1, new[] { new FranjaEdicion() });

        Assert.Equal("TURNOS_FUERA_DE_JORNADA", r.Codigo);
    }

    [Fact]
    public async Task Los_indicadores_se_piden_a_la_API_con_el_dia_y_el_periodo()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (_, _) => Json(200, new
        {
            ocupacion = new[] { new { profesional = "Dra. Lucía Ferreira", minutosOcupados = 90, minutosDisponibles = 270, porcentaje = 33 } },
            ingresos = new[] { new { servicio = "Consulta clínica general", cobros = 2, total = 2400 } },
            ausencias = new { turnos = 5, atendidos = 2, ausentes = 1, cancelados = 1, porcentajeAusencias = 33 },
            rotacion = Array.Empty<object>()
        });

        var r = await new AdministracionApiService(api).IndicadoresAsync(new DateOnly(2026, 12, 11), new DateOnly(2026, 11, 11), new DateOnly(2026, 12, 11));

        Assert.Equal("/api/v1/admin/indicadores", falsa.Pedidos[0].Ruta);
        Assert.Equal(33, r.Valor!.Ocupacion[0].Porcentaje);
        Assert.Equal(2400m, r.Valor.Ingresos[0].Total);
        Assert.Equal(1, r.Valor.Ausencias.Ausentes);
    }

    // ---------- Verificación en dos pasos del Administrador (RNF-SEG-04) ----------

    [Fact]
    public async Task Activar_los_dos_pasos_configura_y_manda_el_codigo_sin_espacios()
    {
        var (api, _, falsa) = Cliente();
        falsa.Responder = (pedido, _) => pedido.RequestUri!.AbsolutePath.EndsWith("configuracion")
            ? Json(200, new { secreto = "JBSWY3DPEHPK3PXP", enlace = "otpauth://totp/VITALIA", mensaje = "" })
            : Json(200, new { mensaje = "Verificación en dos pasos activada." });
        var servicio = new SegundoFactorApiService(api);

        var configuracion = await servicio.ConfigurarAsync();
        var activacion = await servicio.ActivarAsync(" 123456 ");

        Assert.Equal("JBSW Y3DP EHPK 3PXP", SegundoFactorApiService.EnGrupos(configuracion.Valor!.Secreto));
        Assert.Equal("/api/v1/cuentas/yo/segundo-factor/activacion", falsa.Pedidos[1].Ruta);
        Assert.Contains("\"codigo\":\"123456\"", falsa.Pedidos[1].Cuerpo);
        Assert.True(activacion.Exito);
    }

    [Fact]
    public void La_clave_en_grupos_tolera_un_largo_que_no_es_multiplo_de_4()
    {
        Assert.Equal("ABCD EF", SegundoFactorApiService.EnGrupos("ABCDEF"));
        Assert.Equal("", SegundoFactorApiService.EnGrupos(""));
    }
}
