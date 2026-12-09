---
tipo: componente
app: desktop
fuente: "desktop/Veterinaria.Blazor/Components/EstadoConsentimiento.razor"
tags: [codigo, componente, desktop]
generado: true
---
# EstadoConsentimiento

> Fuente: `desktop/Veterinaria.Blazor/Components/EstadoConsentimiento.razor` · Nota generada por `_scripts/actualizar_codigo.py`; no editar a mano.

Estado del consentimiento informado de un turno (A-025, RN-10). No muestra nada si el servicio no lo pide. Con la API la página pasa el estado que leyó (EstadoApi); sin ese dato no se muestra nada, para no confundir con el estado en memoria.

**Tareas:** A-025

**Requisitos y decisiones:** RN-10

Parte de [[Mapa Código]] · [[Carpeta desktop]]

## Usa
- [[AgendaService]]
- [[Consentimiento]]
- [[ConsentimientoService]]
- [[Turno]]

## Usado por (si cambia, revisar estos)
- [[AgendaRecepcion]]
- [[Turnos]]

## En las otras aplicaciones
- [[EstadoConsentimiento (Móvil)]]
