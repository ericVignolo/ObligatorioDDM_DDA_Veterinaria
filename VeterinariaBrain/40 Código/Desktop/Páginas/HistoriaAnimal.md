---
tipo: pagina
app: desktop
fuente: "desktop/Veterinaria.Blazor/Components/Pages/HistoriaAnimal.razor"
tags: [codigo, pagina, desktop]
generado: true
---
# HistoriaAnimal

> Fuente: `desktop/Veterinaria.Blazor/Components/Pages/HistoriaAnimal.razor` · Nota generada por `_scripts/actualizar_codigo.py`; no editar a mano.

**Ruta:** `/animales/{Id:int}/historia`

Historia clínica para el cliente con la API (sección C, tramo 6, RF-CLI-05, RF-CLI-08, CU-CLI-05): solo lectura y solo consultas firmadas de sus animales (RN-12, RN-18). Los adjuntos se abren con un enlace temporal de 5 minutos (RNF-SEG-07).

**Requisitos y decisiones:** CU-CLI-05, RF-CLI-05, RF-CLI-08, RN-12, RN-18, RNF-SEG-07

Parte de [[Mapa Código]] · [[Carpeta desktop]]

## Usa
- [[Animal]]
- [[AnimalService]]
- [[AtencionApiService]]
- [[Consulta]]
- [[FotoAnimal]]
- [[RegistroClinico]]
- [[RequiereSesion]]
- [[SesionService]]
