namespace Veterinaria.Blazor.Models;

// Copias de los DTO de animales de la API (api/Veterinaria.Api/DTOs/AnimalDtos.cs), tramo 4 de la sección C.

public class AnimalApi
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public int EspecieId { get; set; }
    public string Especie { get; set; } = "";
    public string Raza { get; set; } = "";
    public string Sexo { get; set; } = "";
    public DateOnly? FechaNacimiento { get; set; }
    public string Microchip { get; set; } = "";
    public string Caravana { get; set; } = "";
    public bool EsGrupo { get; set; }
    public int? CantidadGrupo { get; set; }
    public string SenasParticulares { get; set; } = "";
    public string Antecedentes { get; set; } = "";
    public DateTime FechaAlta { get; set; }
    public bool TieneFoto { get; set; }
}

public class EspecieApi
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
}
