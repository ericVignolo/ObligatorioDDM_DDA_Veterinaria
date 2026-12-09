using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// Equipo público desde la API (sección C, tramo 2): GET /api/v1/profesionales y /profesionales/{id}.
// Hereda de ProfesionalService y se registra en su lugar (mismos ids que la semilla de la API).
// Las ausencias no son públicas en la API, así que la ficha pública no las muestra.
public class ProfesionalApiService : ProfesionalService
{
    private static readonly string[] Dias = { "Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado" };

    private readonly ApiCliente _api;

    public ProfesionalApiService(ApiCliente api)
    {
        _api = api;
    }

    public override async Task<List<Profesional>> ObtenerPublicosAsync()
    {
        var respuesta = await _api.GetAsync<PaginaApi<ProfesionalApi>>("api/v1/profesionales?page=1&pageSize=50");
        UltimoError = respuesta.Exito ? "" : respuesta.Mensaje;
        return respuesta.Valor?.Items.Select(AProfesional).ToList() ?? new List<Profesional>();
    }

    public override async Task<Profesional?> ObtenerPorIdAsync(int id)
    {
        var respuesta = await _api.GetAsync<ProfesionalApi>($"api/v1/profesionales/{id}");
        UltimoError = respuesta.Exito || respuesta.Estado == 404 ? "" : respuesta.Mensaje;
        return respuesta.Valor == null ? null : AProfesional(respuesta.Valor);
    }

    public static Profesional AProfesional(ProfesionalApi p)
    {
        var profesional = new Profesional
        {
            Id = p.Id,
            Nombre = p.Nombre,
            Especialidad = p.Especialidad,
            Descripcion = p.Descripcion,
            Especies = p.Especies.ToList(),
            PrestacionIds = p.Servicios.Select(s => s.Id).ToList(),
            Publicado = true
        };

        // El horario de la API ("Lunes", "09:00") se pasa a franjas, así DescribirJornada sigue sirviendo.
        foreach (var dia in p.Horario)
        {
            var indice = Array.IndexOf(Dias, dia.Dia);
            if (indice < 0)
            {
                continue;
            }

            profesional.Jornada.AddRange(Franjas((DayOfWeek)indice, dia.Jornadas));
            profesional.Descansos.AddRange(Franjas((DayOfWeek)indice, dia.Descansos));
        }

        return profesional;
    }

    private static IEnumerable<FranjaHoraria> Franjas(DayOfWeek dia, IEnumerable<TramoHorarioApi> tramos)
    {
        foreach (var t in tramos)
        {
            if (TimeOnly.TryParse(t.Desde, out var desde) && TimeOnly.TryParse(t.Hasta, out var hasta))
            {
                yield return new FranjaHoraria { Dia = dia, Inicio = desde, Fin = hasta };
            }
        }
    }
}
