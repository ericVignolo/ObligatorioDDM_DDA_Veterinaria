namespace Veterinaria.Blazor.Services;

// Tokens de la sesión con la API (RNF-SEG-03). Uno por circuito de Blazor (AddScoped): cada pestaña tiene
// su propia sesión, y los tokens quedan en el servidor, nunca en el navegador.
public class TokensApi
{
    public string Acceso { get; private set; } = "";
    public string Refresco { get; private set; } = "";

    public bool Hay => Acceso != "";

    // Una sola renovación a la vez: si dos pedidos reciben 401 juntos, el segundo espera y usa el token nuevo.
    public SemaphoreSlim Candado { get; } = new(1, 1);

    // La renovación falló: la sesión terminó y hay que volver a ingresar.
    public event Action? Vencida;

    public void Guardar(string acceso, string refresco)
    {
        Acceso = acceso;
        Refresco = refresco;
    }

    public void Limpiar()
    {
        Acceso = "";
        Refresco = "";
    }

    public void AvisarVencida()
    {
        Limpiar();
        Vencida?.Invoke();
    }
}
