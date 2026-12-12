namespace Veterinaria.Blazor.Models;

// Copias de los DTO públicos de la API (catálogo, profesionales y clínica) para el tramo 2 de la sección C.

public class PaginaApi<T>
{
    public List<T> Items { get; set; } = new();
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalItems { get; set; }
}

public class ServicioApi
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Descripcion { get; set; } = "";
    public bool ReservableEnLinea { get; set; }
    public int DuracionMinutos { get; set; }
    public PrecioReferenciaApi PrecioReferencia { get; set; } = new();
}

public class PrecioReferenciaApi
{
    public decimal Importe { get; set; }
    public string Moneda { get; set; } = "UYU";
}

public class ProfesionalApi
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Especialidad { get; set; } = "";
    public string Descripcion { get; set; } = "";
    public List<string> Especies { get; set; } = new();
    public List<ServicioResumenApi> Servicios { get; set; } = new();

    // Solo en el detalle (GET profesionales/{id}).
    public List<DiaHorarioApi> Horario { get; set; } = new();
}

public class ServicioResumenApi
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
}

public class DiaHorarioApi
{
    // "Lunes", "Martes"…
    public string Dia { get; set; } = "";
    public List<TramoHorarioApi> Jornadas { get; set; } = new();
    public List<TramoHorarioApi> Descansos { get; set; } = new();
}

public class TramoHorarioApi
{
    // "09:00"
    public string Desde { get; set; } = "";
    public string Hasta { get; set; } = "";
}
