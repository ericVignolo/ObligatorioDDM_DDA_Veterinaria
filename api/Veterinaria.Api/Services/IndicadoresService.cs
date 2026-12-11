using Veterinaria.Api.DTOs;
using Veterinaria.Api.Models;
using Veterinaria.Api.Repositories;

namespace Veterinaria.Api.Services;

// Indicadores de gestión (RF-ADM-07): ocupación de la agenda de un día, ingresos por servicio y ausencias de un
// período, y rotación del stock en los últimos 30 días. Todo sale de la base; nada se guarda.
public class IndicadoresService : IIndicadoresService
{
    public const int DiasRotacion = 30;
    public const int DiasMaximoPeriodo = 366;

    private static readonly string[] SinOcupar = { "Cancelado", "Ausente" };

    private readonly IIndicadoresRepository _repository;
    private readonly TimeProvider _reloj;

    public IndicadoresService(IIndicadoresRepository repository, TimeProvider reloj)
    {
        _repository = repository;
        _reloj = reloj;
    }

    private DateTime Ahora => _reloj.GetLocalNow().DateTime;

    public async Task<Resultado<IndicadoresDto>> CalcularAsync(DateOnly? dia, DateOnly? desde, DateOnly? hasta)
    {
        var hoy = DateOnly.FromDateTime(Ahora);
        var elDia = dia ?? hoy;
        var hastaFinal = hasta ?? hoy;
        var desdeFinal = desde ?? hastaFinal.AddDays(-30);
        if (desdeFinal > hastaFinal || hastaFinal.DayNumber - desdeFinal.DayNumber > DiasMaximoPeriodo)
        {
            return new Resultado<IndicadoresDto>
            {
                Exito = false, Estado = 400, Codigo = "PERIODO_INVALIDO", Titulo = "Período inválido",
                Mensaje = "«Desde» no puede ser posterior a «hasta», y el período puede ser de hasta un año."
            };
        }

        return Resultado<IndicadoresDto>.Ok(new IndicadoresDto
        {
            Dia = elDia,
            Desde = desdeFinal,
            Hasta = hastaFinal,
            Ocupacion = await OcupacionAsync(elDia),
            Ingresos = await IngresosAsync(desdeFinal, hastaFinal),
            Ausencias = await AusenciasAsync(desdeFinal, hastaFinal),
            Rotacion = await RotacionAsync()
        });
    }

    private async Task<List<OcupacionProfesionalDto>> OcupacionAsync(DateOnly fecha)
    {
        var inicioDia = fecha.ToDateTime(TimeOnly.MinValue);
        var feriado = await _repository.EsFeriadoAsync(inicioDia);
        var turnos = await _repository.ObtenerTurnosEntreAsync(inicioDia, inicioDia.AddDays(1));

        return (await _repository.ObtenerProfesionalesAsync()).Select(p =>
        {
            var disponibles = feriado || CalculoAgenda.EstaAusente(p, fecha) ? 0 : MinutosDeAtencion(p, fecha.DayOfWeek);
            var ocupados = (int)turnos.Where(t => t.ProfesionalId == p.Id && !SinOcupar.Contains(t.Estado)).Sum(t => (t.Fin - t.Inicio).TotalMinutes);
            return new OcupacionProfesionalDto
            {
                Profesional = p.Nombre,
                MinutosOcupados = ocupados,
                MinutosDisponibles = disponibles,
                Porcentaje = disponibles > 0 ? Math.Min(100, (int)Math.Round(100.0 * ocupados / disponibles)) : 0
            };
        }).ToList();
    }

    // Jornadas del día menos sus descansos.
    public static int MinutosDeAtencion(Profesional p, DayOfWeek dia)
    {
        var jornada = p.Franjas.Where(f => f.Dia == dia && f.Tipo == "Jornada").Sum(f => (f.Fin - f.Inicio).TotalMinutes);
        var descanso = p.Franjas.Where(f => f.Dia == dia && f.Tipo == "Descanso").Sum(f => (f.Fin - f.Inicio).TotalMinutes);
        return (int)Math.Max(0, jornada - descanso);
    }

    private async Task<List<IngresoServicioDto>> IngresosAsync(DateOnly desde, DateOnly hasta)
    {
        var pagos = await _repository.ObtenerPagosEntreAsync(desde.ToDateTime(TimeOnly.MinValue), hasta.AddDays(1).ToDateTime(TimeOnly.MinValue));
        return pagos.Where(p => !p.Anulado)
            .GroupBy(p => string.IsNullOrWhiteSpace(p.Servicio) ? "Otro" : p.Servicio)
            .Select(g => new IngresoServicioDto { Servicio = g.Key, Cobros = g.Count(), Total = g.Sum(p => p.Pago.Monto) })
            .OrderByDescending(i => i.Total)
            .ToList();
    }

    private async Task<ResumenAusenciasDto> AusenciasAsync(DateOnly desde, DateOnly hasta)
    {
        var turnos = await _repository.ObtenerTurnosEntreAsync(desde.ToDateTime(TimeOnly.MinValue), hasta.AddDays(1).ToDateTime(TimeOnly.MinValue));
        var atendidos = turnos.Count(t => t.Estado == "Finalizado");
        var ausentes = turnos.Count(t => t.Estado == "Ausente");
        return new ResumenAusenciasDto
        {
            Turnos = turnos.Count,
            Atendidos = atendidos,
            Ausentes = ausentes,
            Cancelados = turnos.Count(t => t.Estado == "Cancelado"),
            PorcentajeAusencias = atendidos + ausentes > 0 ? (int)Math.Round(100.0 * ausentes / (atendidos + ausentes)) : 0
        };
    }

    private async Task<List<RotacionArticuloDto>> RotacionAsync()
    {
        var ahora = Ahora;
        var lotes = await _repository.ObtenerLotesAsync();
        var consumos = await _repository.ObtenerConsumosDesdeAsync(ahora.AddDays(-DiasRotacion));
        return (await _repository.ObtenerArticulosAsync()).Select(a =>
        {
            var consumo = -consumos.Where(m => m.ArticuloId == a.Id && m.Fecha <= ahora).Sum(m => m.Cantidad);
            var stock = ReglasStock.Stock(lotes.Where(l => l.ArticuloId == a.Id), ahora.Date);
            return new RotacionArticuloDto
            {
                Articulo = a.Nombre,
                Unidad = a.Unidad,
                Consumo = consumo,
                Stock = stock,
                DiasCobertura = consumo > 0 ? (int)Math.Floor(stock / (consumo / (double)DiasRotacion)) : null
            };
        })
        .OrderByDescending(r => r.Consumo)
        .ThenBy(r => r.Articulo)
        .ToList();
    }
}
