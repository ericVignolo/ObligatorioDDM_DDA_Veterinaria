# Capturas de diseño de la app móvil (B-002)

Diseño definitivo: diseño E con la paleta de la Opción C (DT-DIS-02, `docs/contexto-base/CONTEXTO_BASE.md`).
Son capturas de la app real, de 390 × 844 a escala 2 (780 × 1688), en tema claro y oscuro. Se usan como referencia de diseño y como base de las pantallas de Figma.

## Cómo regenerarlas
1. `npx expo start --web --port 8099` en `mobile/Veterinaria.Movil`.
2. En otra terminal, `node scripts/capturarPantallas.mjs`. Recorre las pantallas con Chrome sin ventana y reemplaza los PNG.

Antes de cada recorrido el guion recarga la app, así que los datos son siempre los de demostración (B-019).

## Pantallas (la misma numeración en `claro/` y `oscuro/`)

| # | Pantalla | Rol |
|---|---|---|
| 01–05 | Inicio, Servicios, Detalle de servicio, Urgencias, Ingresar | Visitante |
| 06–14 | Inicio, Mis animales, Ficha del animal, Turnos, Reserva (paso 1), Avisos, Perfil, Preferencias, Pedir asistencia | Cliente (Ana) |
| 15–20 | Agenda, Detalle de turno, Consulta (borrador), Asistencias, Avisos, Perfil | Veterinario (Dra. Ferreira) |

## Límites
- Cada captura muestra la parte visible de la pantalla, no la pantalla completa con desplazamiento.
- Los estados de error, carga y vacío no tienen captura propia. Están en las pantallas de Figma y en `ESPECIFICACION_ACCESIBILIDAD.md`.
