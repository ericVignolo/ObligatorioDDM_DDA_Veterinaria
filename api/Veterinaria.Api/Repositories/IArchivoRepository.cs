using Veterinaria.Api.Models;

namespace Veterinaria.Api.Repositories;

// Foto del animal y adjuntos de consulta, guardados en la base (migración Archivos, 2026-12-07).
public interface IArchivoRepository
{
    // Animal activo con una responsabilidad vigente de la cuenta (RN-18).
    Task<bool> EsAnimalDeClienteAsync(int animalId, int cuentaId);

    // P-RC-05: el veterinario abrió hoy la historia del animal (con caso activo o con motivo auditado).
    Task<bool> LeyoHistoriaDesdeAsync(int cuentaId, int animalId, DateTime desde);

    // Seguida por EF, con el contenido. Null si el animal no tiene foto.
    Task<FotoAnimal?> ObtenerFotoAsync(int animalId);

    // Sin seguimiento ni contenido.
    Task<Consulta?> ObtenerConsultaAsync(int consultaId);

    // Listas sin el contenido (solo los datos), ordenadas por fecha de subida.
    Task<List<AdjuntoConsulta>> ObtenerAdjuntosDeConsultaAsync(int consultaId);
    Task<List<AdjuntoConsulta>> ObtenerAdjuntosFirmadosDeAnimalAsync(int animalId);

    // Seguido por EF, con el contenido y la consulta.
    Task<AdjuntoConsulta?> ObtenerAdjuntoAsync(int adjuntoId);

    void Agregar(FotoAnimal foto);
    void Agregar(AdjuntoConsulta adjunto);
    void Agregar(Auditoria auditoria);
    void Quitar(FotoAnimal foto);
    void Quitar(AdjuntoConsulta adjunto);

    Task GuardarAsync();
}
