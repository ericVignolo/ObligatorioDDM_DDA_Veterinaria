---
tipo: pagina
app: desktop
fuente: "desktop/Veterinaria.Blazor/Components/Pages/AdminPersonal.razor"
tags: [codigo, pagina, desktop]
generado: true
---
# AdminPersonal

> Fuente: `desktop/Veterinaria.Blazor/Components/Pages/AdminPersonal.razor` · Nota generada por `_scripts/actualizar_codigo.py`; no editar a mano.

**Ruta:** `/panel/admin/personal`

A-027, RF-ADM-01: cuentas del personal, roles y bloqueo. Sección C, tramo 12: con la API. Al cambiar el rol o bloquear, la API cierra las sesiones de esa cuenta; siempre queda un Administrador activo.

**Tareas:** A-027

**Requisitos y decisiones:** RF-ADM-01

Parte de [[Mapa Código]] · [[Carpeta desktop]]

## Usa
- [[AdministracionApiService]]
- [[Cuenta]]
- [[Profesional]]
- [[ProfesionalService]]
- [[RequierePersonal]]
- [[SesionService]]
