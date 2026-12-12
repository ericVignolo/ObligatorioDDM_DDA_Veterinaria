namespace Veterinaria.Api.DTOs;

// Indicadores de gestión del Administrador (RF-ADM-07), calculados con los datos de la base.

public class IndicadoresDto
{
    public DateOnly Dia { get; set; }
    public DateOnly Desde { get; set; }
    public DateOnly Hasta { get; set; }
    public List<OcupacionProfesionalDto> Ocupacion { get; set; } = new();
    public List<IngresoServicioDto> Ingresos { get; set; } = new();
    public ResumenAusenciasDto Ausencias { get; set; } = new();
    public List<RotacionArticuloDto> Rotacion { get; set; } = new();
}

// Minutos con turnos (activos o atendidos) sobre los minutos de atención del día.
public class OcupacionProfesionalDto
{
    public string Profesional { get; set; } = "";
    public int MinutosOcupados { get; set; }
    public int MinutosDisponibles { get; set; }
    public int Porcentaje { get; set; }
}

// Lo cobrado por servicio, sin los comprobantes anulados con nota de crédito.
public class IngresoServicioDto
{
    public string Servicio { get; set; } = "";
    public int Cobros { get; set; }
    public decimal Total { get; set; }
}

public class ResumenAusenciasDto
{
    public int Turnos { get; set; }
    public int Atendidos { get; set; }
    public int Ausentes { get; set; }
    public int Cancelados { get; set; }
    public int PorcentajeAusencias { get; set; }
}

// Consumo en las consultas de los últimos 30 días y para cuántos días alcanza el stock a ese ritmo.
public class RotacionArticuloDto
{
    public string Articulo { get; set; } = "";
    public string Unidad { get; set; } = "";
    public int Consumo { get; set; }
    public int Stock { get; set; }
    public int? DiasCobertura { get; set; }
}
