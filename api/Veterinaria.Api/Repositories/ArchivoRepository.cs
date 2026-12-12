using Microsoft.EntityFrameworkCore;
using Veterinaria.Api.Data;
using Veterinaria.Api.Models;

namespace Veterinaria.Api.Repositories;

public class ArchivoRepository : IArchivoRepository
{
    private readonly AppDbContext _context;

    public ArchivoRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<bool> EsAnimalDeClienteAsync(int animalId, int cuentaId)
    {
        return await _context.Animales.AnyAsync(a => a.Id == animalId && a.Activo
            && a.Responsables.Any(r => r.CuentaId == cuentaId && r.Hasta == null));
    }

    public async Task<bool> LeyoHistoriaDesdeAsync(int cuentaId, int animalId, DateTime desde)
    {
        return await _context.LecturasHistoria.AnyAsync(l => l.CuentaId == cuentaId && l.AnimalId == animalId && l.Fecha >= desde);
    }

    public async Task<FotoAnimal?> ObtenerFotoAsync(int animalId)
    {
        return await _context.FotosAnimal.FirstOrDefaultAsync(f => f.AnimalId == animalId);
    }

    public async Task<Consulta?> ObtenerConsultaAsync(int consultaId)
    {
        return await _context.Consultas.AsNoTracking().FirstOrDefaultAsync(c => c.Id == consultaId);
    }

    // Proyección sin Contenido: no se traen los bytes para listar.
    private static IQueryable<AdjuntoConsulta> SinContenido(IQueryable<AdjuntoConsulta> consulta)
    {
        return consulta
            .OrderBy(a => a.FechaSubida)
            .ThenBy(a => a.Id)
            .Select(a => new AdjuntoConsulta
            {
                Id = a.Id,
                ConsultaId = a.ConsultaId,
                NombreArchivo = a.NombreArchivo,
                TipoContenido = a.TipoContenido,
                Tamano = a.Tamano,
                SubidoPorId = a.SubidoPorId,
                FechaSubida = a.FechaSubida
            });
    }

    public async Task<List<AdjuntoConsulta>> ObtenerAdjuntosDeConsultaAsync(int consultaId)
    {
        return await SinContenido(_context.AdjuntosConsulta.Where(a => a.ConsultaId == consultaId)).ToListAsync();
    }

    public async Task<List<AdjuntoConsulta>> ObtenerAdjuntosFirmadosDeAnimalAsync(int animalId)
    {
        return await SinContenido(_context.AdjuntosConsulta
            .Where(a => a.Consulta!.AnimalId == animalId && a.Consulta.Estado == "Firmada")).ToListAsync();
    }

    public async Task<AdjuntoConsulta?> ObtenerAdjuntoAsync(int adjuntoId)
    {
        return await _context.AdjuntosConsulta.Include(a => a.Consulta).FirstOrDefaultAsync(a => a.Id == adjuntoId);
    }

    public void Agregar(FotoAnimal foto) => _context.FotosAnimal.Add(foto);
    public void Agregar(AdjuntoConsulta adjunto) => _context.AdjuntosConsulta.Add(adjunto);
    public void Agregar(Auditoria auditoria) => _context.Auditorias.Add(auditoria);
    public void Quitar(FotoAnimal foto) => _context.FotosAnimal.Remove(foto);
    public void Quitar(AdjuntoConsulta adjunto) => _context.AdjuntosConsulta.Remove(adjunto);

    public async Task GuardarAsync()
    {
        await _context.SaveChangesAsync();
    }
}
