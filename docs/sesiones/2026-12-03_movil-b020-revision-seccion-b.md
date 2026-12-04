# Sesión 2026-12-03 (7) — B-020: revisión de la sección B y preparación de la integración

Rama: `eric/sesion-2026-12-03-movil-b020`, desde `eric/sesion-2026-12-03-movil-b019`. Solo documentación: no se tocó código.

## Qué se hizo
- `docs/analisis/REVISION_SECCION_B.md` (nuevo):
  1. el estado de las tareas B: B-002 (Figma) y B-003 (sistema visual) siguen abiertas;
  2. la paridad funcional, RF por RF, del Cliente (25) y del Veterinario (17) en el móvil;
  3. los estados del móvil comparados con las constantes de la API: **coinciden en los 7 grupos**;
  4. los contratos previstos para C-033: sesión y tokens, fechas ISO, `ProblemDetails`, SignalR en `/hubs/avisos`, notificaciones push y el endpoint de servicios anteriores;
  5. los próximos pasos.
- `PLAN_TAREAS_PROYECTO.md`: B-020 marcada con una nota.

## Hallazgos importantes
- Estos RF **no están en el móvil**:
  - Cliente: CLI-12, CLI-13, CLI-14, CLI-15, CLI-16, CLI-17 y CLI-19;
  - Veterinario: VET-03, VET-05, VET-08, VET-14 y VET-15.
- De esos, CLI-12, CLI-15, CLI-17, VET-05 y VET-08 **no se encontraron tampoco en Blazor ni en la API**. La búsqueda fue por palabra clave, así que hay que confirmarlo.
- Hay que decidir con Diego si se hacen, se dejan en el escritorio o se recortan con el Plan B.
- VET-14 (trabajar sin conexión) choca con PM-01 (nada guardado en el teléfono) mientras dure la sección B.

## Falta
- Decidir con Diego los RF de arriba y el destino de B-002 y B-003.
- Mezclar los PR en orden: B-018 → B-019 → B-020, con el CI en verde.
- C-033: empezar por la sesión y el cliente HTTP.
