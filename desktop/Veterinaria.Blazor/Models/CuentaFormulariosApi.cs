namespace Veterinaria.Blazor.Models;

// Respuesta de la API cuando manda un código por correo (registro, reenvío, recuperación).
public class RespuestaCodigoApi
{
    public string Mensaje { get; set; } = "";

    // SOLO DESARROLLO: viene solo en Development, porque los correos todavía no se envían.
    public string? CodigoDesarrollo { get; set; }
}

public class MensajeApi
{
    public string Mensaje { get; set; } = "";
}
