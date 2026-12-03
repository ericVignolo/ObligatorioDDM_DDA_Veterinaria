# Revisión de la sección B y preparación de la integración (B-020)

Fecha: 2026-12-03 (Eric, con Claude). Base: `PLAN_TAREAS_PROYECTO.md`, `MAPA_MOVIL.md`, `MATRIZ_REQUISITOS.md`, `RECORRIDOS_MOVILES_DEMO.md` y los controladores de `api/Veterinaria.Api` en la rama `eric/sesion-2026-12-03-movil-b020`.
Las advertencias comunes están en `CONTEXTO_BASE.md`, sección 3.1. La app móvil sigue siendo una demostración: **no declara seguridad ni persistencia reales**. Sesión y datos viven en memoria (PM-01) hasta C-033.

## 1. Estado de las tareas B

- **Hechas:** B-001 y de B-004 a B-019.
- **Abiertas:**
  - **B-002**: flujos y wireframes en Figma *(cerrada el 2026-12-03 con capturas de la app; Figma descartado, DT-DIS-03)*;
  - **B-003**: sistema visual móvil.

  El sistema visual ya está aplicado en la app (DT-DIS-01, `design/vitalia/`, diseño E), pero no hay wireframes de Figma por recorrido. **Decidir:** cerrarlas con lo hecho en OpenPencil, documentándolo, o completar Figma, que AGENTS.md menciona para el diseño móvil.

## 2. Paridad funcional del móvil

Valores de la columna «Móvil»:
- **Sí**: está en la app.
- **Parcial**: está con un límite.
- **Escritorio**: se decidió que va solo en el escritorio.
- **No**: no está en el móvil.

Para «No» y algunos «Parcial» se buscó la función también en Blazor y en la API, por palabra clave. Eso es una señal para revisar, no una prueba de que exista.

### Cliente

| RF | Móvil | Nota |
|---|---|---|
| CLI-01 animales | Sí | ficha, alta, edición y foto |
| CLI-02 agendar | Sí | reserva en 4 pasos (RNF-USA-01) |
| CLI-03 cancelar o reprogramar | Sí | |
| CLI-04 historial de turnos | Sí | |
| CLI-05 historia en lectura | Sí | |
| CLI-06 carné PDF con QR | Parcial | se ve el carné; sin PDF ni QR (la API expone `GET /api/v1/animales/{id}/carnet`) |
| CLI-07 alertas de refuerzo | Sí | |
| CLI-08 ver y descargar adjuntos | Parcial | se ven con acceso temporal de 5 minutos; sin descarga |
| CLI-09 internación en tiempo real | Parcial | se ven las novedades; el tiempo real llega con C-033 (`/hubs/avisos`) |
| CLI-10 resumen por correo | No aplica | lo envía la API (comunicaciones) |
| CLI-11 consentimiento | Sí | |
| CLI-12 cuenta corriente | **No** | solo el aviso de comprobante. Tampoco se encontró en Blazor ni en la API |
| CLI-13 segundo responsable o transferencia | **No** | revisar en Blazor |
| CLI-14 peso en casa y curva | **No** | |
| CLI-15 renovación de tratamiento crónico | **No** | no se encontró en ninguna parte |
| CLI-16 conversación postoperatoria | **No** | |
| CLI-17 encuesta de satisfacción | **No** | no se encontró en ninguna parte |
| CLI-18 canal por tipo de aviso | Sí | preferencias |
| CLI-19 exportar o eliminar datos | **No** | la app lo dice; la API tiene `DerechosController` y Blazor una pantalla de exportación |
| CLI-20 preferencias de privacidad | Sí | |
| CLI-21 a CLI-25 asistencia | Sí | solicitud, ubicación consentida, estado, empeoramiento y costo. CLI-23 sin mapa (proveedor sin elegir) |

### Veterinario

| RF | Móvil | Nota |
|---|---|---|
| VET-01 agenda y detalle | Sí | con servicios anteriores |
| VET-02 consulta completa | Sí | |
| VET-03 adjuntar estudios | **No** | |
| VET-04 vacunas y antiparasitarios | Sí | con dosis adelantada (RN-16) |
| VET-05 receta digital | **No** | no se encontró en ninguna parte; la validación de alergias está en la firma (RN-17) |
| VET-06 insumos | Escritorio | la consulta móvil lo dice |
| VET-07 historia con alergias | Sí | paciente autorizado (P-RC-05) |
| VET-08 derivar o interconsulta | **No** | no se encontró en ninguna parte |
| VET-09 a VET-11 internación | Escritorio | la internación se maneja en el escritorio |
| VET-12 cerrar y firmar | Sí | |
| VET-13 enmienda | Sí | |
| VET-14 trabajar sin conexión | **No** | requiere guardar datos en el teléfono; es lo opuesto a PM-01 en la sección B |
| VET-15 indicadores propios | **No** | revisar en Blazor |
| VET-16 asistencias compatibles | Sí | más los avisos de B-017 |
| VET-17 gravedad y estados | Sí | |

**Para decidir con Diego (Plan B):**
- Los RF marcados **No** en ambos roles. Hay que elegir entre hacerlos en el móvil, dejarlos en el escritorio o recortarlos con el Plan B (`PLAN_B_ALCANCE.md`).
- Los que no se encontraron en ninguna parte (CLI-12, CLI-15, CLI-17, VET-05, VET-08) son los más urgentes de decidir.

## 3. Estados: el móvil y la API coinciden

Se compararon los textos de estado de `mobile/Veterinaria.Movil/types` con las constantes de los servicios de la API. **Coinciden en todos los grupos**, así que la sección C los puede pasar sin traducir:

| Grupo | Valores | API |
|---|---|---|
| Turno | Pendiente de seña, Confirmado, En espera, En curso, Finalizado, Ausente, Cancelado | `CalculoAgenda`, servicios de turnos |
| Asistencia | Pendiente de asignación, Ofrecida, Requiere coordinación de Recepción, Aceptada, En camino, En el lugar, En atención, Finalizada, Cancelada por la clínica, No concretada | `AsistenciaService` |
| Nivel | Rojo, Naranja, Amarillo, Verde | `AsistenciaService` |
| Modalidad | Visita, Orientación y traslado | `AsistenciaService` |
| Consentimiento | No requiere, Pendiente, Firmado, Rechazado, Versión nueva | `ConsentimientoService` |
| Internación | Admitida, Internado, Alta, Anulada | `InternacionService` |
| Consulta | Borrador, Firmada | `ConsultaService` |

## 4. Contratos previstos para C-033

C-033 conecta React Native a la misma API. Cada servicio en memoria se reemplaza por uno que llama a la API, con las mismas funciones, para no tocar las pantallas. Los endpoints de cada paso están en `RECORRIDOS_MOVILES_DEMO.md`.

| Tema | Hoy (sección B) | En la sección C |
|---|---|---|
| Sesión | `SesionContext` en memoria | `POST /api/v1/sesiones`, `POST …/refresco` y `DELETE`. Los tokens van en `expo-secure-store`; con un 401 se cierra la sesión y se pide ingresar (PM-02 se mantiene) |
| Fechas | milisegundos (`number`) | la API usa fechas ISO 8601: convertir en un solo lugar del cliente HTTP |
| Errores | texto armado en cada servicio | la API devuelve `ProblemDetails`: mostrar su `detail` en español (RNF-USA-02); `ErrorPantalla` queda para fallas inesperadas |
| Tiempo real | lectura cada 30 segundos | SignalR en `/hubs/avisos`, con eventos `asistencia.*` e `internacion.*`. Si falla, se sigue leyendo cada 30 segundos (RNF-DIS-04, RNF-DIS-05) |
| Notificaciones push | no hay | las envía la API con los textos de `notificacionService` (PM-03). Requiere instalar `expo-notifications` (pedir autorización) |
| Endpoints que el móvil necesita | — | `GET /api/v1/veterinario/animales/{id}/servicios-anteriores` (agregado en esta serie); Diego tiene que confirmarlo junto con el criterio de P-RC-05 |
| Reinicio de demostración | `demoService` | se quita o se limita a un ambiente de prueba |

## 5. Próximos pasos

1. Mezclar los PR de B-018, B-019 y B-020 contra `desarrollo`, en ese orden y con el CI en verde.
2. Con Diego: decidir los RF marcados **No** en la sección 2 y el destino de B-002 y B-003.
3. Empezar C-033 por la sesión (tokens y renovación) y el cliente HTTP, siguiendo la tabla de la sección 4.
