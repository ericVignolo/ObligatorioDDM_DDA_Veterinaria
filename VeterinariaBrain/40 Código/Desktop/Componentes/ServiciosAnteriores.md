---
tipo: componente
app: desktop
fuente: "desktop/Veterinaria.Blazor/Components/ServiciosAnteriores.razor"
tags: [codigo, componente, desktop]
generado: true
---
# ServiciosAnteriores

> Fuente: `desktop/Veterinaria.Blazor/Components/ServiciosAnteriores.razor` · Nota generada por `_scripts/actualizar_codigo.py`; no editar a mano.

Servicios ya realizados del animal, para el Veterinario y Recepción (RF-VET-01 y RF-REC-01, precisión del 2026-12-03). Solo fecha, servicio y profesional: nada clínico, por eso no pide el motivo de P-RC-05. Si se indica el servicio, avisa arriba cuándo se le hizo por última vez.

**Requisitos y decisiones:** RF-REC-01, RF-VET-01

Parte de [[Mapa Código]] · [[Carpeta desktop]]

## Usa
- [[AgendaService]]
- [[PrestacionService]]
- [[ProfesionalService]]
- [[SesionService]]
- [[Turno]]

## Usado por (si cambia, revisar estos)
- [[AgendaRecepcion]]
- [[AgendaVeterinario]]
- [[AtencionConsulta]]
- [[HistoriaClinica]]
- [[TurnoMostrador]]
