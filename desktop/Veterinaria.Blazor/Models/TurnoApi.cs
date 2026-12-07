namespace Veterinaria.Blazor.Models;

// Copias de los DTO de turnos de la API (api/Veterinaria.Api/DTOs/TurnoDtos.cs), tramo 5 de la sección C.

public class TurnoApi
{
    public int Id { get; set; }
    public string Estado { get; set; } = "";
    public DateTime Inicio { get; set; }
    public DateTime Fin { get; set; }
    public DateTime? InicioAnterior { get; set; }
    public int ClienteId { get; set; }
    public string Cliente { get; set; } = "";
    public int AnimalId { get; set; }
    public string Animal { get; set; } = "";
    public string Especie { get; set; } = "";
    public int PrestacionId { get; set; }
    public string Prestacion { get; set; } = "";
    public int ProfesionalId { get; set; }
    public string Profesional { get; set; } = "";
    public bool EsSobreturno { get; set; }
    public DateTime? HoraLlegada { get; set; }
    public string MotivoCancelacion { get; set; } = "";
    public string CanceladoPor { get; set; } = "";
    public bool PuedeGestionar { get; set; }
}

// Horarios libres de un día y, si no hay, el primer día con horarios (RF-CLI-04).
public class DisponibilidadAgenda
{
    public DateOnly Fecha { get; set; }
    public List<DateTime> Horarios { get; set; } = new();
    public DateOnly? ProximoDiaConHorarios { get; set; }
    public string AvisoAusencias { get; set; } = "";
}

// Resultado de reservar: el mensaje y el turno creado.
public class ResultadoTurno : ResultadoOperacion
{
    public Turno? Turno { get; set; }
}
