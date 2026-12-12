using Microsoft.EntityFrameworkCore;
using Veterinaria.Api.Data;
using Veterinaria.Api.Models;

namespace Veterinaria.Api.Repositories;

public class IndicadoresRepository : IIndicadoresRepository
{
    private readonly AppDbContext _context;

    public IndicadoresRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<List<Profesional>> ObtenerProfesionalesAsync()
    {
        return await _context.Profesionales.AsNoTracking()
            .Include(p => p.Franjas)
            .Include(p => p.Ausencias)
            .Where(p => p.Activo)
            .OrderBy(p => p.Nombre)
            .ToListAsync();
    }

    public async Task<bool> EsFeriadoAsync(DateTime fecha)
    {
        return await _context.DiasNoLaborables.AnyAsync(d => d.Fecha == fecha.Date);
    }

    public async Task<List<Turno>> ObtenerTurnosEntreAsync(DateTime desde, DateTime hasta)
    {
        return await _context.Turnos.AsNoTracking().Where(t => t.Inicio >= desde && t.Inicio < hasta).ToListAsync();
    }

    public async Task<List<(Pago Pago, string Servicio, bool Anulado)>> ObtenerPagosEntreAsync(DateTime desde, DateTime hasta)
    {
        var filas = await _context.Pagos.AsNoTracking()
            .Where(p => p.Fecha >= desde && p.Fecha < hasta)
            .Select(p => new
            {
                Pago = p,
                Servicio = p.Cargo!.Prestacion != null ? p.Cargo.Prestacion.Nombre : p.Cargo.Descripcion,
                Anulado = _context.NotasCredito.Any(n => n.PagoId == p.Id)
            })
            .ToListAsync();
        return filas.Select(f => (f.Pago, f.Servicio ?? "", f.Anulado)).ToList();
    }

    public async Task<List<Articulo>> ObtenerArticulosAsync()
    {
        return await _context.Articulos.AsNoTracking().Where(a => a.Activo).OrderBy(a => a.Nombre).ToListAsync();
    }

    public async Task<List<LoteProducto>> ObtenerLotesAsync()
    {
        return await _context.Lotes.AsNoTracking().ToListAsync();
    }

    public async Task<List<MovimientoStock>> ObtenerConsumosDesdeAsync(DateTime desde)
    {
        return await _context.MovimientosStock.AsNoTracking().Where(m => m.Tipo == "Consumo" && m.Fecha >= desde).ToListAsync();
    }
}
