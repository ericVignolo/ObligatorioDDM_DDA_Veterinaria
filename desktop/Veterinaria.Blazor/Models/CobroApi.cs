namespace Veterinaria.Blazor.Models;

// Copias de los DTO de cobro de la API (sección C, tramo 7). La API calcula lo cobrado, el saldo y el estado.

public class CargoApi
{
    public int Id { get; set; }
    public int ClienteId { get; set; }
    public string Cliente { get; set; } = "";
    public int? AnimalId { get; set; }
    public string Animal { get; set; } = "";
    public int? TurnoId { get; set; }
    public int? ConsultaId { get; set; }
    public string Descripcion { get; set; } = "";
    public decimal Monto { get; set; }
    public decimal Pagado { get; set; }
    public decimal Saldo { get; set; }
    public string Estado { get; set; } = "";
    public DateTime Fecha { get; set; }
    public bool EsSena { get; set; }
    public List<PagoApi> Pagos { get; set; } = new();
}

public class PagoApi
{
    public int Id { get; set; }
    public string Numero { get; set; } = "";
    public int CargoId { get; set; }
    public string Descripcion { get; set; } = "";
    public string Cliente { get; set; } = "";
    public decimal Monto { get; set; }
    public string Medio { get; set; } = "";
    public string Referencia { get; set; } = "";
    public DateTime Fecha { get; set; }
    public string CobradoPor { get; set; } = "";
    public bool Anulado { get; set; }

    // Número de la nota de crédito que lo anuló, si la hay.
    public string NotaCredito { get; set; } = "";
}

public class NotaCreditoApi
{
    public int Id { get; set; }
    public string Numero { get; set; } = "";
    public int PagoId { get; set; }
    public string Comprobante { get; set; } = "";
    public decimal Monto { get; set; }
    public string Motivo { get; set; } = "";
    public DateTime Fecha { get; set; }
    public string EmitidaPor { get; set; } = "";
}

public class CobroRegistradoApi
{
    public PagoApi Pago { get; set; } = new();
    public CargoApi Cargo { get; set; } = new();
    public string Mensaje { get; set; } = "";
}

public class AnulacionRegistradaApi
{
    public NotaCreditoApi Nota { get; set; } = new();
    public string Mensaje { get; set; } = "";
}

public class ResumenCajaApi
{
    public DateOnly Fecha { get; set; }
    public decimal CobradoEnElDia { get; set; }
    public int Comprobantes { get; set; }
    public decimal TotalPendiente { get; set; }
}

public class DeudaClienteApi
{
    public int ClienteId { get; set; }
    public decimal DeudaVencida { get; set; }
    public string Aviso { get; set; } = "";
}

// Alerta sanitaria del cliente (RF-CLI-07): GET /api/v1/alertas-sanitarias y /animales/{id}/carnet.
public class ItemCarnetApi
{
    public int AplicacionId { get; set; }
    public int AnimalId { get; set; }
    public string Animal { get; set; } = "";
    public string Producto { get; set; } = "";
    public string Tipo { get; set; } = "";
    public string Laboratorio { get; set; } = "";
    public string Lote { get; set; } = "";
    public DateOnly FechaAplicacion { get; set; }
    public DateOnly FechaRefuerzo { get; set; }
    public string Estado { get; set; } = "";
    public int DiasParaRefuerzo { get; set; }
}

// Respuesta del envío del comprobante al cliente (RF-REC-07).
public class ComunicacionEnviadaApi
{
    public long Id { get; set; }
    public string Canal { get; set; } = "";
    public string Estado { get; set; } = "";
}
