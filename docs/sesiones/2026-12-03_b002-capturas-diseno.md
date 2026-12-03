# Sesión 2026-12-03 (9) — B-002: capturas de diseño de la app móvil

Rama: `eric/sesion-2026-12-03-b002-capturas`, desde `desarrollo`.

## Qué se hizo
- `mobile/Veterinaria.Movil/scripts/capturarPantallas.mjs` (nuevo):
  - maneja Chrome sin ventana por el protocolo de depuración, sin dependencias nuevas;
  - recorre 20 pantallas del Visitante, del Cliente y del Veterinario, en claro y en oscuro;
  - las guarda en `design/vitalia/capturas/movil/`: 40 PNG, unos 4,6 MB.
- `design/vitalia/capturas/README.md`: lista de pantallas y cómo regenerarlas.
- Corrección de diseño encontrada en las capturas: en tema oscuro, el encabezado de las pantallas apiladas tenía la línea inferior por defecto de React Navigation, que se veía blanca. Se quitó con `headerShadowVisible: false` en `app/_layout.tsx`, como en las pestañas.

## Por qué no se usaron capturas de la extensión de Chrome
La extensión tapaba con un bloque gris algunos títulos de sección, aunque el texto estaba bien en el DOM. Las capturas con Chrome sin ventana salen limpias y se pueden repetir.

## Falta
- **Pantallas en Figma** de los recorridos principales. Eric tiene que conectar su cuenta de Figma con Claude (autorización OAuth); después se arman las pantallas a partir de estas capturas.
- Con eso se cierra B-002 en `PLAN_TAREAS_PROYECTO.md`.
