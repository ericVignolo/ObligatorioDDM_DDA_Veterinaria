using System.Globalization;
using System.Security.Cryptography;
using Microsoft.AspNetCore.DataProtection;
using Veterinaria.Api.DTOs;
using Veterinaria.Api.Models;
using Veterinaria.Api.Repositories;

namespace Veterinaria.Api.Services;

// Foto del animal y adjuntos de consulta. Ver IArchivoService para las decisiones.
public class ArchivoService : IArchivoService
{
    public const int MaximoFoto = 5 * 1024 * 1024;
    public const int MaximoAdjunto = 10 * 1024 * 1024;
    public static readonly TimeSpan VigenciaEnlace = TimeSpan.FromMinutes(5);

    private static readonly string[] TiposFoto = { "image/jpeg", "image/png", "image/webp" };
    private static readonly string[] TiposAdjunto = { "image/jpeg", "image/png", "image/webp", "application/pdf" };

    private readonly IArchivoRepository _repository;
    private readonly TimeProvider _reloj;
    private readonly IDataProtector _protector;

    public ArchivoService(IArchivoRepository repository, TimeProvider reloj, IDataProtectionProvider proteccion)
    {
        _repository = repository;
        _reloj = reloj;
        _protector = proteccion.CreateProtector("Vitalia.Adjuntos.v1");
    }

    private DateTime Ahora => _reloj.GetLocalNow().DateTime;

    // ---------- Foto del animal ----------

    public async Task<Resultado<MensajeDto>> GuardarFotoAsync(int cuentaId, int animalId, byte[] contenido)
    {
        if (!await _repository.EsAnimalDeClienteAsync(animalId, cuentaId))
        {
            return AnimalNoEncontrado<MensajeDto>();
        }

        var error = Validar<MensajeDto>(contenido, MaximoFoto, TiposFoto, "La foto tiene que ser JPG, PNG o WebP.", out var tipo);
        if (error != null)
        {
            return error;
        }

        // Una foto por animal: si ya tenía, se reemplaza.
        var foto = await _repository.ObtenerFotoAsync(animalId);
        if (foto == null)
        {
            foto = new FotoAnimal { AnimalId = animalId };
            _repository.Agregar(foto);
        }

        foto.TipoContenido = tipo;
        foto.Tamano = contenido.Length;
        foto.Contenido = contenido;
        foto.FechaSubida = _reloj.GetUtcNow().UtcDateTime;
        await _repository.GuardarAsync();

        return Resultado<MensajeDto>.Ok(new MensajeDto { Mensaje = "Foto guardada." });
    }

    public async Task<Resultado<ArchivoDto>> ObtenerFotoAsync(int cuentaId, int animalId)
    {
        if (!await _repository.EsAnimalDeClienteAsync(animalId, cuentaId))
        {
            return AnimalNoEncontrado<ArchivoDto>();
        }

        var foto = await _repository.ObtenerFotoAsync(animalId);
        if (foto == null)
        {
            return Resultado<ArchivoDto>.Error(404, "SIN_FOTO", "Sin foto", "Este animal todavía no tiene foto.");
        }

        return Resultado<ArchivoDto>.Ok(new ArchivoDto
        {
            Contenido = foto.Contenido,
            TipoContenido = foto.TipoContenido,
            NombreArchivo = $"animal-{animalId}{Extension(foto.TipoContenido)}"
        });
    }

    public async Task<Resultado<MensajeDto>> QuitarFotoAsync(int cuentaId, int animalId)
    {
        if (!await _repository.EsAnimalDeClienteAsync(animalId, cuentaId))
        {
            return AnimalNoEncontrado<MensajeDto>();
        }

        var foto = await _repository.ObtenerFotoAsync(animalId);
        if (foto != null)
        {
            _repository.Quitar(foto);
            await _repository.GuardarAsync();
        }

        return Resultado<MensajeDto>.Ok(new MensajeDto { Mensaje = "Foto quitada." });
    }

    // ---------- Adjuntos: veterinario ----------

    public async Task<Resultado<AdjuntoReadDto>> AgregarAdjuntoAsync(int veterinarioId, int consultaId, string nombreArchivo, byte[] contenido)
    {
        var consulta = await _repository.ObtenerConsultaAsync(consultaId);
        if (consulta == null || consulta.AutorId != veterinarioId)
        {
            return ConsultaNoEncontrada<AdjuntoReadDto>();
        }

        // Se puede agregar en borrador y también después de firmar (estudios que llegan tarde).
        if (consulta.Estado != "Borrador" && consulta.Estado != "Firmada")
        {
            return Resultado<AdjuntoReadDto>.Error(409, "CONSULTA_NO_DISPONIBLE", "No se puede adjuntar",
                "Esta consulta no admite adjuntos.");
        }

        var error = Validar<AdjuntoReadDto>(contenido, MaximoAdjunto, TiposAdjunto,
            "El archivo tiene que ser JPG, PNG, WebP o PDF.", out var tipo);
        if (error != null)
        {
            return error;
        }

        var adjunto = new AdjuntoConsulta
        {
            ConsultaId = consultaId,
            NombreArchivo = LimpiarNombre(nombreArchivo, tipo),
            TipoContenido = tipo,
            Tamano = contenido.Length,
            Contenido = contenido,
            SubidoPorId = veterinarioId,
            FechaSubida = _reloj.GetUtcNow().UtcDateTime
        };
        _repository.Agregar(adjunto);
        _repository.Agregar(new Auditoria
        {
            Fecha = Ahora,
            CuentaId = veterinarioId,
            Rol = "Veterinario",
            Accion = consulta.Estado == "Firmada" ? "Adjunto agregado a consulta firmada" : "Adjunto agregado",
            Entidad = "Consulta",
            EntidadId = consultaId.ToString(CultureInfo.InvariantCulture),
            Origen = "API",
            Detalle = $"{adjunto.NombreArchivo} ({tipo}, {contenido.Length} bytes)."
        });
        await _repository.GuardarAsync();

        return new Resultado<AdjuntoReadDto> { Exito = true, Estado = 201, Valor = ADto(adjunto) };
    }

    public async Task<Resultado<List<AdjuntoReadDto>>> ListarAdjuntosAsync(int veterinarioId, int consultaId)
    {
        var consulta = await _repository.ObtenerConsultaAsync(consultaId);
        if (!await PuedeVerComoVeterinarioAsync(consulta, veterinarioId))
        {
            return ConsultaNoEncontrada<List<AdjuntoReadDto>>();
        }

        return Resultado<List<AdjuntoReadDto>>.Ok((await _repository.ObtenerAdjuntosDeConsultaAsync(consultaId)).Select(ADto).ToList());
    }

    public async Task<Resultado<ArchivoDto>> DescargarComoVeterinarioAsync(int veterinarioId, int adjuntoId)
    {
        var adjunto = await _repository.ObtenerAdjuntoAsync(adjuntoId);
        if (adjunto == null || !await PuedeVerComoVeterinarioAsync(adjunto.Consulta, veterinarioId))
        {
            return AdjuntoNoEncontrado<ArchivoDto>();
        }

        return Resultado<ArchivoDto>.Ok(AArchivo(adjunto));
    }

    public async Task<Resultado<MensajeDto>> QuitarAdjuntoAsync(int veterinarioId, int consultaId, int adjuntoId)
    {
        var adjunto = await _repository.ObtenerAdjuntoAsync(adjuntoId);
        if (adjunto == null || adjunto.ConsultaId != consultaId || adjunto.Consulta?.AutorId != veterinarioId)
        {
            return AdjuntoNoEncontrado<MensajeDto>();
        }

        // Lo firmado no se borra (RN-14): solo se quita mientras la consulta está en borrador.
        if (adjunto.Consulta!.Estado != "Borrador")
        {
            return Resultado<MensajeDto>.Error(409, "ADJUNTO_FIRMADO", "No se puede quitar",
                "La consulta ya está firmada: el adjunto queda en la historia.");
        }

        _repository.Quitar(adjunto);
        _repository.Agregar(new Auditoria
        {
            Fecha = Ahora,
            CuentaId = veterinarioId,
            Rol = "Veterinario",
            Accion = "Adjunto quitado",
            Entidad = "Consulta",
            EntidadId = consultaId.ToString(CultureInfo.InvariantCulture),
            Origen = "API",
            Detalle = adjunto.NombreArchivo
        });
        await _repository.GuardarAsync();

        return Resultado<MensajeDto>.Ok(new MensajeDto { Mensaje = "Adjunto quitado." });
    }

    // ---------- Adjuntos: cliente ----------

    public async Task<Resultado<List<AdjuntoReadDto>>> ListarAdjuntosDeAnimalAsync(int cuentaId, int animalId)
    {
        if (!await _repository.EsAnimalDeClienteAsync(animalId, cuentaId))
        {
            return AnimalNoEncontrado<List<AdjuntoReadDto>>();
        }

        // Solo los de consultas firmadas, como la historia (RN-12).
        return Resultado<List<AdjuntoReadDto>>.Ok((await _repository.ObtenerAdjuntosFirmadosDeAnimalAsync(animalId)).Select(ADto).ToList());
    }

    public async Task<Resultado<EnlaceAdjuntoDto>> CrearEnlaceAsync(int cuentaId, int animalId, int adjuntoId)
    {
        if (!await _repository.EsAnimalDeClienteAsync(animalId, cuentaId))
        {
            return AnimalNoEncontrado<EnlaceAdjuntoDto>();
        }

        var adjunto = await _repository.ObtenerAdjuntoAsync(adjuntoId);
        if (!VisibleParaCliente(adjunto, animalId))
        {
            return AdjuntoNoEncontrado<EnlaceAdjuntoDto>();
        }

        var venceUtc = _reloj.GetUtcNow().UtcDateTime.Add(VigenciaEnlace);
        var datos = string.Join('|', adjuntoId, animalId, cuentaId, venceUtc.Ticks.ToString(CultureInfo.InvariantCulture));
        var token = _protector.Protect(datos);

        return Resultado<EnlaceAdjuntoDto>.Ok(new EnlaceAdjuntoDto
        {
            Url = "/api/v1/archivos/descarga?t=" + Uri.EscapeDataString(token),
            Vence = Ahora.Add(VigenciaEnlace)
        });
    }

    public async Task<Resultado<ArchivoDto>> DescargarConEnlaceAsync(string token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return EnlaceNoValido();
        }

        string datos;
        try
        {
            datos = _protector.Unprotect(token);
        }
        catch (Exception ex) when (ex is CryptographicException or FormatException)
        {
            return EnlaceNoValido();
        }

        var partes = datos.Split('|');
        if (partes.Length != 4
            || !int.TryParse(partes[0], out var adjuntoId)
            || !int.TryParse(partes[1], out var animalId)
            || !int.TryParse(partes[2], out var cuentaId)
            || !long.TryParse(partes[3], NumberStyles.None, CultureInfo.InvariantCulture, out var ticks)
            || _reloj.GetUtcNow().UtcDateTime.Ticks > ticks)
        {
            return EnlaceNoValido();
        }

        // Se vuelve a comprobar al descargar: si en estos minutos se revocó la responsabilidad, no se entrega.
        if (!await _repository.EsAnimalDeClienteAsync(animalId, cuentaId))
        {
            return EnlaceNoValido();
        }

        var adjunto = await _repository.ObtenerAdjuntoAsync(adjuntoId);
        return VisibleParaCliente(adjunto, animalId) ? Resultado<ArchivoDto>.Ok(AArchivo(adjunto!)) : EnlaceNoValido();
    }

    // ---------- Reglas ----------

    // Reconoce el tipo por los primeros bytes, no por la extensión ni por lo que diga el navegador.
    public static string? DetectarTipo(byte[] contenido)
    {
        bool Empieza(int desde, params byte[] firma)
            => contenido.Length >= desde + firma.Length && contenido.AsSpan(desde, firma.Length).SequenceEqual(firma);

        if (Empieza(0, 0xFF, 0xD8, 0xFF)) return "image/jpeg";
        if (Empieza(0, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) return "image/png";
        if (Empieza(0, (byte)'R', (byte)'I', (byte)'F', (byte)'F') && Empieza(8, (byte)'W', (byte)'E', (byte)'B', (byte)'P')) return "image/webp";
        if (Empieza(0, (byte)'%', (byte)'P', (byte)'D', (byte)'F', (byte)'-')) return "application/pdf";
        return null;
    }

    private static Resultado<T>? Validar<T>(byte[] contenido, int maximo, string[] permitidos, string mensajeTipo, out string tipo)
    {
        tipo = "";
        if (contenido == null || contenido.Length == 0)
        {
            return Resultado<T>.Error(400, "ARCHIVO_VACIO", "Archivo vacío", "Elegí un archivo para subir.");
        }

        if (contenido.Length > maximo)
        {
            return Resultado<T>.Error(400, "ARCHIVO_GRANDE", "Archivo demasiado grande",
                $"El archivo puede pesar hasta {maximo / (1024 * 1024)} MB.");
        }

        var detectado = DetectarTipo(contenido);
        if (detectado == null || !permitidos.Contains(detectado))
        {
            return Resultado<T>.Error(400, "TIPO_NO_PERMITIDO", "Tipo de archivo no permitido", mensajeTipo);
        }

        tipo = detectado;
        return null;
    }

    // Nombre visible: sin carpetas ni caracteres de control, hasta 200 caracteres.
    public static string LimpiarNombre(string nombre, string tipo)
    {
        var limpio = (nombre ?? "").Replace('\\', '/');
        limpio = limpio[(limpio.LastIndexOf('/') + 1)..];
        limpio = new string(limpio.Where(c => !char.IsControl(c) && c != '"').ToArray()).Trim();
        if (limpio.Length == 0 || limpio.Trim('.').Length == 0)
        {
            limpio = "adjunto" + Extension(tipo);
        }

        return limpio.Length > 200 ? limpio[..200] : limpio;
    }

    private static string Extension(string tipo) => tipo switch
    {
        "image/jpeg" => ".jpg",
        "image/png" => ".png",
        "image/webp" => ".webp",
        "application/pdf" => ".pdf",
        _ => ""
    };

    // El autor ve los suyos en cualquier estado. Otro veterinario ve los de consultas firmadas solo si hoy
    // abrió la historia de ese animal, que ya exige caso activo o motivo auditado (P-RC-05, RN-40).
    private async Task<bool> PuedeVerComoVeterinarioAsync(Consulta? consulta, int veterinarioId)
    {
        if (consulta == null)
        {
            return false;
        }

        if (consulta.AutorId == veterinarioId)
        {
            return true;
        }

        return consulta.Estado == "Firmada"
            && await _repository.LeyoHistoriaDesdeAsync(veterinarioId, consulta.AnimalId, Ahora.Date);
    }

    private static bool VisibleParaCliente(AdjuntoConsulta? adjunto, int animalId)
        => adjunto?.Consulta != null && adjunto.Consulta.AnimalId == animalId && adjunto.Consulta.Estado == "Firmada";

    private static AdjuntoReadDto ADto(AdjuntoConsulta a) => new()
    {
        Id = a.Id,
        ConsultaId = a.ConsultaId,
        NombreArchivo = a.NombreArchivo,
        TipoContenido = a.TipoContenido,
        Tamano = a.Tamano,
        FechaSubida = a.FechaSubida
    };

    private static ArchivoDto AArchivo(AdjuntoConsulta a) => new()
    {
        Contenido = a.Contenido,
        TipoContenido = a.TipoContenido,
        NombreArchivo = a.NombreArchivo
    };

    private static Resultado<T> AnimalNoEncontrado<T>()
        => Resultado<T>.Error(404, "ANIMAL_NO_ENCONTRADO", "Animal no encontrado", "No encontramos ese animal entre los tuyos.");

    private static Resultado<T> ConsultaNoEncontrada<T>()
        => Resultado<T>.Error(404, "CONSULTA_NO_ENCONTRADA", "Consulta no encontrada", "No encontramos esa consulta.");

    private static Resultado<T> AdjuntoNoEncontrado<T>()
        => Resultado<T>.Error(404, "ADJUNTO_NO_ENCONTRADO", "Adjunto no encontrado", "No encontramos ese archivo.");

    private static Resultado<ArchivoDto> EnlaceNoValido()
        => Resultado<ArchivoDto>.Error(404, "ENLACE_NO_VALIDO", "Enlace no válido", "El enlace venció o no es válido. Volvé a abrir el archivo desde la app.");
}
