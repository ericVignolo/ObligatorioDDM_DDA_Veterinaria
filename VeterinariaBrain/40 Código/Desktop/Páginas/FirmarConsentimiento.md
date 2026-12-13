---
tipo: pagina
app: desktop
fuente: "desktop/Veterinaria.Blazor/Components/Pages/FirmarConsentimiento.razor"
tags: [codigo, pagina, desktop]
generado: true
---
# FirmarConsentimiento

> Fuente: `desktop/Veterinaria.Blazor/Components/Pages/FirmarConsentimiento.razor` · Nota generada por `_scripts/actualizar_codigo.py`; no editar a mano.

**Ruta:** `/consentimiento/{TurnoId:int}`

A-025, CU-CLI-10, con la API (sección C, tramo 6): el responsable lee y acepta (o rechaza) el consentimiento del procedimiento. Es independiente de Términos y Privacidad (RN-43). Mecanismo: casilla + nombre completo (P-RC-06). La API controla que el turno sea propio (RN-18) y guarda versión, fecha, canal y huella.

**Tareas:** A-025

**Requisitos y decisiones:** CU-CLI-10, RN-18, RN-43

Parte de [[Mapa Código]] · [[Carpeta desktop]]

## Usa
- [[Animal]]
- [[AtencionApiService]]
- [[Consentimiento]]
- [[ConsentimientoFormulario]]
- [[Prestacion]]
- [[RequiereSesion]]
- [[SesionService]]
- [[Turno]]
