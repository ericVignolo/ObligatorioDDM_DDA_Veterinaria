using System.Reflection;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Veterinaria.Api.Controllers;
using Veterinaria.Api.Models;
using Veterinaria.Api.Repositories;
using Veterinaria.Api.Services;

namespace Veterinaria.Tests;

// API — foto del animal y adjuntos de consulta (Diego, 2026-12-07): RF-CLI-01, RF-CLI-08, RF-VET-03,
// CU-CLI-05, RN-14 (lo firmado no se borra), RN-18 (solo lo propio), RNF-SEG-07 (enlace temporal).
public class ApiArchivosTests
{
    private const int Ana = 10;
    private const int Bruno = 11;
    private const int Ferreira = 2;
    private const int Silveira = 3;

    private static readonly byte[] Jpg = { 0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3 };
    private static readonly byte[] Png = { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1 };
    private static readonly byte[] WebP = "RIFF\0\0\0\0WEBPVP8 "u8.ToArray();
    private static readonly byte[] Pdf = "%PDF-1.7\n"u8.ToArray();
    private static readonly byte[] Gif = "GIF89a"u8.ToArray();

    private class Reloj : TimeProvider
    {
        public DateTimeOffset Ahora { get; set; } = new(2026, 12, 7, 15, 0, 0, TimeSpan.Zero);
        public override DateTimeOffset GetUtcNow() => Ahora;
        public override TimeZoneInfo LocalTimeZone => TimeZoneInfo.Utc;
    }

    private class ArchivosEnMemoria : IArchivoRepository
    {
        // animalId → responsables vigentes
        public Dictionary<int, List<int>> Responsables { get; } = new() { [1] = new() { Ana }, [2] = new() { Bruno } };
        public List<FotoAnimal> Fotos { get; } = new();
        public List<Consulta> Consultas { get; } = new();
        public List<AdjuntoConsulta> Adjuntos { get; } = new();
        public List<Auditoria> Auditorias { get; } = new();
        public List<LecturaHistoria> Lecturas { get; } = new();

        public Task<bool> LeyoHistoriaDesdeAsync(int cuentaId, int animalId, DateTime desde)
            => Task.FromResult(Lecturas.Any(l => l.CuentaId == cuentaId && l.AnimalId == animalId && l.Fecha >= desde));

        public Task<bool> EsAnimalDeClienteAsync(int animalId, int cuentaId)
            => Task.FromResult(Responsables.TryGetValue(animalId, out var r) && r.Contains(cuentaId));
        public Task<FotoAnimal?> ObtenerFotoAsync(int animalId) => Task.FromResult(Fotos.FirstOrDefault(f => f.AnimalId == animalId));
        public Task<Consulta?> ObtenerConsultaAsync(int consultaId) => Task.FromResult(Consultas.FirstOrDefault(c => c.Id == consultaId));
        public Task<List<AdjuntoConsulta>> ObtenerAdjuntosDeConsultaAsync(int consultaId)
            => Task.FromResult(Adjuntos.Where(a => a.ConsultaId == consultaId).ToList());
        public Task<List<AdjuntoConsulta>> ObtenerAdjuntosFirmadosDeAnimalAsync(int animalId)
            => Task.FromResult(Adjuntos.Where(a => Consulta(a.ConsultaId) is { Estado: "Firmada" } c && c.AnimalId == animalId).ToList());

        public Task<AdjuntoConsulta?> ObtenerAdjuntoAsync(int adjuntoId)
        {
            var a = Adjuntos.FirstOrDefault(x => x.Id == adjuntoId);
            if (a != null)
            {
                a.Consulta = Consulta(a.ConsultaId);
            }

            return Task.FromResult(a);
        }

        private Consulta? Consulta(int id) => Consultas.FirstOrDefault(c => c.Id == id);

        public void Agregar(FotoAnimal foto) => Fotos.Add(foto);
        public void Agregar(AdjuntoConsulta adjunto)
        {
            adjunto.Id = Adjuntos.Count == 0 ? 1 : Adjuntos.Max(a => a.Id) + 1;
            Adjuntos.Add(adjunto);
        }
        public void Agregar(Auditoria auditoria) => Auditorias.Add(auditoria);
        public void Quitar(FotoAnimal foto) => Fotos.Remove(foto);
        public void Quitar(AdjuntoConsulta adjunto) => Adjuntos.Remove(adjunto);
        public Task GuardarAsync() => Task.CompletedTask;
    }

    private class Escenario
    {
        public ArchivosEnMemoria Repo { get; } = new();
        public Reloj Reloj { get; } = new();
        public ArchivoService Servicio { get; }

        public Escenario()
        {
            // Consulta 1: de Ferreira, borrador, animal 1 (de Ana). Consulta 2: de Ferreira, firmada, animal 1.
            Repo.Consultas.Add(new Consulta { Id = 1, AnimalId = 1, AutorId = Ferreira, Estado = "Borrador" });
            Repo.Consultas.Add(new Consulta { Id = 2, AnimalId = 1, AutorId = Ferreira, Estado = "Firmada" });
            Servicio = new ArchivoService(Repo, Reloj, new EphemeralDataProtectionProvider());
        }
    }

    // ---------- Tipo real del archivo ----------

    [Fact]
    public void El_tipo_se_reconoce_por_el_contenido_y_no_por_la_extension()
    {
        Assert.Equal("image/jpeg", ArchivoService.DetectarTipo(Jpg));
        Assert.Equal("image/png", ArchivoService.DetectarTipo(Png));
        Assert.Equal("image/webp", ArchivoService.DetectarTipo(WebP));
        Assert.Equal("application/pdf", ArchivoService.DetectarTipo(Pdf));
        Assert.Null(ArchivoService.DetectarTipo(Gif));
        Assert.Null(ArchivoService.DetectarTipo("RIFF\0\0\0\0WAVE"u8.ToArray()));
        Assert.Null(ArchivoService.DetectarTipo(new byte[] { 0xFF }));
    }

    [Theory]
    [InlineData("C:\\fakepath\\rx torax.png", "rx torax.png")]
    [InlineData("../../etc/passwd", "passwd")]
    [InlineData("", "adjunto.pdf")]
    [InlineData("...", "adjunto.pdf")]
    public void El_nombre_visible_se_limpia(string nombre, string esperado)
    {
        Assert.Equal(esperado, ArchivoService.LimpiarNombre(nombre, "application/pdf"));
    }

    // ---------- Foto del animal ----------

    [Fact]
    public async Task La_foto_se_guarda_y_se_reemplaza_una_por_animal()
    {
        var e = new Escenario();

        Assert.True((await e.Servicio.GuardarFotoAsync(Ana, 1, Jpg)).Exito);
        Assert.True((await e.Servicio.GuardarFotoAsync(Ana, 1, Png)).Exito);

        var foto = Assert.Single(e.Repo.Fotos);
        Assert.Equal(("image/png", Png.Length), (foto.TipoContenido, foto.Tamano));
        var leida = (await e.Servicio.ObtenerFotoAsync(Ana, 1)).Valor!;
        Assert.Equal(Png, leida.Contenido);
    }

    [Fact]
    public async Task RN18_la_foto_de_un_animal_ajeno_o_inexistente_da_el_mismo_404()
    {
        var e = new Escenario();

        var ajeno = await e.Servicio.GuardarFotoAsync(Ana, 2, Jpg);
        var inexistente = await e.Servicio.GuardarFotoAsync(Ana, 99, Jpg);

        Assert.Equal((404, "ANIMAL_NO_ENCONTRADO"), (ajeno.Estado, ajeno.Codigo));
        Assert.Equal((ajeno.Estado, ajeno.Codigo, ajeno.Mensaje), (inexistente.Estado, inexistente.Codigo, inexistente.Mensaje));
        Assert.Equal(404, (await e.Servicio.ObtenerFotoAsync(Ana, 2)).Estado);
        Assert.Equal(404, (await e.Servicio.QuitarFotoAsync(Ana, 2)).Estado);
        Assert.Empty(e.Repo.Fotos);
    }

    [Fact]
    public async Task La_foto_solo_acepta_JPG_PNG_o_WebP_de_hasta_5_MB()
    {
        var e = new Escenario();

        Assert.Equal("TIPO_NO_PERMITIDO", (await e.Servicio.GuardarFotoAsync(Ana, 1, Pdf)).Codigo);
        Assert.Equal("TIPO_NO_PERMITIDO", (await e.Servicio.GuardarFotoAsync(Ana, 1, Gif)).Codigo);
        Assert.Equal("ARCHIVO_VACIO", (await e.Servicio.GuardarFotoAsync(Ana, 1, Array.Empty<byte>())).Codigo);

        var justo = new byte[ArchivoService.MaximoFoto];
        Jpg.CopyTo(justo, 0);
        var grande = new byte[ArchivoService.MaximoFoto + 1];
        Jpg.CopyTo(grande, 0);
        Assert.True((await e.Servicio.GuardarFotoAsync(Ana, 1, justo)).Exito);
        Assert.Equal("ARCHIVO_GRANDE", (await e.Servicio.GuardarFotoAsync(Ana, 1, grande)).Codigo);
        Assert.True((await e.Servicio.GuardarFotoAsync(Ana, 1, WebP)).Exito);
    }

    [Fact]
    public async Task Quitar_la_foto_deja_al_animal_sin_foto()
    {
        var e = new Escenario();
        await e.Servicio.GuardarFotoAsync(Ana, 1, Jpg);

        Assert.True((await e.Servicio.QuitarFotoAsync(Ana, 1)).Exito);

        Assert.Empty(e.Repo.Fotos);
        Assert.Equal("SIN_FOTO", (await e.Servicio.ObtenerFotoAsync(Ana, 1)).Codigo);
    }

    // ---------- Adjuntos: veterinario ----------

    [Fact]
    public async Task RFVET03_el_autor_adjunta_JPG_PNG_WebP_o_PDF_de_hasta_10_MB()
    {
        var e = new Escenario();

        var r = await e.Servicio.AgregarAdjuntoAsync(Ferreira, 1, "laboratorio.pdf", Pdf);

        Assert.Equal(201, r.Estado);
        Assert.Equal(("laboratorio.pdf", "application/pdf", Ferreira), (r.Valor!.NombreArchivo, r.Valor.TipoContenido, e.Repo.Adjuntos[0].SubidoPorId));
        Assert.Equal("TIPO_NO_PERMITIDO", (await e.Servicio.AgregarAdjuntoAsync(Ferreira, 1, "a.gif", Gif)).Codigo);

        var grande = new byte[ArchivoService.MaximoAdjunto + 1];
        Pdf.CopyTo(grande, 0);
        Assert.Equal("ARCHIVO_GRANDE", (await e.Servicio.AgregarAdjuntoAsync(Ferreira, 1, "g.pdf", grande)).Codigo);
        Assert.Single(e.Repo.Adjuntos);
    }

    [Fact]
    public async Task Otro_veterinario_no_adjunta_en_una_consulta_ajena()
    {
        var e = new Escenario();

        var r = await e.Servicio.AgregarAdjuntoAsync(Silveira, 1, "rx.png", Png);

        Assert.Equal((404, "CONSULTA_NO_ENCONTRADA"), (r.Estado, r.Codigo));
        Assert.Empty(e.Repo.Adjuntos);
    }

    [Fact]
    public async Task Despues_de_firmar_se_puede_agregar_y_queda_en_auditoria()
    {
        var e = new Escenario();

        var r = await e.Servicio.AgregarAdjuntoAsync(Ferreira, 2, "eco.jpg", Jpg);

        Assert.True(r.Exito);
        var auditoria = Assert.Single(e.Repo.Auditorias);
        Assert.Equal(("Adjunto agregado a consulta firmada", "2", Ferreira), (auditoria.Accion, auditoria.EntidadId, auditoria.CuentaId));
    }

    [Fact]
    public async Task RN14_en_borrador_se_quita_pero_firmado_no()
    {
        var e = new Escenario();
        var enBorrador = (await e.Servicio.AgregarAdjuntoAsync(Ferreira, 1, "a.png", Png)).Valor!;
        var firmado = (await e.Servicio.AgregarAdjuntoAsync(Ferreira, 2, "b.png", Png)).Valor!;

        Assert.True((await e.Servicio.QuitarAdjuntoAsync(Ferreira, 1, enBorrador.Id)).Exito);
        var r = await e.Servicio.QuitarAdjuntoAsync(Ferreira, 2, firmado.Id);

        Assert.Equal((409, "ADJUNTO_FIRMADO"), (r.Estado, r.Codigo));
        Assert.Equal(firmado.Id, Assert.Single(e.Repo.Adjuntos).Id);
    }

    [Fact]
    public async Task Al_firmar_la_consulta_el_adjunto_ya_no_se_puede_quitar()
    {
        var e = new Escenario();
        var adjunto = (await e.Servicio.AgregarAdjuntoAsync(Ferreira, 1, "a.png", Png)).Valor!;
        e.Repo.Consultas[0].Estado = "Firmada";

        Assert.Equal("ADJUNTO_FIRMADO", (await e.Servicio.QuitarAdjuntoAsync(Ferreira, 1, adjunto.Id)).Codigo);
    }

    [Fact]
    public async Task PRC05_otro_veterinario_necesita_haber_abierto_hoy_la_historia()
    {
        var e = new Escenario();
        var firmado = (await e.Servicio.AgregarAdjuntoAsync(Ferreira, 2, "b.png", Png)).Valor!;

        // Sin lectura de la historia (que exige caso activo o motivo): 404.
        Assert.Equal(404, (await e.Servicio.ListarAdjuntosAsync(Silveira, 2)).Estado);
        Assert.Equal(404, (await e.Servicio.DescargarComoVeterinarioAsync(Silveira, firmado.Id)).Estado);

        // Una lectura de ayer no alcanza.
        e.Repo.Lecturas.Add(new LecturaHistoria { CuentaId = Silveira, AnimalId = 1, Fecha = new DateTime(2026, 12, 6, 18, 0, 0) });
        Assert.Equal(404, (await e.Servicio.DescargarComoVeterinarioAsync(Silveira, firmado.Id)).Estado);

        e.Repo.Lecturas.Add(new LecturaHistoria { CuentaId = Silveira, AnimalId = 1, Fecha = new DateTime(2026, 12, 7, 9, 0, 0) });
        Assert.True((await e.Servicio.DescargarComoVeterinarioAsync(Silveira, firmado.Id)).Exito);
    }

    [Fact]
    public async Task Otro_veterinario_ve_los_adjuntos_firmados_pero_no_los_del_borrador_ajeno()
    {
        var e = new Escenario();
        var borrador = (await e.Servicio.AgregarAdjuntoAsync(Ferreira, 1, "a.png", Png)).Valor!;
        var firmado = (await e.Servicio.AgregarAdjuntoAsync(Ferreira, 2, "b.png", Png)).Valor!;
        e.Repo.Lecturas.Add(new LecturaHistoria { CuentaId = Silveira, AnimalId = 1, Fecha = new DateTime(2026, 12, 7, 9, 0, 0) });

        Assert.Equal(404, (await e.Servicio.ListarAdjuntosAsync(Silveira, 1)).Estado);
        Assert.Equal(404, (await e.Servicio.DescargarComoVeterinarioAsync(Silveira, borrador.Id)).Estado);
        Assert.Single((await e.Servicio.ListarAdjuntosAsync(Silveira, 2)).Valor!);
        Assert.Equal(Png, (await e.Servicio.DescargarComoVeterinarioAsync(Silveira, firmado.Id)).Valor!.Contenido);
        Assert.Single((await e.Servicio.ListarAdjuntosAsync(Ferreira, 1)).Valor!);
    }

    // ---------- Adjuntos: cliente y enlace temporal ----------

    [Fact]
    public async Task RN12_el_cliente_solo_ve_los_adjuntos_de_consultas_firmadas()
    {
        var e = new Escenario();
        await e.Servicio.AgregarAdjuntoAsync(Ferreira, 1, "borrador.png", Png);
        await e.Servicio.AgregarAdjuntoAsync(Ferreira, 2, "firmado.pdf", Pdf);

        var lista = (await e.Servicio.ListarAdjuntosDeAnimalAsync(Ana, 1)).Valor!;

        Assert.Equal("firmado.pdf", Assert.Single(lista).NombreArchivo);
        Assert.Equal(404, (await e.Servicio.ListarAdjuntosDeAnimalAsync(Bruno, 1)).Estado);
    }

    [Fact]
    public async Task RNFSEG07_el_enlace_temporal_descarga_el_archivo_sin_token()
    {
        var e = new Escenario();
        var adjunto = (await e.Servicio.AgregarAdjuntoAsync(Ferreira, 2, "lab.pdf", Pdf)).Valor!;

        var enlace = (await e.Servicio.CrearEnlaceAsync(Ana, 1, adjunto.Id)).Valor!;
        var token = Uri.UnescapeDataString(enlace.Url.Split("?t=")[1]);
        var archivo = await e.Servicio.DescargarConEnlaceAsync(token);

        Assert.StartsWith("/api/v1/archivos/descarga?t=", enlace.Url);
        Assert.Equal(new DateTime(2026, 12, 7, 15, 5, 0), enlace.Vence);
        Assert.Equal((Pdf, "application/pdf", "lab.pdf"), (archivo.Valor!.Contenido, archivo.Valor.TipoContenido, archivo.Valor.NombreArchivo));
    }

    [Fact]
    public async Task El_enlace_vence_a_los_5_minutos()
    {
        var e = new Escenario();
        var adjunto = (await e.Servicio.AgregarAdjuntoAsync(Ferreira, 2, "lab.pdf", Pdf)).Valor!;
        var token = Uri.UnescapeDataString((await e.Servicio.CrearEnlaceAsync(Ana, 1, adjunto.Id)).Valor!.Url.Split("?t=")[1]);

        e.Reloj.Ahora = e.Reloj.Ahora.AddMinutes(5);
        Assert.True((await e.Servicio.DescargarConEnlaceAsync(token)).Exito);
        e.Reloj.Ahora = e.Reloj.Ahora.AddSeconds(1);
        Assert.Equal((404, "ENLACE_NO_VALIDO"), ((await e.Servicio.DescargarConEnlaceAsync(token)).Estado, (await e.Servicio.DescargarConEnlaceAsync(token)).Codigo));
    }

    [Fact]
    public async Task Un_enlace_alterado_o_inventado_no_sirve()
    {
        var e = new Escenario();
        var adjunto = (await e.Servicio.AgregarAdjuntoAsync(Ferreira, 2, "lab.pdf", Pdf)).Valor!;
        var token = Uri.UnescapeDataString((await e.Servicio.CrearEnlaceAsync(Ana, 1, adjunto.Id)).Valor!.Url.Split("?t=")[1]);

        var alterado = token[..^2] + (token[^2] == 'A' ? "BB" : "AA");

        Assert.Equal("ENLACE_NO_VALIDO", (await e.Servicio.DescargarConEnlaceAsync(alterado)).Codigo);
        Assert.Equal("ENLACE_NO_VALIDO", (await e.Servicio.DescargarConEnlaceAsync("1")).Codigo);
        Assert.Equal("ENLACE_NO_VALIDO", (await e.Servicio.DescargarConEnlaceAsync("")).Codigo);
    }

    [Fact]
    public async Task Si_se_revoca_la_responsabilidad_el_enlace_ya_emitido_no_entrega_el_archivo()
    {
        var e = new Escenario();
        var adjunto = (await e.Servicio.AgregarAdjuntoAsync(Ferreira, 2, "lab.pdf", Pdf)).Valor!;
        var token = Uri.UnescapeDataString((await e.Servicio.CrearEnlaceAsync(Ana, 1, adjunto.Id)).Valor!.Url.Split("?t=")[1]);

        e.Repo.Responsables[1].Clear();

        Assert.Equal("ENLACE_NO_VALIDO", (await e.Servicio.DescargarConEnlaceAsync(token)).Codigo);
    }

    [Fact]
    public async Task RN18_no_hay_enlace_para_adjuntos_de_otro_animal_ni_de_borradores()
    {
        var e = new Escenario();
        e.Repo.Consultas.Add(new Consulta { Id = 3, AnimalId = 2, AutorId = Ferreira, Estado = "Firmada" });
        var deBruno = (await e.Servicio.AgregarAdjuntoAsync(Ferreira, 3, "b.pdf", Pdf)).Valor!;
        var borrador = (await e.Servicio.AgregarAdjuntoAsync(Ferreira, 1, "c.pdf", Pdf)).Valor!;

        // Ana pide el adjunto de Bruno usando su propio animal en la ruta.
        Assert.Equal("ADJUNTO_NO_ENCONTRADO", (await e.Servicio.CrearEnlaceAsync(Ana, 1, deBruno.Id)).Codigo);
        Assert.Equal("ANIMAL_NO_ENCONTRADO", (await e.Servicio.CrearEnlaceAsync(Ana, 2, deBruno.Id)).Codigo);
        Assert.Equal("ADJUNTO_NO_ENCONTRADO", (await e.Servicio.CrearEnlaceAsync(Ana, 1, borrador.Id)).Codigo);
    }

    // ---------- Permisos de los Controllers ----------

    [Fact]
    public void Cada_controller_exige_su_rol_y_solo_la_descarga_con_enlace_es_publica()
    {
        static string? Roles(Type t) => t.GetCustomAttribute<AuthorizeAttribute>()?.Roles;

        Assert.Equal("Cliente", Roles(typeof(AnimalArchivosController)));
        Assert.Equal("Veterinario", Roles(typeof(VeterinarioAdjuntosController)));
        Assert.NotNull(typeof(ArchivosController).GetCustomAttribute<AllowAnonymousAttribute>());
        Assert.Null(Roles(typeof(ArchivosController)));
    }
}
