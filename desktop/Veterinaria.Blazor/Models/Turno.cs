namespace Veterinaria.Blazor.Models;

// Turno reservado (A-015, CU-CLI-02). En la sección C lo crea la API dentro de una transacción (DT-BD-02).
public class Turno
{
    public int Id { get; set; }
    public int ClienteId { get; set; }
    public int AnimalId { get; set; }
    public int PrestacionId { get; set; }
    public int ProfesionalId { get; set; }
    public DateTime Inicio { get; set; }
    public DateTime Fin { get; set; }

    // Confirmado, En espera, En curso, Finalizado, Ausente o Cancelado (FLUJO_RESERVA_CONSULTA §4.1, A-018).
    public string Estado { get; set; } = "Confirmado";

    public DateTime FechaCreacion { get; set; }

    // Cancelación (A-016): motivo opcional y cuándo se canceló.
    public string MotivoCancelacion { get; set; } = "";
    public DateTime? FechaCancelacion { get; set; }

    // Quién canceló: «Cliente» o «Recepción» (A-017).
    public string CanceladoPor { get; set; } = "";

    // Hora real de llegada que registra Recepción (Confirmado → En espera).
    public DateTime? HoraLlegada { get; set; }

    // Reprogramación (A-016): el turno conserva su número y se guarda el horario anterior.
    public DateTime? InicioAnterior { get; set; }

    // RN-09: sobreturno dado por Recepción o el Administrador fuera de los horarios libres, con su motivo.
    public bool EsSobreturno { get; set; }
    public string MotivoSobreturno { get; set; } = "";

    // Quién lo dio en el mostrador; vacío si lo reservó el cliente.
    public string CreadoPor { get; set; } = "";

    // Sección C (tramo 5): con la API el turno llega con los nombres y con «se puede gestionar» ya calculado.
    // En memoria quedan vacíos y las páginas los buscan en los servicios.
    public string NombreCliente { get; set; } = "";
    public string NombreAnimal { get; set; } = "";
    public string Especie { get; set; } = "";
    public string NombrePrestacion { get; set; } = "";
    public string NombreProfesional { get; set; } = "";
    public bool? PuedeGestionarSegunApi { get; set; }
}
