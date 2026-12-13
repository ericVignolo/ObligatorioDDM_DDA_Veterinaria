using Veterinaria.Api.DTOs;

namespace Veterinaria.Api.Services;

// Foto del animal (RF-CLI-01) y adjuntos de consulta (RF-VET-03, RF-CLI-08, CU-CLI-05).
// Decisiones de Diego (2026-12-07): archivos en la base; foto JPG/PNG/WebP hasta 5 MB;
// adjuntos JPG/PNG/WebP/PDF hasta 10 MB; después de firmar se puede agregar pero no quitar;
// el enlace temporal del cliente dura 5 minutos.
public interface IArchivoService
{
    // --- Cliente: foto de su animal. 404 igual si no existe o no es suyo (RN-18). ---
    Task<Resultado<MensajeDto>> GuardarFotoAsync(int cuentaId, int animalId, byte[] contenido);
    Task<Resultado<ArchivoDto>> ObtenerFotoAsync(int cuentaId, int animalId);
    Task<Resultado<MensajeDto>> QuitarFotoAsync(int cuentaId, int animalId);

    // --- Veterinario: adjuntos de sus consultas ---
    Task<Resultado<AdjuntoReadDto>> AgregarAdjuntoAsync(int veterinarioId, int consultaId, string nombreArchivo, byte[] contenido);
    Task<Resultado<List<AdjuntoReadDto>>> ListarAdjuntosAsync(int veterinarioId, int consultaId);
    Task<Resultado<ArchivoDto>> DescargarComoVeterinarioAsync(int veterinarioId, int adjuntoId);
    Task<Resultado<MensajeDto>> QuitarAdjuntoAsync(int veterinarioId, int consultaId, int adjuntoId);

    // --- Cliente: adjuntos de las consultas firmadas de su animal ---
    Task<Resultado<List<AdjuntoReadDto>>> ListarAdjuntosDeAnimalAsync(int cuentaId, int animalId);
    Task<Resultado<EnlaceAdjuntoDto>> CrearEnlaceAsync(int cuentaId, int animalId, int adjuntoId);

    // Sin token: el enlace firmado es la autorización. 404 si es inválido o venció.
    Task<Resultado<ArchivoDto>> DescargarConEnlaceAsync(string token);
}
