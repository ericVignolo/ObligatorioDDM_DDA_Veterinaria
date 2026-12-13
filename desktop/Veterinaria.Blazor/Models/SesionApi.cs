namespace Veterinaria.Blazor.Models;

// Copias de los DTO de la API (api/Veterinaria.Api/DTOs/CuentaDtos.cs) para la sesión (sección C, C-032).

// Respuesta de POST /api/v1/sesiones y de /sesiones/refresco.
public class SesionApi
{
    public string TokenAcceso { get; set; } = "";
    public DateTime VenceTokenAcceso { get; set; }
    public string TokenRefresco { get; set; } = "";
    public DateTime VenceTokenRefresco { get; set; }
    public int CuentaId { get; set; }
    public string Nombre { get; set; } = "";
    public List<string> Roles { get; set; } = new();

    // La contraseña es correcta pero falta el código de la app autenticadora.
    public bool RequiereSegundoFactor { get; set; }

    // Administrador sin la verificación en dos pasos activa (RNF-SEG-04).
    public bool DebeConfigurarSegundoFactor { get; set; }
}

// Respuesta de GET /api/v1/cuentas/yo.
public class CuentaApi
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Apellido { get; set; } = "";
    public string Correo { get; set; } = "";
    public string Telefono { get; set; } = "";
    public string TipoDocumento { get; set; } = "";
    public string NumeroDocumento { get; set; } = "";
    public string Calle { get; set; } = "";
    public string NumeroPuerta { get; set; } = "";
    public string Apartamento { get; set; } = "";
    public string Localidad { get; set; } = "";
    public string Departamento { get; set; } = "";
    public string Referencias { get; set; } = "";
    public bool Verificada { get; set; }
    public List<string> Roles { get; set; } = new();
}

// Resultado de un pedido a la API: el valor, o el estado HTTP con el código y el mensaje en español
// (el «detail» de Problem Details).
public class RespuestaApi<T>
{
    public bool Exito { get; set; }
    public T? Valor { get; set; }
    public int Estado { get; set; }
    public string Codigo { get; set; } = "";
    public string Mensaje { get; set; } = "";
}

// Archivo bajado de la API (foto, adjunto).
public class ArchivoApi
{
    public byte[] Contenido { get; set; } = Array.Empty<byte>();
    public string Tipo { get; set; } = "";

    public string ComoDataUrl() => $"data:{Tipo};base64,{Convert.ToBase64String(Contenido)}";
}
