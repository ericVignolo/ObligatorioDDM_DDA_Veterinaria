namespace Veterinaria.Blazor.Models;

// Copias de los DTO de la consulta de la API (api/Veterinaria.Api/DTOs/ConsultaDtos.cs, SaludDtos.cs y
// ArchivoDtos.cs), tramo 6 de la sección C.

public class ConsultaApi
{
    public int Id { get; set; }
    public int? TurnoId { get; set; }
    public int AnimalId { get; set; }
    public string Animal { get; set; } = "";
    public string Especie { get; set; } = "";
    public string Prestacion { get; set; } = "";
    public string Profesional { get; set; } = "";
    public string Estado { get; set; } = "";
    public int Version { get; set; }
    public DateTime FechaInicio { get; set; }
    public DateTime? FechaFirma { get; set; }
    public string Motivo { get; set; } = "";
    public string Anamnesis { get; set; } = "";
    public string ExamenFisico { get; set; } = "";
    public decimal? TemperaturaC { get; set; }
    public int? FrecuenciaCardiaca { get; set; }
    public int? FrecuenciaRespiratoria { get; set; }
    public decimal? PesoKg { get; set; }
    public string Alergias { get; set; } = "";
    public string Diagnostico { get; set; } = "";
    public string TipoDiagnostico { get; set; } = "";
    public string Tratamiento { get; set; } = "";
    public string Indicaciones { get; set; } = "";
    public string AlergiaConfirmada { get; set; } = "";
    public List<string> AlergiasRegistradas { get; set; } = new();
    public List<InsumoApi> Insumos { get; set; } = new();
    public List<AplicacionApi> Vacunas { get; set; } = new();
    public List<EnmiendaApi> Enmiendas { get; set; } = new();
}

public class InsumoApi
{
    public int ArticuloId { get; set; }
    public string Articulo { get; set; } = "";
    public int Cantidad { get; set; }
    public string Unidad { get; set; } = "";
    public string Lotes { get; set; } = "";
}

public class AplicacionApi
{
    public int Id { get; set; }
    public string Producto { get; set; } = "";
    public string Tipo { get; set; } = "";
    public string Laboratorio { get; set; } = "";
    public string Lote { get; set; } = "";
    public DateOnly FechaAplicacion { get; set; }
    public DateOnly FechaRefuerzo { get; set; }
    public bool Adelantada { get; set; }
}

public class EnmiendaApi
{
    public int Id { get; set; }
    public DateTime Fecha { get; set; }
    public string Autor { get; set; } = "";
    public string Motivo { get; set; } = "";
    public string Texto { get; set; } = "";
}

public class FirmaApi
{
    public ConsultaApi Consulta { get; set; } = new();
    public int? CargoId { get; set; }
    public decimal Monto { get; set; }
    public string Mensaje { get; set; } = "";
}

public class HistoriaApi
{
    public int AnimalId { get; set; }
    public string Animal { get; set; } = "";
    public string Especie { get; set; } = "";
    public List<string> Alergias { get; set; } = new();
    public List<ConsultaApi> Consultas { get; set; } = new();
    public List<AplicacionApi> Vacunas { get; set; } = new();
}

public class InsumoDisponibleApi
{
    public int ArticuloId { get; set; }
    public string Nombre { get; set; } = "";
    public string Unidad { get; set; } = "";
    public int Disponible { get; set; }
}

public class ProductoDisponibleApi
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Tipo { get; set; } = "";
    public string Laboratorio { get; set; } = "";
    public int IntervaloRefuerzoDias { get; set; }
    public int Disponible { get; set; }
    public string LoteQueSeUsara { get; set; } = "";
}

public class AdjuntoApi
{
    public int Id { get; set; }
    public int ConsultaId { get; set; }
    public string NombreArchivo { get; set; } = "";
    public string TipoContenido { get; set; } = "";
    public int Tamano { get; set; }
    public DateTime FechaSubida { get; set; }
}

public class EnlaceAdjuntoApi
{
    public string Url { get; set; } = "";
    public DateTime Vence { get; set; }
}

// Consentimiento informado de un turno (A-025, RF-CLI-11, RN-10).
public class ConsentimientoEstadoApi
{
    public int TurnoId { get; set; }
    public string Animal { get; set; } = "";
    public string Prestacion { get; set; } = "";
    public DateTime Inicio { get; set; }

    // "No requiere", "Pendiente", "Firmado", "Rechazado" o "Versión nueva".
    public string Estado { get; set; } = "";
    public int? DocumentoId { get; set; }
    public string Version { get; set; } = "";
    public string Titulo { get; set; } = "";
    public string Texto { get; set; } = "";
    public string Mensaje { get; set; } = "";
}
