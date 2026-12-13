namespace Veterinaria.Blazor.Models;

// Copias de los DTO de internación de la API (api/Veterinaria.Api/DTOs/InternacionDtos.cs), tramo 8 de la sección C.

public class InternacionApi
{
    public int Id { get; set; }
    public int AnimalId { get; set; }
    public string Animal { get; set; } = "";
    public string Especie { get; set; } = "";
    public int ClienteId { get; set; }
    public string Cliente { get; set; } = "";

    // "Admitida", "Internado", "Alta" o "Anulada".
    public string Estado { get; set; } = "";
    public string Motivo { get; set; } = "";
    public string TelefonoContacto { get; set; } = "";
    public string Observaciones { get; set; } = "";
    public DateTime FechaAdmision { get; set; }
    public int? BoxId { get; set; }
    public string Box { get; set; } = "";
    public string PlanTerapeutico { get; set; } = "";
    public DateTime? FechaIngreso { get; set; }
    public string EvolucionFinal { get; set; } = "";
    public string IndicacionesDomicilio { get; set; } = "";
    public DateTime? FechaAlta { get; set; }
    public string MotivoAnulacion { get; set; } = "";
    public int Version { get; set; }
    public List<NovedadApi> Novedades { get; set; } = new();
    public string Mensaje { get; set; } = "";
}

public class NovedadApi
{
    public int Id { get; set; }
    public string Tipo { get; set; } = "";
    public string Texto { get; set; } = "";
    public bool Visible { get; set; }
    public int? RectificaId { get; set; }
    public DateTime Fecha { get; set; }
    public string Autor { get; set; } = "";
}

public class BoxApi
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Tipo { get; set; } = "";
    public bool Activo { get; set; }
    public bool Ocupado { get; set; }
    public int? InternacionId { get; set; }
    public string Animal { get; set; } = "";
}
