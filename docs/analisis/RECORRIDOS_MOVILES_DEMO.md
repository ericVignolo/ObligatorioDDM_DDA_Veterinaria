# Recorridos móviles de demostración (B-019)

Dos recorridos de la app móvil, uno del Cliente y otro del Veterinario. Se pueden repetir y cada paso dice qué respuesta simula la app hoy y qué endpoint de la API la va a reemplazar en la sección C.
Las advertencias comunes (la API es la autoridad, límites de los prototipos) están en `CONTEXTO_BASE.md`, sección 3.1. Lo que muestra la app móvil es una demostración: no hay seguridad ni persistencia reales.

## Cómo se repiten (datos de demostración)

- Todos los datos viven en memoria (PM-01) y salen de `mobile/Veterinaria.Movil/data/*.ts`. Las fechas se calculan desde «hoy», así que los turnos siempre caen en la semana actual.
- **Reiniciar la demostración** (Ingresar → «Cuentas de prueba») recarga la app: vuelven los datos iniciales y se cierra la sesión. En la web también sirve recargar la página. En el celular funciona con Expo en modo desarrollo (`services/demoService.ts`).
- Cuentas, todas con la contraseña de demostración que completan los botones de Ingresar:
  - Ana Rodríguez (Cliente): Toby (perro) y Mishi (gato);
  - Dra. Lucía Ferreira (Veterinario).
- Para cambiar de cuenta sin perder lo hecho, usar «Cerrar sesión» en Perfil, no recargar.

## Alternativa visual ante errores

- Si una pantalla falla, `ErrorBoundary` de `app/_layout.tsx` muestra `ErrorPantalla`: «Algo no salió bien», con «Reintentar» y «Reiniciar la app». No muestra el detalle técnico (RNF-USA-02, PM-04) y recuerda llamar a la guardia si es urgente.
- Los errores de negocio (contraseña incorrecta, horario tomado, rangos, RN-16, RN-17) no son fallas: se muestran en el campo o en el aviso flotante, con el texto que va a devolver la API.
- Sin ubicación ni notificaciones, la asistencia sigue con su estado, la dirección y la llamada (RNF-DIS-05).

## Recorrido 1 — Cliente (Ana)

| # | Paso en la app | Respuesta simulada (servicio) | Endpoint en la sección C |
|---|---|---|---|
| 1 | Inicio y catálogo sin ingresar | lista de servicios y profesionales (`prestacionService`, `profesionalService`) | `GET /api/v1/servicios`, `GET /api/v1/profesionales` |
| 2 | «Reservar» un servicio → pide ingresar y vuelve a la reserva (REG-09) | intención guardada 30 minutos (`intencionService`) | — (queda en el cliente) |
| 3 | Ingresar con la cuenta de Ana | credenciales válidas; con un error, «El correo o la contraseña no son correctos.» (`cuentaService`) | `POST /api/v1/sesiones` |
| 4 | Elegir animal, día y hora, y confirmar | horarios libres según la jornada; la reserva ocupa el horario (`agendaService`) | `GET /api/v1/turnos/disponibilidad`, `POST /api/v1/turnos` |
| 5 | Turnos → ver, reprogramar o cancelar | el turno cambia de estado (`agendaService`) | `GET /api/v1/turnos`, `PUT …/{id}/horario`, `POST …/{id}/cancelacion` |
| 6 | Avisos → leer y firmar el consentimiento de la castración de Mishi | consentimiento «Firmado» (`consentimientoService`) | `GET /api/v1/turnos/consentimientos-pendientes`, `POST /api/v1/turnos/{id}/consentimiento` |
| 7 | Animales → Toby → carné e historia | vacunas y resúmenes firmados; un adjunto se ve con acceso temporal de 5 minutos (`vacunaService`, `historiaService`) | `GET /api/v1/animales/{id}/carnet`, `GET /api/v1/animales/{id}/historia` |
| 8 | Urgencias → pedir asistencia | solicitud con nivel y estado; se puede informar que empeoró (`asistenciaService`) | `POST /api/v1/asistencias`, `POST …/{id}/empeoramiento` |
| 9 | Perfil → Preferencias | avisos opcionales y canales; texto genérico en la pantalla bloqueada (PM-03) (`comunicacionesService`) | `GET/PUT /api/v1/comunicaciones/preferencias` |

## Recorrido 2 — Veterinario (Dra. Ferreira)

| # | Paso en la app | Respuesta simulada (servicio) | Endpoint en la sección C |
|---|---|---|---|
| 1 | Ingresar con la cuenta de Ferreira | sesión de Veterinario, que se cierra a los 15 minutos en segundo plano (PM-02) (`cuentaService`, `sesionService`) | `POST /api/v1/sesiones` |
| 2 | Agenda de hoy → turno de Toby | turnos del día con estado y servicios anteriores (`agendaService`) | `GET /api/v1/veterinario/agenda`, `GET …/animales/{id}/servicios-anteriores` |
| 3 | «Marcar la llegada» (en la clínica la marca Recepción) | estado «En espera»; aviso «Toby está en espera» (`agendaService`, `avisoVeterinarioService`) | `POST /api/v1/turnos/{id}/llegada` |
| 4 | «Iniciar atención» → consulta en borrador | consulta abierta; aviso «Consulta abierta» (`consultaService`) | `POST /api/v1/veterinario/turnos/{turnoId}/consulta`, `PUT …/consultas/{id}` |
| 5 | Registrar una vacuna, también adelantada | con dosis adelantada pide justificación (RN-16) (`vacunaService`) | `POST /api/v1/veterinario/consultas/{id}/vacunas` |
| 6 | Firmar con la contraseña | rechaza la contraseña incorrecta y la alergia sin confirmar (RN-17); después, registro firmado (`consultaService`) | `POST /api/v1/veterinario/consultas/{id}/firma` |
| 7 | Enmendar la consulta firmada | enmienda con justificación (`consultaService`) | `POST /api/v1/veterinario/consultas/{id}/enmiendas` |
| 8 | Asistencias → «Ofrecérmela» (botón de demostración) → aceptar | aviso esencial «Asistencia ofrecida»; estados aceptada, en camino y finalizada (`asistenciaService`) | `GET /api/v1/veterinario/asistencias`, `POST …/{id}/aceptacion`, `…/rechazo` |
| 9 | Perfil | ficha en lectura y permisos del teléfono (`profesionalService`) | `GET /api/v1/cuentas/yo`, `GET /api/v1/profesionales/{id}` |

## Comprobación

- Repetir cada recorrido dos veces seguidas, reiniciando la demostración en el medio: los dos resultados tienen que ser iguales.
- `tsc --noEmit` y `npm run revisar` sin errores. La pantalla de error se probó en la web con una ruta temporal que fallaba a propósito; esa ruta se borró.
