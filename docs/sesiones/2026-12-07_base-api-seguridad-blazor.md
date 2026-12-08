# Sesión 2026-12-07 — Pendientes de Eric: base, API, seguridad y Blazor → API (Diego, con Claude)

## Antes de empezar

- Eric dejó el PDF «Pendientes_para_Diego» con lo que falta para la sección C. La entrega es el **domingo 13/12/2026**.
- Rama `diego/sesion-2026-12-07-base`, que sale de `main` (`desarrollo` estaba atrás). Hay **un solo PR, el #58, contra `main`**.

## Punto 1 del PDF: base de datos ✅

- **Migración `SegundoFactor`:** Diego la aplicó con `Update-Database`.
- **Migración `Archivos`** (`20261207120000_Archivos`), aplicada por Diego:
  - `FotosAnimal` guarda una foto por animal (índice único en `AnimalId`) y `AdjuntosConsulta` guarda los adjuntos. Las dos usan `LONGBLOB`.
    - **Decisión de Diego:** los archivos van en la base y no en el disco.
  - **A-04:** `TipoDocumento` y `NumeroDocumento` son opcionales y el par tiene un índice único.
    - **Decisión de Diego:** el documento vacío pasa a `NULL`.
    - Al anonimizar una cuenta, el documento queda en `NULL`.
    - La migración convierte a `NULL` los documentos vacíos y los de cuentas eliminadas.
  - **D-CAT-05:** Silveira atiende «Revisión de ovinos y bovinos» y Acosta, «Rehabilitación equina».
- **Usuario de MySQL `vitalia_api`:** solo puede hacer SELECT, INSERT, UPDATE y DELETE sobre `vitalia`. Diego lo creó y lo probó.
  - Las migraciones se corren con root: `Update-Database -Connection "…user=root…"`.
  - Está documentado en `api/README.md`.

## Punto 2 del PDF: API ✅

- **Foto del animal:**
  - endpoints `PUT`, `GET` y `DELETE /api/v1/animales/{id}/foto`;
  - acepta JPG, PNG o WebP de hasta 5 MB, y el tipo se reconoce por el contenido del archivo;
  - si el animal no existe o es de otro cliente, la respuesta es el mismo 404 (RN-18);
  - `AnimalReadDto.TieneFoto`.
  - Diego lo probó con F5, usando `curl` para subir (el editor `.http` de Visual Studio no adjunta archivos).
- **Adjuntos de consulta:**
  - el veterinario usa `POST`, `GET` y `DELETE /veterinario/consultas/{id}/adjuntos` y `GET /veterinario/adjuntos/{id}`; acepta JPG, PNG, WebP o PDF de hasta 10 MB;
  - **decisión de Diego:** después de firmar se puede agregar (queda en auditoría) pero no quitar;
  - el cliente usa `GET /animales/{id}/adjuntos`, que devuelve solo los de consultas firmadas, y `POST …/enlace`, que da un enlace firmado de **5 minutos** (decisión de Diego) para `GET /archivos/descarga?t=` sin token;
  - **P-RC-05:** otro veterinario ve los adjuntos de consultas firmadas solo si ese día abrió la historia del animal.
  - **No se probó con F5** porque hace falta una consulta abierta; queda para la prueba general.
- **Confirmado:** `servicios-anteriores` (con pruebas) y P-RC-05 en la historia.
- **Pasarela de pago:** ya estaba decidida en DT-ALC-02; se cobra en Recepción.
- **Correo real:** **decisión de Diego:** queda en modo desarrollo.
- **Los 12 RF del móvil**, decididos por Diego (detalle en `PENDIENTES_DIEGO_INTEGRACION.md`):
  - CLI-12 se hace en el móvil y pasa a la base. **Lo hace Eric.**
  - VET-03 y CLI-19 quedan solo en el escritorio.
  - Los otros 9 ya eran «Extensión» y siguen así. No es un recorte del Plan B.

## Punto 3 del PDF: seguridad ✅ (DT-SEG-03 en `CONTEXTO_BASE.md`)

- **C-02:** fuera de Development, la API no arranca con la clave JWT de demostración (`Jwt__Clave`).
- **C-03:** sin servidor de correo, los mensajes quedan en el estado nuevo **«Simulado»** y no «Enviado».
- **X-01:** una `FallbackPolicy` exige sesión iniciada. Lo público se marca con `[AllowAnonymous]` y hay una prueba que compara la lista.
- **A-05:** la renovación revoca el token con `UPDATE … WHERE RevocadaEn IS NULL`. Si llegan dos renovaciones juntas, gana una sola.
- **C-01, A-06 y X-02:** quedan documentados como decisiones.
- Diego probó X-01 con F5 (5 pedidos).

## Punto 4 del PDF: conectar Blazor con la API (Blazor terminado; falta el móvil)

Decisiones de Diego:
- conectar el **núcleo por tramos**;
- **Blazor primero**;
- **conservar los servicios en memoria sin registrar**: sostienen las pruebas de reglas.

**Patrón usado:**
- Cada `XxxApiService` **hereda** del `XxxService` en memoria y se registra en su lugar con `AddScoped<XxxService, XxxApiService>()`.
- Las páginas siguen inyectando `XxxService`, pero llaman métodos `…Async` virtuales. En la base esos métodos usan la memoria; en el Api, la API.
- Lo que todavía no se conectó sigue usando los métodos en memoria. Los ids de la semilla de la API coinciden con los de la memoria.

**`ApiCliente`** (`AddHttpClient`, dirección en `Api:Url` de `appsettings.json`):
- manda el token en cada pedido;
- con un 401, renueva la sesión una sola vez;
- muestra los errores en español a partir de Problem Details;
- da un mensaje claro cuando no hay conexión;
- sube archivos en multipart y baja imágenes.

**`TokensApi`:** guarda los tokens por circuito, en el servidor y nunca en el navegador.

| Tramo | Qué | Servicios |
|---|---|---|
| 1 ✅ | Ingreso y salida, renovación, código de dos pasos | `SesionApiService` |
| 2 ✅ | Servicios, profesionales con horario, clínica, urgencias, legales | `PrestacionApiService`, `ProfesionalApiService`, `ClinicaApiService` |
| 3 ✅ | Registro, verificación y recuperación. Después de verificar se ingresa con la contraseña | `CuentaApiService` |
| 4 ✅ | «Mis animales»: listado, ficha, alta y edición, con la foto | `AnimalApiService` |
| 5 ✅ | Reserva, reprogramación, «Mis turnos»; Recepción: agenda, llegada, ausencia, cancelación y mostrador; servicios anteriores | `AgendaApiService` |
| 6 ✅ | Agenda del veterinario, consulta (guardar, firmar, vacunas, insumos, adjuntos), historia del veterinario y del cliente, consentimiento informado | `AtencionApiService` (no hereda: la API trabaja con versiones y DTO propios) |
| 7 ✅ | Cobros (cargos, cobro, comprobantes del día, resumen de caja, nota de crédito), comprobante para imprimir y enviar, aviso de deuda en el mostrador | `CobroApiService` (no hereda) |

- **Siguen en memoria (fuera del núcleo):** «Mi cuenta» salvo la recuperación, internación, asistencia, comunicaciones, inventario y administración.
- **Limitaciones conocidas:** con la API, la insignia del consentimiento no se ve en la agenda de Recepción; la disponibilidad al reprogramar no excluye el horario del propio turno; los comprobantes se listan por día (la API no tiene listado general).
- **Pruebas:** `BlazorApiTests`, 33 nuevas en los tramos 1 a 5 y más en los tramos 6 y 7, con un manejador HTTP falso. El CI está en verde, con 1284 pruebas.
- **Archivos nuevos:**
  - `desktop/Veterinaria.Blazor/Services/`: `ApiCliente.cs`, `TokensApi.cs`, `SesionApiService.cs`, `PrestacionApiService.cs`, `ProfesionalApiService.cs`, `ClinicaApiService.cs`, `CuentaApiService.cs`, `AnimalApiService.cs`, `AgendaApiService.cs`, `AtencionApiService.cs`, `CobroApiService.cs`;
  - `Models/`: `SesionApi.cs`, `CatalogoApi.cs`, `CuentaFormulariosApi.cs`, `AnimalApi.cs`, `TurnoApi.cs`, `ConsultaApi.cs`, `CobroApi.cs`.

## Cómo probarlo

1. Abrí `desktop/Veterinaria.Blazor/Veterinaria.Blazor.slnx`. Esa solución incluye la API.
2. Clic derecho en la solución → **Configurar proyectos de inicio** → **Varios proyectos de inicio**. Poné `Veterinaria.Api` y `Veterinaria.Blazor` en **Iniciar**.
3. Apretá F5. Blazor queda en `https://localhost:7144` y la API en `https://localhost:7191`.
4. Probá:
   - ingreso con `recepcion@vitalia.uy` / `Vitalia2026!` y con Ana;
   - catálogo y profesionales;
   - crear una cuenta (el código aparece en pantalla, en Development);
   - «Mis animales» con foto;
   - reservar un turno y verlo en «Mis turnos»;
   - en Recepción, la agenda del día, «Llegó» y el turno por mostrador;
   - con `veterinario@vitalia.uy`, atender el turno, adjuntar un archivo y firmar la consulta;
   - con Ana, la historia y el consentimiento;
   - con Recepción, cobrar el cargo e imprimir el comprobante; con el Administrador, anularlo.

## Pendiente

- **Móvil (C-033)**, **retirar las demos (C-034)** y **cierre C-035 a C-041**.
- **Diego:** probar con F5 los tramos 1 a 7 y mezclar el PR #58.
- **Diego:** borrar sus ramas viejas en GitHub. El proxy de Claude no puede borrar ramas.
- **Para Eric:**
  - el estado nuevo **«Simulado»** en comunicaciones;
  - CLI-12 en el móvil;
  - la carpeta `api/Veterinaria.Api/pruebas-http/` tiene archivos de ejemplo.
- **Sin respuesta de Eric:** si la internación cobra un monto por día, y qué especies van al box de grandes animales.
