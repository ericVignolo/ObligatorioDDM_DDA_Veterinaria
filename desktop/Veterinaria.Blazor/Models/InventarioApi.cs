namespace Veterinaria.Blazor.Models;

// Copias de los DTO de inventario de la API (api/Veterinaria.Api/DTOs/SaludDtos.cs), tramo 11 de la sección C.

public class ArticuloStockApi
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Tipo { get; set; } = "";
    public string Unidad { get; set; } = "";
    public int StockMinimo { get; set; }
    public int Stock { get; set; }
    public int Disponible { get; set; }
    public bool BajoMinimo { get; set; }
    public int LotesProximosAVencer { get; set; }
}

public class LoteApi
{
    public int Id { get; set; }
    public int ArticuloId { get; set; }
    public string Numero { get; set; } = "";
    public DateOnly Vencimiento { get; set; }
    public int Cantidad { get; set; }
    public int Apartado { get; set; }
    public int Disponible { get; set; }
    public bool Inhabilitado { get; set; }
    public bool Vencido { get; set; }
}

public class MovimientoApi
{
    public long Id { get; set; }
    public int ArticuloId { get; set; }
    public string Articulo { get; set; } = "";
    public string Lote { get; set; } = "";
    public string Tipo { get; set; } = "";
    public int Cantidad { get; set; }
    public string Origen { get; set; } = "";
    public string Motivo { get; set; } = "";
    public DateTime Fecha { get; set; }
    public string Persona { get; set; } = "";
}

public class AlertaStockApi
{
    public int Id { get; set; }
    public int ArticuloId { get; set; }
    public string Articulo { get; set; } = "";
    public int StockQueQuedo { get; set; }
    public int StockMinimo { get; set; }
    public string Origen { get; set; } = "";
    public DateTime Fecha { get; set; }
    public bool Atendida { get; set; }
}
