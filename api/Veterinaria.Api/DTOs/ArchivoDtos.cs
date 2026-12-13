namespace Veterinaria.Api.DTOs;

// Datos de un adjunto de consulta, sin el contenido (RF-VET-03, RF-CLI-08).
public class AdjuntoReadDto
{
    public int Id { get; set; }
    public int ConsultaId { get; set; }
    public string NombreArchivo { get; set; } = "";
    public string TipoContenido { get; set; } = "";
    public int Tamano { get; set; }
    public DateTime FechaSubida { get; set; }
}

// Enlace temporal para que el cliente abra un adjunto sin mandar el token (CU-CLI-05, RNF-SEG-07).
public class EnlaceAdjuntoDto
{
    // Ruta relativa: /api/v1/archivos/descarga?t=…
    public string Url { get; set; } = "";
    public DateTime Vence { get; set; }
}

// Archivo para devolver: el Controller lo convierte en File(...).
public class ArchivoDto
{
    public byte[] Contenido { get; set; } = Array.Empty<byte>();
    public string TipoContenido { get; set; } = "";
    public string NombreArchivo { get; set; } = "";
}
