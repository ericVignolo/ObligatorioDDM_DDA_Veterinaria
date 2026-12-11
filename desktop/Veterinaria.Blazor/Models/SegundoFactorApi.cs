namespace Veterinaria.Blazor.Models;

// Verificación en dos pasos (RNF-SEG-04): copias de los DTO de /api/v1/cuentas/yo/segundo-factor.

public class EstadoSegundoFactorApi
{
    public bool Activo { get; set; }
    public bool Obligatorio { get; set; }
}

public class ConfiguracionSegundoFactorApi
{
    public string Secreto { get; set; } = "";
    public string Enlace { get; set; } = "";
    public string Mensaje { get; set; } = "";
}

public class MensajeApi
{
    public string Mensaje { get; set; } = "";
}
