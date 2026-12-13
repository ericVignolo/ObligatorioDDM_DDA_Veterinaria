using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Datos de la clínica desde la API (sección C, tramo 2): GET /api/v1/clinica. Se leen una vez por pestaña.
// Si la API no responde se muestran los datos institucionales de siempre (son los mismos de la semilla),
// para que el pie y los textos legales no queden vacíos.
public class ClinicaApiService : ClinicaService
{
    private readonly ApiCliente _api;
    private Clinica? _leida;

    public ClinicaApiService(ApiCliente api)
    {
        _api = api;
    }

    public override async Task<Clinica> ObtenerAsync()
    {
        if (_leida != null)
        {
            return _leida;
        }

        var respuesta = await _api.GetAsync<Clinica>("api/v1/clinica");
        if (respuesta.Exito && respuesta.Valor != null)
        {
            _leida = respuesta.Valor;
            return _leida;
        }

        return Obtener();
    }
}
