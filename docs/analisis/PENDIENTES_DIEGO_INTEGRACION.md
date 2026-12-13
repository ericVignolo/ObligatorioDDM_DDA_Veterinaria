# Pendientes para Diego al conectar el sistema (sección C)

Fecha: 2026-12-03. Lo escribió Eric, con Claude, al terminar la sección B. Las advertencias comunes están en `CONTEXTO_BASE.md`, sección 3.1.

## Reparto del trabajo (decisión de Eric, 2026-12-03)

- **Diego** conecta la API y la base de datos con las dos aplicaciones (C-033 para el móvil y el equivalente para Blazor).
- **Eric**, con Claude, completa lo que falta en el móvil y en el escritorio. También hace las pruebas manuales en el celular cuando todo funcione: TalkBack o VoiceOver, letra grande y «reducir movimiento».
- Las decisiones de esta lista son de **Diego**. Eric no las toma por su cuenta.

## 1. Requisitos que no están en el móvil

El detalle está en la sección 2 de `REVISION_SECCION_B.md`. La búsqueda en Blazor y en la API fue por palabra clave: hay que confirmarla.

| RF | Qué es | ¿Está en Blazor o en la API? |
|---|---|---|
| CLI-12 | cuenta corriente, comprobantes | no se encontró |
| CLI-13 | segundo responsable o transferencia de titularidad | revisar |
| CLI-14 | peso en casa y curva | revisar |
| CLI-15 | renovación de tratamiento crónico | no se encontró |
| CLI-16 | conversación postoperatoria con fotos | revisar |
| CLI-17 | encuesta de satisfacción | no se encontró |
| CLI-19 | exportar o eliminar datos | API (`DerechosController`) y Blazor |
| VET-03 | adjuntar estudios desde el móvil | revisar |
| VET-05 | receta digital con validación de alergias | no se encontró |
| VET-08 | derivación o interconsulta | no se encontró |
| VET-14 | trabajar sin conexión y sincronizar | choca con PM-01 (nada guardado en el teléfono) |
| VET-15 | indicadores propios | revisar |

**Decidir para cada RF** una de estas opciones:
- (a) se hace en el móvil;
- (b) queda solo en el escritorio;
- (c) se recorta con el Plan B (`PLAN_B_ALCANCE.md`), registrando el recorte.

Cuando lo decidas, Eric hace lo que corresponda en el móvil o el escritorio.

### Decisiones de Diego (2026-12-07)

| RF | Decisión | Qué hace Eric |
|---|---|---|
| CLI-12 | (a) en el móvil | Pantalla de solo lectura con cargos y comprobantes, con `GET /api/v1/cobros`. Sin pago en línea (DT-ALC-02). Pasa a la base en `ALCANCE_ENTREGA.md`. |
| VET-03 | (b) solo escritorio | Blazor sube los adjuntos con `POST /api/v1/veterinario/consultas/{id}/adjuntos`. El móvil solo los muestra; no se instala la cámara. |
| CLI-19 | (b) solo escritorio | Ya está en la API (`DerechosController`) y en Blazor. Nada en el móvil. |
| CLI-13, 14, 15, 16, 17, VET-05, 08, 14, 15 | (c) quedan como extensión | Ya figuraban como «Extensión» en `ALCANCE_ENTREGA.md`, así que no es un recorte del Plan B: no se toca la matriz ni hace falta avisar al docente. VET-14 además choca con PM-01. |

### Confirmaciones de la API (Diego, 2026-12-07)

- `GET /api/v1/veterinario/animales/{animalId}/servicios-anteriores`: existe y tiene pruebas (`ApiTurnosTests`).
- P-RC-05: la historia del personal exige un caso activo o un motivo, que queda en `LecturasHistoria`. Los adjuntos de consultas firmadas de otro veterinario siguen la misma regla: se ven solo si ese día abrió la historia del animal.

## 2. Para confirmar en la API

- El endpoint `GET /api/v1/veterinario/animales/{animalId}/servicios-anteriores`, que se agregó en esta serie (precisión de RF-VET-01 y RF-REC-01), con sus pruebas.
- El criterio de P-RC-05: qué historia ve el Veterinario de un paciente autorizado.
- Que el móvil pueda usar los mismos textos de estado que la API. Coinciden en los 7 grupos (sección 3 de la revisión).

## 3. Contratos para conectar el móvil (C-033)

Están en la sección 4 de `REVISION_SECCION_B.md`. En resumen:
- **Sesión:** `POST /api/v1/sesiones`, `…/refresco` y `DELETE`. Los tokens van en `expo-secure-store`. Con un 401 se pide ingresar de nuevo. PM-02 (cierre por inactividad del Veterinario) se mantiene.
- **Fechas:** el móvil usa milisegundos y la API, ISO 8601. Conviene convertirlas en un solo lugar.
- **Errores:** mostrar el `detail` de `ProblemDetails` en español.
- **Tiempo real:** SignalR en `/hubs/avisos`. Si falla, el móvil sigue leyendo cada 30 segundos.
- **Notificaciones push:** con los textos genéricos de `services/notificacionService.ts` (PM-03). Hay que instalar `expo-notifications`; antes de instalarlo se pide autorización.
- **Servicios:** cada servicio en memoria de `mobile/Veterinaria.Movil/services/` se reemplaza por uno que llama a la API, con las mismas funciones, para no tocar las pantallas. Los endpoints de cada paso están en `RECORRIDOS_MOVILES_DEMO.md`.
- **Demostración:** `demoService` («Reiniciar la demostración») se quita o se deja solo en un ambiente de prueba.

## 4. Diseño

Diseño definitivo: el diseño E, con la paleta de la Opción C (DT-DIS-02, 2026-12-03), para móvil y escritorio. Blazor lo aplica en A-032; no hace falta nada de la API.
