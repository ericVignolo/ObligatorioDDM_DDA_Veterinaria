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

// Cliente para el turno por mostrador (Recepción).
public class ClienteMostrador
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Telefono { get; set; } = "";
    public int AusenciasRecientes { get; set; }
    public List<Animal> Animales { get; set; } = new();
}

public class ServiciosAnterioresAgenda
{
    public List<Turno> Servicios { get; set; } = new();
    public Turno? Ultimo { get; set; }
}

// Copias de los DTO de Recepción de la API.
public class ClienteBusquedaApi
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Correo { get; set; } = "";
    public string Telefono { get; set; } = "";
    public string Documento { get; set; } = "";
    public int AusenciasRecientes { get; set; }
    public List<AnimalResumenApi> Animales { get; set; } = new();
}

public class AnimalResumenApi
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Especie { get; set; } = "";
}

public class ServicioAnteriorApi
{
    public int TurnoId { get; set; }
    public DateTime Fecha { get; set; }
    public int PrestacionId { get; set; }
    public string Prestacion { get; set; } = "";
    public string Profesional { get; set; } = "";
}

public class ServiciosAnterioresApi
{
    public int AnimalId { get; set; }
    public string Animal { get; set; } = "";
    public List<ServicioAnteriorApi> Servicios { get; set; } = new();
    public ServicioAnteriorApi? UltimoDelMismoServicio { get; set; }
}
