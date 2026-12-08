---
tipo: pagina
app: desktop
fuente: "desktop/Veterinaria.Blazor/Components/Pages/HistoriaClinica.razor"
tags: [codigo, pagina, desktop]
generado: true
---
# HistoriaClinica

> Fuente: `desktop/Veterinaria.Blazor/Components/Pages/HistoriaClinica.razor` · Nota generada por `_scripts/actualizar_codigo.py`; no editar a mano.

**Ruta:** `/panel/historia/{AnimalId:int}`

Historia clínica completa para veterinarios con la API (sección C, tramo 6, A-020, P-RC-05). Sin turno ni internación activos la API pide un motivo; toda lectura queda registrada (RN-40). Recepción y Administración no la ven.

**Tareas:** A-020, A-021

**Requisitos y decisiones:** RF-VET-01, RN-12, RN-40

Parte de [[Mapa Código]] · [[Carpeta desktop]]

## Usa
- [[Animal]]
- [[AtencionApiService]]
- [[Consulta]]
- [[Enmienda]]
- [[EnmiendaFormulario]]
- [[MotivoFormulario]]
- [[RegistroClinico]]
- [[RequierePersonal]]
- [[ServiciosAnteriores]]
