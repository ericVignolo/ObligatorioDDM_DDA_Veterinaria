# Sesión 2026-12-03 (5) — B-018: accesibilidad, tamaños y privacidad en la app móvil

Rama: `eric/sesion-2026-12-03-movil-b018`, desde `eric/sesion-2026-12-03-movil-b017`.

Eric confirmó que «Permitir ubicación» de B-017 funciona en el celular.

## Decisiones de Eric
Las dos son reglas de privacidad (requerimiento no funcional) y quedan anotadas en `MATRIZ_REQUISITOS.md`:
- **Sesión (PM-02, precisión de RNF-SEG-03):** la sesión del Veterinario se cierra si la app queda 15 minutos o más en segundo plano. El Cliente no tiene límite.
- **Pantalla bloqueada (PM-03, precisión de RNF-SEG-14):** las notificaciones solo dicen el tipo, sin nombre del animal, datos clínicos ni dirección.

## Qué se hizo
- `ESPECIFICACION_ACCESIBILIDAD.md`: nueva sección «Aplicación móvil (B-018)» con AM-01 a AM-09 (accesibilidad) y PM-01 a PM-05 (privacidad en el teléfono).
- Auditoría: todos los `Pressable` tenían rol y nombre, las imágenes tenían descripción y no había `console.*` ni datos guardados en el teléfono. Se corrigió:
  - `Campo`: el error se anuncia al aparecer (AM-04). Las contraseñas no llevan mayúscula automática, autocorrector ni corrector ortográfico (AM-08).
  - `Casilla`: tocar el texto también marca la casilla (AM-06). Un enlace dentro del texto sigue abriendo su documento sin marcarla.
  - `Esqueleto`: con «reducir movimiento» del teléfono queda quieto (AM-07).
- Sesión:
  - `services/sesionService.ts` (nuevo) tiene la regla `debeCerrarPorInactividad`;
  - `SesionContext` escucha `AppState` y, al volver del segundo plano, cierra la sesión si corresponde y guarda el motivo;
  - `components/CierrePorInactividad.tsx` (nuevo) lleva a Ingresar con un aviso, e Ingresar muestra el motivo hasta que se vuelve a ingresar.
- `services/notificacionService.ts` (nuevo): los 13 textos de pantalla bloqueada que usará la API. El perfil del Veterinario y las preferencias del Cliente muestran un ejemplo.
- `scripts/revisarAccesibilidad.js` y `npm run revisar`: una revisión estática de AM-01, AM-03 y PM-04 que falla si alguien agrega un botón sin rol ni nombre, una imagen sin descripción o un `console.log`.

## Pruebas
- `tsc --noEmit` sin errores.
- `npm run revisar`: 93 archivos, sin hallazgos. Con un archivo de prueba que rompía las tres reglas encontró los 4 errores y salió con código 1; ese archivo se borró.
- Node: el cierre por inactividad se probó en 5 casos (15 minutos justos, 14:59, Cliente, sin segundo plano, sin sesión). Los 13 textos de pantalla bloqueada no tienen nombres, números ni datos clínicos.
- Chrome, en Registro, sin errores en la consola: tocar el texto marca la casilla, el enlace del texto abre el documento sin marcarla y los campos de contraseña tienen los atributos de AM-08.

## Cómo probarlo en el celular
1. Ingresar como Ferreira, mandar la app a segundo plano más de 15 minutos y volver: aparece Ingresar con el motivo. Como Ana no pasa nada.
2. Para probarlo rápido, bajar un momento `MINUTOS_INACTIVIDAD_VETERINARIO` en `sesionService.ts` (no hacer commit de ese cambio).
3. Activar TalkBack o VoiceOver y recorrer Ingresar, Registro (tocar el texto de una casilla) y un formulario con error.
4. Activar «reducir movimiento» y ver que la carga queda quieta. Subir la letra del sistema y ver que nada se corta.

## Falta
- Auditoría con lector de pantalla y medición de contraste en el celular (manual).
- Notificaciones push reales con la API, usando `notificacionService` (instalar `expo-notifications` requiere autorización).
- Orden de los PR, encadenados: diseño E → B-015 → B-016 → B-017 → B-018.
