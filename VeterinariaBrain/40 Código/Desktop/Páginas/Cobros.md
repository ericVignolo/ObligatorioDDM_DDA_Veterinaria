---
tipo: pagina
app: desktop
fuente: "desktop/Veterinaria.Blazor/Components/Pages/Cobros.razor"
tags: [codigo, pagina, desktop]
generado: true
---
# Cobros

> Fuente: `desktop/Veterinaria.Blazor/Components/Pages/Cobros.razor` · Nota generada por `_scripts/actualizar_codigo.py`; no editar a mano.

**Ruta:** `/panel/cobros`

A-023: el cobro es presencial. Recepción registra los cobros y emite el comprobante (RF-REC-05); el Administrador anula comprobantes con una nota de crédito (RN-34). No hay pago en línea (DT-ALC-02). Sección C, tramo 7: todo viene de la API, que calcula lo cobrado, el saldo y el estado de cada cargo.

**Tareas:** A-023

**Requisitos y decisiones:** RF-REC-05, RN-32, RN-34, RN-35

Parte de [[Mapa Código]] · [[Carpeta desktop]]

## Usa
- [[Animal]]
- [[AnulacionFormulario]]
- [[CobroApiService]]
- [[CobroFormulario]]
- [[NotaCredito]]
- [[Pago]]
- [[RequierePersonal]]
- [[SesionService]]
