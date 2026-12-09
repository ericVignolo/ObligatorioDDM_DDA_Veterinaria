using Veterinaria.Blazor.Models;

namespace Veterinaria.Blazor.Services;

// «Mis animales» con la API (sección C, tramo 4): GET/POST/PUT /api/v1/animales y la foto
// (PUT/GET/DELETE animales/{id}/foto). La API valida la responsabilidad (RN-18), el microchip único (RN-41)
// y el tipo real de la foto. Hereda de AnimalService y se registra en su lugar; las páginas de personal
// que todavía no se conectaron siguen con los métodos en memoria.
public class AnimalApiService : AnimalService
{
    private readonly ApiCliente _api;
    private readonly Dictionary<string, int> _especieIds = new();

    // Foto con la que se cargó cada animal, para saber al guardar si cambió o se quitó.
    private readonly Dictionary<int, string> _fotoCargada = new();

    public AnimalApiService(ApiCliente api)
    {
        _api = api;
    }

    public override bool PermiteEjemplos => false;

    public override int? IdDeEspecie(string nombre) => _especieIds.TryGetValue(nombre, out var id) ? id : null;

    public override async Task CargarEspeciesAsync()
    {
        if (_especieIds.Count > 0)
        {
            return;
        }

        var respuesta = await _api.GetAsync<List<EspecieApi>>("api/v1/especies");
        if (!respuesta.Exito || respuesta.Valor == null || respuesta.Valor.Count == 0)
        {
            return;
        }

        foreach (var especie in respuesta.Valor)
        {
            _especieIds[especie.Nombre] = especie.Id;
        }

        // El formulario usa la lista Especies: queda con las de la API, en su orden.
        Especies.Clear();
        Especies.AddRange(respuesta.Valor.Select(e => e.Nombre));
    }

    public override async Task<List<Animal>> ObtenerDeAsync(int cuentaId)
    {
        var respuesta = await _api.GetAsync<PaginaApi<AnimalApi>>("api/v1/animales?page=1&pageSize=50");
        UltimoError = respuesta.Exito ? "" : respuesta.Mensaje;
        var animales = new List<Animal>();
        foreach (var a in respuesta.Valor?.Items ?? new List<AnimalApi>())
        {
            animales.Add(await AAnimalAsync(a, cuentaId));
        }

        return animales;
    }

    public override async Task<Animal?> ObtenerPorIdAsync(int id, int cuentaId)
    {
        var respuesta = await _api.GetAsync<AnimalApi>($"api/v1/animales/{id}");

        // 404 = no existe o no es tuyo (RN-18): no es un error de conexión.
        UltimoError = respuesta.Exito || respuesta.Estado == 404 ? "" : respuesta.Mensaje;
        return respuesta.Valor == null ? null : await AAnimalAsync(respuesta.Valor, cuentaId);
    }

    public override async Task<ResultadoOperacion> CrearAsync(AnimalFormulario datos, int cuentaId)
    {
        await CargarEspeciesAsync();
        var respuesta = await _api.PostAsync<AnimalApi>("api/v1/animales", Cuerpo(datos));
        if (!respuesta.Exito || respuesta.Valor == null)
        {
            return new ResultadoOperacion { Exito = false, Codigo = respuesta.Codigo, Mensaje = respuesta.Mensaje };
        }

        var mensaje = $"{respuesta.Valor.Nombre} quedó registrado.";
        if (EsFotoNueva(datos.Foto))
        {
            mensaje += await SubirFotoAsync(respuesta.Valor.Id, datos.Foto);
        }

        return new ResultadoOperacion { Exito = true, Mensaje = mensaje };
    }

    public override async Task<ResultadoOperacion> EditarAsync(int id, AnimalFormulario datos, int cuentaId)
    {
        await CargarEspeciesAsync();
        var respuesta = await _api.PutAsync<AnimalApi>($"api/v1/animales/{id}", Cuerpo(datos));
        if (!respuesta.Exito)
        {
            return new ResultadoOperacion { Exito = false, Codigo = respuesta.Codigo, Mensaje = respuesta.Mensaje };
        }

        var mensaje = "Los cambios quedaron guardados.";
        var anterior = _fotoCargada.GetValueOrDefault(id, "");
        if (string.IsNullOrEmpty(datos.Foto) && anterior != "")
        {
            var quitada = await _api.DeleteAsync<MensajeApi>($"api/v1/animales/{id}/foto");
            mensaje += quitada.Exito ? "" : $" La foto no se pudo quitar: {quitada.Mensaje}";
        }
        else if (EsFotoNueva(datos.Foto) && datos.Foto != anterior)
        {
            mensaje += await SubirFotoAsync(id, datos.Foto);
        }

        return new ResultadoOperacion { Exito = true, Mensaje = mensaje };
    }

    private object Cuerpo(AnimalFormulario d) => new
    {
        nombre = d.Nombre,
        especieId = _especieIds.GetValueOrDefault(d.Especie, 0),
        raza = d.Raza ?? "",
        sexo = d.Sexo,
        fechaNacimiento = d.FechaNacimiento,
        microchip = d.Microchip ?? "",
        caravana = d.Caravana ?? "",
        esGrupo = d.EsGrupo,
        cantidadGrupo = d.EsGrupo ? d.CantidadGrupo : null,
        senasParticulares = d.SenasParticulares ?? "",
        antecedentes = d.Antecedentes ?? ""
    };

    private static bool EsFotoNueva(string foto) => foto.StartsWith("data:", StringComparison.Ordinal);

    // Devuelve un texto para agregar al mensaje si la foto no se pudo subir (el animal ya quedó guardado).
    private async Task<string> SubirFotoAsync(int animalId, string dataUrl)
    {
        var (bytes, tipo) = LeerDataUrl(dataUrl);
        if (bytes.Length == 0)
        {
            return " La foto no se pudo leer.";
        }

        var extension = tipo switch { "image/png" => ".png", "image/webp" => ".webp", _ => ".jpg" };
        var subida = await _api.EnviarArchivoAsync<MensajeApi>(HttpMethod.Put, $"api/v1/animales/{animalId}/foto", bytes, "foto" + extension, tipo);
        if (!subida.Exito)
        {
            return $" La foto no se guardó: {subida.Mensaje}";
        }

        _fotoCargada[animalId] = dataUrl;
        return "";
    }

    public static (byte[] Bytes, string Tipo) LeerDataUrl(string dataUrl)
    {
        // data:image/jpeg;base64,XXXX
        var coma = dataUrl.IndexOf(',');
        if (!dataUrl.StartsWith("data:", StringComparison.Ordinal) || coma < 0)
        {
            return (Array.Empty<byte>(), "");
        }

        var tipo = dataUrl[5..coma].Replace(";base64", "");
        try
        {
            return (Convert.FromBase64String(dataUrl[(coma + 1)..]), tipo);
        }
        catch (FormatException)
        {
            return (Array.Empty<byte>(), "");
        }
    }

    private async Task<Animal> AAnimalAsync(AnimalApi a, int cuentaId)
    {
        var foto = "";
        if (a.TieneFoto)
        {
            var archivo = await _api.GetArchivoAsync($"api/v1/animales/{a.Id}/foto");
            foto = archivo.Exito && archivo.Valor != null ? archivo.Valor.ComoDataUrl() : "";
        }

        _fotoCargada[a.Id] = foto;
        return new Animal
        {
            Id = a.Id,
            ResponsableId = cuentaId,
            Nombre = a.Nombre,
            Especie = a.Especie,
            Raza = a.Raza,
            Sexo = a.Sexo,
            FechaNacimiento = a.FechaNacimiento,
            Microchip = a.Microchip,
            Caravana = a.Caravana,
            EsGrupo = a.EsGrupo,
            CantidadGrupo = a.CantidadGrupo,
            SenasParticulares = a.SenasParticulares,
            Antecedentes = a.Antecedentes,
            Foto = foto,
            FechaAlta = a.FechaAlta
        };
    }
}
