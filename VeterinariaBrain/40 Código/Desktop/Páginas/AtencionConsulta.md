---
tipo: pagina
app: desktop
fuente: "desktop/Veterinaria.Blazor/Components/Pages/AtencionConsulta.razor"
tags: [codigo, pagina, desktop]
generado: true
---
# AtencionConsulta

> Fuente: `desktop/Veterinaria.Blazor/Components/Pages/AtencionConsulta.razor` · Nota generada por `_scripts/actualizar_codigo.py`; no editar a mano.

**Ruta:** `/panel/consulta/{TurnoId:int}`

Atención clínica con la API (sección C, tramo 6, CU-VET-01): inicia o retoma la consulta del turno, guarda borradores con control de versión (RNF-CON-05), registra vacunas, insumos y adjuntos, y firma con la contraseña (RN-12, RN-13, RN-20). Las reglas las aplica la API.

**Tareas:** A-021, A-022

**Requisitos y decisiones:** CU-VET-01, RF-VET-03, RF-VET-04, RF-VET-06, RN-12, RN-13, RN-15, RN-16, RN-17, RN-20, RN-27, RN-40, RNF-CON-05

Parte de [[Mapa Código]] · [[Carpeta desktop]]

## Usa
- [[Animal]]
- [[AplicacionFormulario]]
- [[Articulo]]
- [[AtencionApiService]]
- [[Consulta]]
- [[ConsultaApi]]
- [[ConsultaFormulario]]
- [[ConsumoFormulario]]
- [[FirmaConsulta]]
- [[MotivoFormulario]]
- [[Prestacion]]
- [[RegistroClinico]]
- [[RequierePersonal]]
- [[ServiciosAnteriores]]
- [[SesionService]]
