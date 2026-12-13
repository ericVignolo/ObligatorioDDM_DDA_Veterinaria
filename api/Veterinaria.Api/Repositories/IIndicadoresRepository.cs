using Veterinaria.Api.Models;

namespace Veterinaria.Api.Repositories;

// Lecturas para los indicadores (RF-ADM-07). Solo consulta: no modifica nada.
public interface IIndicadoresRepository
{
    Task<List<Profesional>> ObtenerProfesionalesAsync();
    Task<bool> EsFeriadoAsync(DateTime fecha);
    Task<List<Turno>> ObtenerTurnosEntreAsync(DateTime desde, DateTime hasta);
    Task<List<(Pago Pago, string Servicio, bool Anulado)>> ObtenerPagosEntreAsync(DateTime desde, DateTime hasta);
    Task<List<Articulo>> ObtenerArticulosAsync();
    Task<List<LoteProducto>> ObtenerLotesAsync();
    Task<List<MovimientoStock>> ObtenerConsumosDesdeAsync(DateTime desde);
}
