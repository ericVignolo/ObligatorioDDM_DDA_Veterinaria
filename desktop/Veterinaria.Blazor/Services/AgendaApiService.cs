using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Reserva y «Mis turnos» con la API (sección C, tramo 5): /api/v1/turnos. La API calcula la disponibilidad,
// revalida al confirmar con SELECT … FOR UPDATE (RN-01, RN-02, RN-07) y aplica RN-06 y RN-08.
// Hereda de AgendaService y se registra en su lugar; lo que todavía no se conectó (por ejemplo, la consulta
// del veterinario) sigue con los métodos en memoria.
public class AgendaApiService : AgendaService
{
    private readonly ApiCliente _api;

    public AgendaApiService(ProfesionalService profesionales, PrestacionService prestaciones, AnimalService animales, ApiCliente api, AuditoriaService? auditoria = null)
        : base(profesionales, prestaciones, animales, auditoria)
    {
        _api = api;
    }

    public override bool UsaApi => true;

    public override async Task<DisponibilidadAgenda> DisponibilidadAsync(int clienteId, int profesionalId, int prestacionId, int animalId, DateOnly fecha, int excluirTurnoId = 0)
    {
        // En una reprogramación la API ya descuenta el propio turno al confirmar; para ver los horarios se usa
        // la misma consulta (el turno a mover ocupa su horario actual, que no se ofrece).
        var ruta = $"api/v1/turnos/disponibilidad?profesionalId={profesionalId}&prestacionId={prestacionId}&animalId={animalId}&fecha={fecha:yyyy-MM-dd}";
        var respuesta = await _api.GetAsync<DisponibilidadAgenda>(ruta);
        UltimoError = respuesta.Exito ? "" : respuesta.Mensaje;
        return respuesta.Valor ?? new DisponibilidadAgenda { Fecha = fecha };
    }

    public override async Task<ResultadoTurno> ReservarAsync(int clienteId, int animalId, int prestacionId, int profesionalId, DateTime inicio)
    {
        var respuesta = await _api.PostAsync<TurnoApi>("api/v1/turnos", new { animalId, prestacionId, profesionalId, inicio });
        if (!respuesta.Exito || respuesta.Valor == null)
        {
            return new ResultadoTurno { Exito = false, Codigo = respuesta.Codigo, Mensaje = respuesta.Mensaje };
        }

        var turno = ATurno(respuesta.Valor);
        return new ResultadoTurno
        {
            Exito = true,
            Turno = turno,
            Mensaje = turno.Estado == PendienteSena ? MensajeSena : "Turno confirmado."
        };
    }

    public override async Task<ResultadoOperacion> ReprogramarAsync(int turnoId, int clienteId, DateTime nuevoInicio)
    {
        var respuesta = await _api.PutAsync<TurnoApi>($"api/v1/turnos/{turnoId}/horario", new { inicio = nuevoInicio });
        return respuesta.Exito
            ? new ResultadoOperacion { Exito = true, Mensaje = "Turno reprogramado." }
            : new ResultadoOperacion { Exito = false, Codigo = respuesta.Codigo, Mensaje = respuesta.Mensaje };
    }

    public override async Task<Turno?> ObtenerDeAsync(int turnoId, int clienteId)
    {
        var respuesta = await _api.GetAsync<TurnoApi>($"api/v1/turnos/{turnoId}");
        return respuesta.Valor == null ? null : ATurno(respuesta.Valor);
    }

    public override Task<List<Turno>> ProximosDeAsync(int clienteId) => MisTurnosAsync("proximos");

    public override Task<List<Turno>> HistorialDeAsync(int clienteId) => MisTurnosAsync("historial");

    public override async Task<ResultadoOperacion> CancelarAsync(int turnoId, int clienteId, string motivo)
    {
        var respuesta = await _api.PostAsync<TurnoApi>($"api/v1/turnos/{turnoId}/cancelacion", new { motivo = (motivo ?? "").Trim() });
        return respuesta.Exito
            ? new ResultadoOperacion { Exito = true, Mensaje = "El turno quedó cancelado y el horario se liberó." }
            : new ResultadoOperacion { Exito = false, Codigo = respuesta.Codigo, Mensaje = respuesta.Mensaje };
    }

    private async Task<List<Turno>> MisTurnosAsync(string vista)
    {
        var respuesta = await _api.GetAsync<PaginaApi<TurnoApi>>($"api/v1/turnos?vista={vista}&page=1&pageSize=50");
        UltimoError = respuesta.Exito ? "" : respuesta.Mensaje;
        return respuesta.Valor?.Items.Select(ATurno).ToList() ?? new List<Turno>();
    }

    public static Turno ATurno(TurnoApi t) => new()
    {
        Id = t.Id,
        Estado = t.Estado,
        Inicio = t.Inicio,
        Fin = t.Fin,
        InicioAnterior = t.InicioAnterior,
        ClienteId = t.ClienteId,
        AnimalId = t.AnimalId,
        PrestacionId = t.PrestacionId,
        ProfesionalId = t.ProfesionalId,
        EsSobreturno = t.EsSobreturno,
        HoraLlegada = t.HoraLlegada,
        MotivoCancelacion = t.MotivoCancelacion,
        CanceladoPor = t.CanceladoPor,
        NombreCliente = t.Cliente,
        NombreAnimal = t.Animal,
        Especie = t.Especie,
        NombrePrestacion = t.Prestacion,
        NombreProfesional = t.Profesional,
        PuedeGestionarSegunApi = t.PuedeGestionar
    };
}
