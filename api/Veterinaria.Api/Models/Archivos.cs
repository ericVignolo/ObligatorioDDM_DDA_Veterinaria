using System.ComponentModel.DataAnnotations;

namespace Veterinaria.Api.Models;

// Archivos guardados en la base (Diego, 2026-12-07): una sola copia de seguridad de MySQL cubre todo.
// Van en tablas aparte para que las consultas de animales y consultas no carguen los bytes.

// Foto de un animal (RF-CLI-01): una por animal (índice único en AnimalId). JPG, PNG o WebP, hasta 5 MB.
public class FotoAnimal
{
    public int Id { get; set; }

    public int AnimalId { get; set; }
    public Animal? Animal { get; set; }

    // Tipo MIME comprobado por el contenido real, no por la extensión.
    [MaxLength(30)] public string TipoContenido { get; set; } = "";
    public int Tamano { get; set; }
    public byte[] Contenido { get; set; } = Array.Empty<byte>();

    // UTC.
    public DateTime FechaSubida { get; set; }
}

// Archivo adjunto a una consulta (CU-CLI-05): estudios, radiografías, informes.
// El cliente lo descarga con un enlace temporal autorizado.
public class AdjuntoConsulta
{
    public int Id { get; set; }

    public int ConsultaId { get; set; }
    public Consulta? Consulta { get; set; }

    [MaxLength(200)] public string NombreArchivo { get; set; } = "";
    [MaxLength(100)] public string TipoContenido { get; set; } = "";
    public int Tamano { get; set; }
    public byte[] Contenido { get; set; } = Array.Empty<byte>();

    public int SubidoPorId { get; set; }
    public Cuenta? SubidoPor { get; set; }

    // UTC.
    public DateTime FechaSubida { get; set; }
}
