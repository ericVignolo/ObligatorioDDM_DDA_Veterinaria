namespace Veterinaria.Blazor.Models;

// Copias de los DTO de comunicaciones de la API (api/Veterinaria.Api/DTOs/ComunicacionDtos.cs), tramo 10 de la sección C.

public class ComunicacionApi
{
    public long Id { get; set; }
    public int TipoId { get; set; }
    public string Tipo { get; set; } = "";
    public string Asunto { get; set; } = "";
    public string Cuerpo { get; set; } = "";

    // "Correo" o "En la app".
    public string Canal { get; set; } = "";

    // "Pendiente", "Enviado", "Simulado" (sin servidor de correo) o "Fallido".
    public string Estado { get; set; } = "";
    public DateTime FechaCreacion { get; set; }
    public DateTime? FechaEnvio { get; set; }
    public bool Leida { get; set; }
    public int CuentaId { get; set; }
    public string Cliente { get; set; } = "";
    public string Destino { get; set; } = "";
    public int Intentos { get; set; }
    public string UltimoError { get; set; } = "";
    public long? ReenvioDeId { get; set; }
}

public class BandejaApi
{
    public List<ComunicacionApi> Items { get; set; } = new();
    public int TotalItems { get; set; }
    public int NoLeidas { get; set; }
}

public class PreferenciaApi
{
    public int TipoId { get; set; }
    public string Tipo { get; set; } = "";
    public string Descripcion { get; set; } = "";
    public bool Esencial { get; set; }
    public string Canal { get; set; } = "";
}

public class ColaProcesadaApi
{
    public int Intentados { get; set; }
    public int Enviados { get; set; }
    public int Simulados { get; set; }
    public int Fallidos { get; set; }
}

public class DifusionResultadoApi
{
    public int Generados { get; set; }
    public int Omitidos { get; set; }
    public string Mensaje { get; set; } = "";
}

public class AvisosGeneradosApi
{
    public int Generados { get; set; }
    public int YaExistian { get; set; }
    public int SinRecibir { get; set; }
}
