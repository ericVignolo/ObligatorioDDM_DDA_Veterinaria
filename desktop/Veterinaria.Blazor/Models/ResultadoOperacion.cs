namespace Veterinaria.Blazor.Models;

// Resultado simple de una operación del servicio: si salió bien y qué mostrar.
public class ResultadoOperacion
{
    public bool Exito { get; set; }
    public string Mensaje { get; set; } = "";

    // Código de error de la API (por ejemplo CUENTA_NO_VERIFICADA), para decidir qué mostrar. Vacío si salió bien.
    public string Codigo { get; set; } = "";
}
