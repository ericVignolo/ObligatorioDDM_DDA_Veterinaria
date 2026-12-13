---
tipo: pagina
app: desktop
fuente: "desktop/Veterinaria.Blazor/Components/Pages/DosPasos.razor"
tags: [codigo, pagina, desktop]
generado: true
---
# DosPasos

> Fuente: `desktop/Veterinaria.Blazor/Components/Pages/DosPasos.razor` · Nota generada por `_scripts/actualizar_codigo.py`; no editar a mano.

**Ruta:** `/panel/dos-pasos`

RNF-SEG-04: el Administrador no usa sus funciones sin la verificación en dos pasos. Se activa con una app autenticadora del celular; la API guarda la clave y, al activarla, cierra las sesiones para volver a ingresar.

**Requisitos y decisiones:** RNF-SEG-04

Parte de [[Mapa Código]] · [[Carpeta desktop]]

## Usa
- [[RequierePersonal]]
- [[SegundoFactorApiService]]
- [[SesionService]]
