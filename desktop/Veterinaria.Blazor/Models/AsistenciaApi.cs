namespace Veterinaria.Blazor.Models;

// Copias de los DTO de asistencia de la API (api/Veterinaria.Api/DTOs/AsistenciaDtos.cs), tramo 9 de la sección C.

public class SolicitudAsistenciaApi
{
    public int Id { get; set; }
    public int ClienteId { get; set; }
    public string Cliente { get; set; } = "";
    public int? AnimalId { get; set; }
    public string Animal { get; set; } = "";
    public string Especie { get; set; } = "";
    public int Cantidad { get; set; }
    public string Sintomas { get; set; } = "";
    public string Modalidad { get; set; } = "";
    public string Direccion { get; set; } = "";
    public string Referencias { get; set; } = "";
    public bool UbicacionGps { get; set; }
    public int DistanciaKm { get; set; }
    public string TelefonoContacto { get; set; } = "";
    public string Canal { get; set; } = "";
    public string NivelCliente { get; set; } = "";
    public string Nivel { get; set; } = "";
    public string Estado { get; set; } = "";
    public DateTime FechaCreacion { get; set; }
    public int? VeterinarioId { get; set; }
    public string Veterinario { get; set; } = "";
    public DateTime? FechaAceptacion { get; set; }
    public int? EtaMinutos { get; set; }
    public decimal Costo { get; set; }
    public bool ReevaluacionPedida { get; set; }
    public string MotivoCoordinacion { get; set; } = "";
    public string MotivoCierre { get; set; } = "";
    public string Resultado { get; set; } = "";
    public bool ParaProximoDia { get; set; }
    public bool CompartiendoUbicacion { get; set; }
    public List<string> OfrecidaA { get; set; } = new();
    public int Version { get; set; }
    public List<EventoAsistenciaApi> Eventos { get; set; } = new();
    public string Mensaje { get; set; } = "";
}

public class EventoAsistenciaApi
{
    public long Id { get; set; }
    public DateTime Fecha { get; set; }
    public string Tipo { get; set; } = "";
    public string Texto { get; set; } = "";
    public string Autor { get; set; } = "";
    public string NivelAnterior { get; set; } = "";
    public string NivelNuevo { get; set; } = "";
}

public class VeterinarioElegibleApi
{
    public int CuentaId { get; set; }
    public string Nombre { get; set; } = "";
    public bool DeGuardia { get; set; }
}

public class ParametrosAsistenciaApi
{
    public int CoberturaKm { get; set; }
    public int MinutosEscaladoRojo { get; set; }
    public decimal TarifaBase { get; set; }
    public decimal TarifaKm { get; set; }
    public decimal TarifaAnimalExtra { get; set; }
}
