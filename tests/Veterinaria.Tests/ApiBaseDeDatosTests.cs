using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;
using MySql.EntityFrameworkCore.Extensions;
using Veterinaria.Api.Data;

namespace Veterinaria.Tests;

// API — modelo de la base (migraciones Inicial, ModulosClinicos, Sesiones, SegundoFactor y Archivos). No se conecta a MySQL:
// arma el modelo de EF Core con el proveedor de Oracle y genera el script CREATE, como haría Update-Database.
// Si una relación, un índice o un dato de la semilla está mal, falla acá y no en la PC de quien migra.
public class ApiBaseDeDatosTests
{
    private static AppDbContext Contexto()
    {
        var opciones = new DbContextOptionsBuilder<AppDbContext>()
            .UseMySQL("server=localhost;port=3306;database=vitalia_prueba;user=root;password=sin_uso")
            .Options;
        return new AppDbContext(opciones);
    }

    [Fact]
    public void El_modelo_tiene_las_54_tablas()
    {
        using var db = Contexto();

        var tablas = db.Model.GetEntityTypes().Select(e => e.GetTableName()).Distinct().ToList();

        Assert.Equal(54, tablas.Count);
        foreach (var tabla in new[] { "Consultas", "Enmiendas", "Lotes", "MovimientosStock", "AplicacionesSanitarias", "Cargos", "Pagos", "NotasCredito", "Internaciones", "SolicitudesAsistencia", "Comunicaciones", "Numeradores", "SesionesRefresco", "FotosAnimal", "AdjuntosConsulta" })
        {
            Assert.Contains(tabla, tablas);
        }
    }

    [Fact]
    public void Se_genera_el_script_de_MySQL_con_restricciones()
    {
        using var db = Contexto();

        var script = db.Database.GenerateCreateScript();

        Assert.Contains("CREATE TABLE `Consultas`", script);
        Assert.Contains("CK_Lotes_CantidadNoNegativa", script); // RN-26
        Assert.Contains("CK_Pagos_MontoPositivo", script);
        Assert.Contains("IX_Cargos_ConsultaId", script);        // RN-32
        Assert.Contains("IX_Animales_Microchip", script);       // RN-41
    }

    [Fact]
    public void Las_migraciones_estan_al_dia_con_el_modelo()
    {
        // Si alguien cambia Models/ o AppDbContext y se olvida de Add-Migration, esto falla en el CI.
        using var db = Contexto();

        Assert.False(db.Database.HasPendingModelChanges(),
            "El modelo cambió y falta una migración: correr Add-Migration <Nombre> en la API y subir la carpeta Migrations.");
    }

    [Fact]
    public void No_hay_borrado_en_cascada()
    {
        using var db = Contexto();

        var cascadas = db.Model.GetEntityTypes()
            .SelectMany(e => e.GetForeignKeys())
            .Where(f => f.DeleteBehavior == DeleteBehavior.Cascade)
            .Select(f => $"{f.DeclaringEntityType.ClrType.Name}.{string.Join(",", f.Properties.Select(p => p.Name))}")
            .ToList();

        Assert.Empty(cascadas);
    }

    [Fact]
    public void A04_el_documento_es_opcional_y_unico()
    {
        // Diego, 2026-12-07: sin documento queda NULL; MySQL admite varios NULL en un índice único.
        using var db = Contexto();
        // La semilla solo está en el modelo de diseño (el de ejecución no la guarda).
        var cuenta = db.GetService<IDesignTimeModel>().Model.FindEntityType(typeof(Veterinaria.Api.Models.Cuenta))!;

        Assert.True(cuenta.FindProperty("TipoDocumento")!.IsNullable);
        Assert.True(cuenta.FindProperty("NumeroDocumento")!.IsNullable);
        var indice = cuenta.GetIndexes().Single(i => i.Properties.Select(p => p.Name).SequenceEqual(new[] { "TipoDocumento", "NumeroDocumento" }));
        Assert.True(indice.IsUnique);

        // El personal de la semilla no tiene documento: NULL, no vacío.
        Assert.All(cuenta.GetSeedData(), fila => Assert.False(fila.ContainsKey("NumeroDocumento") && fila["NumeroDocumento"] is string));
    }

    [Fact]
    public void Archivos_en_la_base_con_una_foto_por_animal()
    {
        using var db = Contexto();

        var foto = db.Model.FindEntityType(typeof(Veterinaria.Api.Models.FotoAnimal))!;
        Assert.True(foto.GetIndexes().Single(i => i.Properties.Single().Name == "AnimalId").IsUnique);
        Assert.Equal("longblob", foto.FindProperty("Contenido")!.GetColumnType());
        var adjunto = db.Model.FindEntityType(typeof(Veterinaria.Api.Models.AdjuntoConsulta))!;
        Assert.Equal("longblob", adjunto.FindProperty("Contenido")!.GetColumnType());
    }

    [Fact]
    public void DCAT05_Silveira_atiende_ovinos_y_bovinos_y_Acosta_rehabilitacion_equina()
    {
        using var db = Contexto();

        var filas = db.GetService<IDesignTimeModel>().Model.FindEntityType(typeof(Veterinaria.Api.Models.ProfesionalPrestacion))!.GetSeedData()
            .Select(f => ((int)f["ProfesionalId"]!, (int)f["PrestacionId"]!)).ToList();

        Assert.Contains((2, 4), filas);
        Assert.Contains((3, 5), filas);
    }

    [Fact]
    public void La_contrasena_del_personal_de_la_semilla_es_la_de_demostracion()
    {
        // Mismo algoritmo que Blazor (CuentaService): PBKDF2-SHA256, 100 000 iteraciones.
        Assert.True(Veterinaria.Blazor.Services.CuentaService.ContrasenaCoincide("Vitalia2026!", ConfiguracionModulos.HashContrasenaDemo));
        Assert.False(Veterinaria.Blazor.Services.CuentaService.ContrasenaCoincide("otra", ConfiguracionModulos.HashContrasenaDemo));
    }
}
