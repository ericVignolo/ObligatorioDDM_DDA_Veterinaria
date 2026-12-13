---
tipo: sesión
fuente: "docs/sesiones/2026-12-11_jornadas-indicadores.md"
tags: [sesion]
---
# Sesión 2026-12-11 horarios e indicadores

> Fuente: `docs/sesiones/2026-12-11_jornadas-indicadores.md`

Diego, con Claude, conectó lo último de Blazor que quedaba en memoria antes de la entrega:
- **Horario semanal (RF-ADM-04):** `GET`/`PUT /api/v1/admin/profesionales/{id}/jornada`, con validación de superposiciones, de descansos dentro de la jornada y de turnos activos que quedarían afuera (409). Editor por filas en `/panel/admin/horarios`.
- **Indicadores (RF-ADM-07):** `GET /api/v1/admin/indicadores`, con ocupación, ingresos sin anulados, ausencias y rotación de stock, calculados con la base de datos.

Sigue a [[Sesión 2026-12-08 móvil conectado a la API]]. PR #60.
