using System.Reflection;
using Microsoft.AspNetCore.Authorization;
using Veterinaria.Api.Controllers;
using Veterinaria.Api.Models;
using Veterinaria.Api.Repositories;
using Veterinaria.Api.Services;

namespace Veterinaria.Tests;

// API — indicadores de gestión (RF-ADM-07). Reloj fijo: lunes 23/11/2026 10:00.
// Ferreira (ficha 1) atiende los lunes de 9 a 14 con descanso de 11 a 11:30 (270 minutos de atención).
public class ApiIndicadoresTests
{
    private static readonly DateTime Ahora = new(2026, 11, 23, 10, 0, 0);
    private static readonly DateOnly Lunes = new(2026, 11, 23);

    private class Reloj : TimeProvider
    {
        public override TimeZoneInfo LocalTimeZone => TimeZoneInfo.Utc;
        public override DateTimeOffset GetUtcNow() => new(DateTime.SpecifyKind(Ahora, DateTimeKind.Utc));
    }

    private class Datos : IIndicadoresRepository
    {
        public List<Profesional> Profesionales { get; } = new();
        public List<DateTime> Feriados { get; } = new();
        public List<Turno> Turnos { get; } = new();
        public List<(Pago Pago, string Servicio, bool Anulado)> Pagos { get; } = new();
        public List<Articulo> Articulos { get; } = new();
        public List<LoteProducto> Lotes { get; } = new();
        public List<MovimientoStock> Movimientos { get; } = new();

        public Task<List<Profesional>> ObtenerProfesionalesAsync() => Task.FromResult(Profesionales.ToList());
        public Task<bool> EsFeriadoAsync(DateTime fecha) => Task.FromResult(Feriados.Contains(fecha.Date));
        public Task<List<Turno>> ObtenerTurnosEntreAsync(DateTime desde, DateTime hasta) => Task.FromResult(Turnos.Where(t => t.Inicio >= desde && t.Inicio < hasta).ToList());
        public Task<List<(Pago Pago, string Servicio, bool Anulado)>> ObtenerPagosEntreAsync(DateTime desde, DateTime hasta)
            => Task.FromResult(Pagos.Where(p => p.Pago.Fecha >= desde && p.Pago.Fecha < hasta).ToList());
        public Task<List<Articulo>> ObtenerArticulosAsync() => Task.FromResult(Articulos.ToList());
        public Task<List<LoteProducto>> ObtenerLotesAsync() => Task.FromResult(Lotes.ToList());
        public Task<List<MovimientoStock>> ObtenerConsumosDesdeAsync(DateTime desde) => Task.FromResult(Movimientos.Where(m => m.Tipo == "Consumo" && m.Fecha >= desde).ToList());
    }

    private static Turno NuevoTurno(int id, DateTime inicio, int minutos, string estado, int profesionalId = 1)
        => new() { Id = id, ProfesionalId = profesionalId, Inicio = inicio, Fin = inicio.AddMinutes(minutos), Estado = estado };

    private static Datos Escenario()
    {
        var d = new Datos();
        var ferreira = new Profesional { Id = 1, Nombre = "Dra. Lucía Ferreira", Activo = true };
        ferreira.Franjas.Add(new FranjaHoraria { Tipo = "Jornada", Dia = DayOfWeek.Monday, Inicio = new TimeSpan(9, 0, 0), Fin = new TimeSpan(14, 0, 0) });
        ferreira.Franjas.Add(new FranjaHoraria { Tipo = "Descanso", Dia = DayOfWeek.Monday, Inicio = new TimeSpan(11, 0, 0), Fin = new TimeSpan(11, 30, 0) });
        d.Profesionales.Add(ferreira);

        var lunes9 = Lunes.ToDateTime(new TimeOnly(9, 0));
        d.Turnos.Add(NuevoTurno(1, lunes9, 30, "Finalizado"));
        d.Turnos.Add(NuevoTurno(2, lunes9.AddHours(1), 60, "Confirmado"));
        d.Turnos.Add(NuevoTurno(3, lunes9.AddHours(2.5), 30, "Cancelado"));
        d.Turnos.Add(NuevoTurno(4, lunes9.AddDays(-7), 30, "Ausente"));
        d.Turnos.Add(NuevoTurno(5, lunes9.AddDays(-7).AddHours(1), 30, "Finalizado"));

        d.Pagos.Add((new Pago { Id = 1, Monto = 1200, Fecha = Ahora.AddDays(-2) }, "Consulta clínica general", false));
        d.Pagos.Add((new Pago { Id = 2, Monto = 1200, Fecha = Ahora.AddDays(-1) }, "Consulta clínica general", false));
        d.Pagos.Add((new Pago { Id = 3, Monto = 5000, Fecha = Ahora.AddDays(-1) }, "Castración", true));
        d.Pagos.Add((new Pago { Id = 4, Monto = 900, Fecha = Ahora.AddDays(-60) }, "Vacunación", false));

        d.Articulos.Add(new Articulo { Id = 8, Nombre = "Jeringa", Unidad = "unidad", Activo = true });
        d.Articulos.Add(new Articulo { Id = 9, Nombre = "Gasa", Unidad = "paquete", Activo = true });
        d.Lotes.Add(new LoteProducto { Id = 1, ArticuloId = 8, Cantidad = 40, Vencimiento = Ahora.AddYears(1) });
        d.Lotes.Add(new LoteProducto { Id = 2, ArticuloId = 8, Cantidad = 100, Vencimiento = Ahora.AddDays(-1) }); // vencido: no cuenta
        d.Lotes.Add(new LoteProducto { Id = 3, ArticuloId = 9, Cantidad = 5, Vencimiento = Ahora.AddYears(1) });
        d.Movimientos.Add(new MovimientoStock { ArticuloId = 8, Tipo = "Consumo", Cantidad = -30, Fecha = Ahora.AddDays(-3) });
        d.Movimientos.Add(new MovimientoStock { ArticuloId = 8, Tipo = "Consumo", Cantidad = -50, Fecha = Ahora.AddDays(-45) }); // fuera de los 30 días
        d.Movimientos.Add(new MovimientoStock { ArticuloId = 9, Tipo = "Compra", Cantidad = 5, Fecha = Ahora.AddDays(-3) });
        return d;
    }

    private static IndicadoresService Servicio(Datos d) => new(d, new Reloj());

    [Fact]
    public async Task Ocupacion_cuenta_turnos_activos_y_atendidos_sobre_la_jornada_menos_el_descanso()
    {
        var r = await Servicio(Escenario()).CalcularAsync(Lunes, null, null);

        var ferreira = Assert.Single(r.Valor!.Ocupacion);
        Assert.Equal(270, ferreira.MinutosDisponibles);
        Assert.Equal(90, ferreira.MinutosOcupados); // 30 atendido + 60 confirmado; el cancelado no cuenta
        Assert.Equal(33, ferreira.Porcentaje);
    }

    [Fact]
    public async Task Ocupacion_en_feriado_o_ausencia_no_tiene_minutos_de_atencion()
    {
        var d = Escenario();
        d.Feriados.Add(Lunes.ToDateTime(TimeOnly.MinValue));
        Assert.Equal(0, (await Servicio(d).CalcularAsync(Lunes, null, null)).Valor!.Ocupacion[0].MinutosDisponibles);

        var otro = Escenario();
        otro.Profesionales[0].Ausencias.Add(new Ausencia { Desde = Lunes.ToDateTime(TimeOnly.MinValue), Hasta = Lunes.ToDateTime(TimeOnly.MinValue) });
        Assert.Equal(0, (await Servicio(otro).CalcularAsync(Lunes, null, null)).Valor!.Ocupacion[0].Porcentaje);
    }

    [Fact]
    public async Task Ingresos_por_servicio_del_periodo_sin_los_comprobantes_anulados()
    {
        var r = await Servicio(Escenario()).CalcularAsync(null, null, null); // últimos 30 días

        var ingreso = Assert.Single(r.Valor!.Ingresos);
        Assert.Equal(("Consulta clínica general", 2, 2400m), (ingreso.Servicio, ingreso.Cobros, ingreso.Total));
    }

    [Fact]
    public async Task Ausencias_del_periodo_y_su_porcentaje_sobre_atendidos_mas_ausentes()
    {
        var r = await Servicio(Escenario()).CalcularAsync(null, Lunes.AddDays(-7), Lunes);

        var a = r.Valor!.Ausencias;
        Assert.Equal((5, 2, 1, 1), (a.Turnos, a.Atendidos, a.Ausentes, a.Cancelados));
        Assert.Equal(33, a.PorcentajeAusencias);
    }

    [Fact]
    public async Task Rotacion_usa_el_consumo_de_30_dias_y_el_stock_usable()
    {
        var r = await Servicio(Escenario()).CalcularAsync(null, null, null);

        var jeringa = r.Valor!.Rotacion[0];
        Assert.Equal(("Jeringa", 30, 40, (int?)40), (jeringa.Articulo, jeringa.Consumo, jeringa.Stock, jeringa.DiasCobertura));
        var gasa = r.Valor.Rotacion[1];
        Assert.Null(gasa.DiasCobertura); // sin consumo
    }

    [Fact]
    public async Task Periodo_al_reves_o_de_mas_de_un_anio_se_rechaza()
    {
        var s = Servicio(Escenario());
        Assert.Equal("PERIODO_INVALIDO", (await s.CalcularAsync(null, Lunes, Lunes.AddDays(-1))).Codigo);
        Assert.Equal("PERIODO_INVALIDO", (await s.CalcularAsync(null, Lunes.AddYears(-2), Lunes)).Codigo);
    }

    [Fact]
    public void Solo_el_Administrador_ve_los_indicadores()
    {
        Assert.Equal("Administrador", typeof(IndicadoresController).GetCustomAttribute<AuthorizeAttribute>()!.Roles);
    }
}
