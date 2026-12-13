using System.ComponentModel.DataAnnotations;

namespace Veterinaria.Blazor.Models;

// Copias de los DTO de administración y privacidad de la API (AdminDtos.cs, DerechosDtos.cs,
// InternacionDtos.cs y SaludDtos.cs), tramo 12 de la sección C.

public class ServicioAdminApi
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Descripcion { get; set; } = "";
    public decimal PrecioVigente { get; set; }
    public bool ReservableEnLinea { get; set; }
    public int DuracionMinutos { get; set; }
    public bool Publicado { get; set; }
    public bool RequiereConsentimiento { get; set; }
}

// Formulario de alta y edición de un servicio, con las mismas reglas que ServicioFormDto.
public class ServicioApiFormulario
{
    [Required(ErrorMessage = "Ingresá el nombre.")]
    [StringLength(120, MinimumLength = 3, ErrorMessage = "El nombre tiene que tener entre 3 y 120 caracteres.")]
    public string Nombre { get; set; } = "";

    [StringLength(500, ErrorMessage = "La descripción puede tener hasta 500 caracteres.")]
    public string Descripcion { get; set; } = "";

    [Range(0, 1000000, ErrorMessage = "El precio tiene que estar entre $ 1 y $ 1.000.000.")]
    public decimal Precio { get; set; }

    public bool ReservableEnLinea { get; set; }

    [Range(0, 480, ErrorMessage = "La duración puede ser de hasta 480 minutos.")]
    public int DuracionMinutos { get; set; }

    public bool Publicado { get; set; } = true;
    public bool RequiereConsentimiento { get; set; }
}

public class TarifaApi
{
    public int Id { get; set; }
    public int PrestacionId { get; set; }
    public decimal Precio { get; set; }
    public DateOnly VigenteDesde { get; set; }
    public bool Vigente { get; set; }
    public string RegistradoPor { get; set; } = "";
}

public class PersonalApi
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Apellido { get; set; } = "";
    public string Correo { get; set; } = "";
    public string Rol { get; set; } = "";
    public int? ProfesionalId { get; set; }
    public string Profesional { get; set; } = "";
    public bool Activa { get; set; }
}

// Alta de una cuenta del personal: la API pide apellido y una contraseña inicial.
public class PersonalApiFormulario
{
    [Required(ErrorMessage = "Ingresá el nombre.")]
    [StringLength(80, ErrorMessage = "El nombre puede tener hasta 80 caracteres.")]
    public string Nombre { get; set; } = "";

    [Required(ErrorMessage = "Ingresá el apellido.")]
    [StringLength(80, ErrorMessage = "El apellido puede tener hasta 80 caracteres.")]
    public string Apellido { get; set; } = "";

    [Required(ErrorMessage = "Ingresá el correo.")]
    [EmailAddress(ErrorMessage = "El correo no es válido.")]
    [StringLength(150, ErrorMessage = "El correo puede tener hasta 150 caracteres.")]
    public string Correo { get; set; } = "";

    [Required(ErrorMessage = "Elegí el rol.")]
    public string Rol { get; set; } = "";

    public int ProfesionalId { get; set; }

    [Required(ErrorMessage = "Ingresá una contraseña inicial.")]
    [StringLength(64, MinimumLength = 8, ErrorMessage = "La contraseña debe tener entre 8 y 64 caracteres.")]
    public string Contrasena { get; set; } = "";
}

public class AusenciaApi
{
    public int Id { get; set; }
    public int ProfesionalId { get; set; }
    public string Profesional { get; set; } = "";
    public DateOnly Desde { get; set; }
    public DateOnly Hasta { get; set; }
    public string Motivo { get; set; } = "";
}

public class FeriadoApi
{
    public int Id { get; set; }
    public DateOnly Fecha { get; set; }
    public string Motivo { get; set; } = "";
}

public class ParametroApi
{
    public string Clave { get; set; } = "";
    public string Valor { get; set; } = "";
    public string Descripcion { get; set; } = "";
    public int Minimo { get; set; }
    public int Maximo { get; set; }
}

public class AuditoriaApi
{
    public long Id { get; set; }
    public DateTime Fecha { get; set; }
    public string Persona { get; set; } = "";
    public string Rol { get; set; } = "";
    public string Accion { get; set; } = "";
    public string Entidad { get; set; } = "";
    public string EntidadId { get; set; } = "";
    public string Detalle { get; set; } = "";
}

public class OperacionApi
{
    public string Mensaje { get; set; } = "";
}

public class DocumentoConsentimientoApi
{
    public int Id { get; set; }
    public int PrestacionId { get; set; }
    public string Prestacion { get; set; } = "";
    public string Version { get; set; } = "";
    public string Titulo { get; set; } = "";
    public string Texto { get; set; } = "";
    public DateTime FechaVigencia { get; set; }
    public bool Vigente { get; set; }
}

public class SolicitudDerechoApi
{
    public int Id { get; set; }
    public int CuentaId { get; set; }
    public string Titular { get; set; } = "";
    public string Tipo { get; set; } = "";
    public string Estado { get; set; } = "";
    public DateTime Fecha { get; set; }
    public DateTime? FechaResolucion { get; set; }
    public string ResueltaPor { get; set; } = "";
    public string Detalle { get; set; } = "";
    public string Mensaje { get; set; } = "";
}

public class ObstaculosApi
{
    public bool SePuedeEliminar { get; set; }
    public List<string> Obstaculos { get; set; } = new();
}

// Horario semanal (RF-ADM-04). Dia: 0 = domingo … 6 = sábado; horas en HH:mm, como en la API.
public class FranjaApi
{
    public string Tipo { get; set; } = "Jornada";
    public int Dia { get; set; } = 1;
    public string Inicio { get; set; } = "";
    public string Fin { get; set; } = "";
}

public class JornadaApi
{
    public int ProfesionalId { get; set; }
    public string Profesional { get; set; } = "";
    public List<FranjaApi> Franjas { get; set; } = new();
}

// Una fila del editor de horario: las horas como TimeOnly para el control de hora.
public class FranjaEdicion
{
    public string Tipo { get; set; } = "Jornada";
    public int Dia { get; set; } = 1;
    public TimeOnly Inicio { get; set; } = new(9, 0);
    public TimeOnly Fin { get; set; } = new(13, 0);
}
