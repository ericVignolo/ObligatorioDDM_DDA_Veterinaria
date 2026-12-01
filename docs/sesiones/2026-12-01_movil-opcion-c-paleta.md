# Sesión 2026-12-01 — Opción C de paleta en la app móvil (temporal)

Rama: `eric/sesion-2026-12-01-movil-opcion-c` (desde `eric/sesion-2026-11-28-movil-b014`).

## Qué se hizo
- Eric decidió usar la **Opción C «bosque y arena»** como diseño **temporal** de la app móvil (DT-DIS-01 reabierta; la A queda guardada).
- La C se armó y probó el 26/11 como parche, pero no había llegado al repo. Se volvió a aplicar con los mismos valores sobre la rama de B-014.
- `tema/paleta.js`: nueva opción `c` y `OPCION_ACTIVA = 'c'`. Nuevo nombre `activo` (pestaña activa): en A y B vale lo mismo que `primario`; en C es dorado (`#7E5F2A` claro, `#C0A068` oscuro).
- `tema/paleta.d.ts`: admite `'c'`.
- `app/(tabs)/_layout.tsx`: la pestaña activa usa `activo` (el icono activo ya iba relleno).

## Valores principales
- Claro: fondo `#E9E3CF`, superficie `#FDFBF5`, superficie-2 `#DDD5BD`, borde `#968B6E`, texto `#1A241C`, texto suave `#4A5A4B`, primario `#3E5A3F` con texto crema `#F8F4E8`, acento `#7E5F2A`.
- Oscuro: fondo `#0B0F0D`, superficie `#1F2A1F`, superficie-2 `#2B3B2C`, borde `#527353`, texto `#E9E2CE`, texto suave `#A9B39F`, primario `#A9CBAA` con texto `#0B0F0D`, acento `#C0A068`, éxito `#8FC9A0`.
- Estados (aviso, peligro, info): los de la A.

## Cómo probarlo
`npx expo start` y abrir en Expo Go; revisar con el celular en modo claro y oscuro (de día y de noche). Para volver a la A: `OPCION_ACTIVA = 'a'` en `tema/paleta.js`.

## Verificación
`tsc --noEmit` sin errores. Pantallas y componentes no cambian (solo usan nombres de la paleta).

## Falta
- Probar en Expo Go.
- Si la C queda como definitiva: registrarla en `Diseño.md` / `design/vitalia/` y aplicarla a Blazor (A-032) después de terminar el móvil.
