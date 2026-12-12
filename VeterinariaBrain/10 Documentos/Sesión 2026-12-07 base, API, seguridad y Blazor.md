---
tipo: sesión
fuente: "docs/sesiones/2026-12-07_base-api-seguridad-blazor.md"
tags: [sesion]
---
# Sesión 2026-12-07 base, API, seguridad y Blazor

> Fuente: `docs/sesiones/2026-12-07_base-api-seguridad-blazor.md`

Diego, con Claude, resolvió los tres primeros puntos del PDF de pendientes de Eric:
- **Base de datos:** la migración `Archivos`, con la foto del animal y los adjuntos en la base, el documento único (A-04) y la semilla D-CAT-05; además, el usuario de MySQL `vitalia_api`.
- **API:** la foto del animal y los adjuntos con un enlace temporal de 5 minutos; las decisiones sobre los 12 RF del móvil.
- **Seguridad:** C-02, C-03, X-01 y A-05, registrados en DT-SEG-03.

Después empezó a conectar Blazor con la API por tramos. Cada `XxxApiService` hereda del servicio en memoria y se registra en su lugar. Quedaron listos los 7 tramos: la sesión, el área pública, la cuenta, «Mis animales», los turnos (cliente y Recepción), la consulta del veterinario con historia y consentimiento (`AtencionApiService`) y el cobro (`CobroApiService`). Falta el móvil. Todo está en el PR #58.

Parte de [[Mapa Historial]].

## Documentos relacionados
- [[Matriz de requisitos]]
- [[Plan de tareas]]
