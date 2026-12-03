---
tipo: controlador
app: api
fuente: "api/Veterinaria.Api/Controllers/RecepcionController.cs"
tags: [codigo, controlador, api]
generado: true
---
# RecepcionController (API)

> Fuente: `api/Veterinaria.Api/Controllers/RecepcionController.cs` · Nota generada por `_scripts/actualizar_codigo.py`; no editar a mano.

**Ruta:** `api/v1/recepcion`, `clientes`, `disponibilidad`, `turnos`, `animales/{animalId:int}/servicios-anteriores`, `turnos`, `turnos/{id:int}/llegada`, `turnos/{id:int}/ausencia`, `turnos/{id:int}/cancelacion`

Mostrador (A-017, RF-REC-01 a 04). La agenda y los turnos del mostrador los usan Recepción y el Administrador (RN-09);

**Tareas:** A-017

**Requisitos y decisiones:** RF-REC-01, RN-09

Parte de [[Mapa Código]] · [[Carpeta api]]

## Usa
- [[ITurnoService (API)]]
- [[PaginaDto (API)]]
