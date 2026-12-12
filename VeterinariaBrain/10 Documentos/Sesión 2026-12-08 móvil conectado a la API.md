---
tipo: sesión
fuente: "docs/sesiones/2026-12-08_movil-api.md"
tags: [sesion]
---
# Sesión 2026-12-08 móvil conectado a la API

> Fuente: `docs/sesiones/2026-12-08_movil-api.md`

Diego, con Claude, conectó la app móvil a la API (C-033) en 7 tramos, con el mismo criterio que Blazor:
- **Base:** `services/api/` con el cliente HTTP (token, renovación, Problem Details), los tokens en `expo-secure-store` y la dirección en `EXPO_PUBLIC_API_URL`.
- **Pantallas:** catálogo, cuenta, animales con foto, reserva y turnos, consulta e historia del veterinario, historia y consentimiento del cliente, cuenta corriente (CLI-12), carné, internación, preferencias y Mi cuenta en lectura.
- **API:** el perfil `movil` (Blazor por https y el celular por http en la red local) y `RequiereConsentimiento` en el catálogo público.
- **CI:** job `movil` con tipos y accesibilidad.

Después, a pedido de Diego, se terminó **Blazor** (tramos 8 a 13): internación, asistencia, comunicaciones, inventario, administración (servicios y tarifas, personal, ausencias y feriados, parámetros, guardia, boxes, consentimiento, auditoría, derechos) y Mi cuenta, con `PUT cuentas/yo` y `yo/contrasena` nuevos en la API. Quedan en memoria los indicadores del Administrador, la edición de jornadas y la asistencia del móvil. Todo está en el PR #59, que se mezcla después del #58 ([[Sesión 2026-12-07 base, API, seguridad y Blazor]]).

Parte de [[Mapa Historial]].

## Documentos relacionados
- [[Matriz de requisitos]]
- [[Plan de tareas]]
