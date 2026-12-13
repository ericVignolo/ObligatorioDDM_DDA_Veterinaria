using System.Globalization;
using Veterinaria.Blazor.Components;
using Veterinaria.Blazor.Services;

// Cultura uruguaya para números, moneda y fechas.
var culturaUruguay = new CultureInfo("es-UY");
CultureInfo.DefaultThreadCurrentCulture = culturaUruguay;
CultureInfo.DefaultThreadCurrentUICulture = culturaUruguay;

var builder = WebApplication.CreateBuilder(args);

// Tramo 2 (sección C): catálogo, equipo y clínica desde la API. Cada XxxApiService hereda del servicio en
// memoria y se registra en su lugar (ver SesionApiService más abajo).
builder.Services.AddScoped<PrestacionService, PrestacionApiService>();
builder.Services.AddScoped<ClinicaService, ClinicaApiService>();
builder.Services.AddScoped<ProfesionalService, ProfesionalApiService>();
builder.Services.AddScoped<DocumentoLegalService>();
builder.Services.AddScoped<CuentaService, CuentaApiService>(); // tramo 3: registro, verificación y recuperación
builder.Services.AddScoped<PersonalService>();
// Sección C (C-032): la sesión ingresa con la API. SesionApiService hereda de SesionService, así que las
// páginas que piden SesionService reciben esta. Los servicios en memoria que siguen registrados son de los
// módulos que todavía no se conectaron (ver docs/sesiones).
builder.Services.AddScoped<TokensApi>();
builder.Services.AddHttpClient<ApiCliente>(cliente =>
{
    cliente.BaseAddress = new Uri(builder.Configuration["Api:Url"] ?? "https://localhost:7191/");
    cliente.Timeout = TimeSpan.FromSeconds(30);
});
builder.Services.AddScoped<SesionService, SesionApiService>();
builder.Services.AddScoped<IntencionService>();
builder.Services.AddScoped<AnimalService, AnimalApiService>(); // tramo 4: «Mis animales» y la foto
builder.Services.AddScoped<AgendaService, AgendaApiService>(); // tramo 5: reserva y «Mis turnos»
builder.Services.AddScoped<InventarioService>();
builder.Services.AddScoped<CobroService>();
builder.Services.AddScoped<ConsentimientoService>();
builder.Services.AddScoped<InternacionService>();
builder.Services.AddScoped<AsistenciaService>();
builder.Services.AddScoped<AuditoriaService>();
builder.Services.AddScoped<AdministracionService>();
builder.Services.AddScoped<BitacoraService>();
builder.Services.AddScoped<IndicadoresService>();
builder.Services.AddScoped<ComunicacionesService>();
builder.Services.AddScoped<ConsultaService>();
builder.Services.AddScoped<AtencionApiService>(); // tramo 6: consulta, historia y adjuntos con la API
builder.Services.AddScoped<CobroApiService>(); // tramo 7: cargos, comprobantes y notas de crédito con la API
builder.Services.AddScoped<InternacionApiService>(); // tramo 8: internación con la API
builder.Services.AddScoped<AsistenciaApiService>(); // tramo 9: asistencia con la API
builder.Services.AddScoped<ComunicacionesApiService>(); // tramo 10: comunicaciones con la API
builder.Services.AddScoped<InventarioApiService>(); // tramo 11: inventario con la API
builder.Services.AddScoped<AdministracionApiService>(); // tramo 12: administración y derechos con la API
builder.Services.AddScoped<SegundoFactorApiService>(); // RNF-SEG-04: activar la verificación en dos pasos
builder.Services.AddScoped<ConjuntoDemoService>();
builder.Services.AddScoped<VacunaService>();
builder.Services.AddScoped<AvisosRefuerzoService>();
builder.Services.AddScoped<DerechosService>();
builder.Services.AddScoped<RecorridosService>();

// Add services to the container.
builder.Services.AddRazorComponents()
    .AddInteractiveServerComponents();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error", createScopeForErrors: true);
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}
app.UseStatusCodePagesWithReExecute("/not-found", createScopeForStatusCodePages: true);
app.UseHttpsRedirection();

app.UseAntiforgery();

app.MapStaticAssets();
app.MapRazorComponents<App>()
    .AddInteractiveServerRenderMode(); 

app.Run();
