# Sesión 2026-12-03 — Diseño E en la app móvil (jerarquía de botones y espacio)

Rama: `eric/sesion-2026-12-03-movil-diseno-e` (desde `desarrollo`).

## Qué se hizo
- Eric revisó en el chat cuatro opciones (A, B, C, D) y armó la **mezcla E**: botones de A, espacio y tarjetas de C, puntos de color en los títulos de B (por tipo), acciones en fila.
- **Modo oscuro afinado** (tono 135, verde 15 %): fondo `#0F1511`, tarjeta `#1E2720`, superficie-2 `#2C3A30`, botón secundario `#304034`, borde `#4A5E4F`, texto suave `#A2B9A8`, principal salvia `#A9CBAA`.
- `Boton`: `secundario` pasa a fondo arena neutro (nuevo color `boton-secundario`); nuevas variantes `terciario` (solo texto) y `terciarioPeligro`.
- `Pantalla`: margen 24 px y separación 20 px. `Tarjeta`: relleno 20 px.
- `Subtitulo` acepta `punto` (primario, aviso, suave, info, acento): punto de color y 36 px sobre la sección.
- Pasaron a terciario: «No, volver», «Ver detalle», «Quitar foto», «Abrir ajustes», «Pedir otro código», «Enviarme otro código», «Quitar mi ubicación», «Volver» y «Cancelar cambio» de la reserva, «Volver a…» de recuperar y «Cancelar» de InformarEmpeoramiento. «Cancelar» del turno es terciario rojo.
- Puntos aplicados en «Servicios destacados» (Inicio) y «Apariencia» (Perfil).
- **Segunda parte:** puntos de sección en Turnos («Próximos turnos» primario, «Pasados y cancelados» suave), Animales («Animales» primario y «Grupos» info, con su cantidad; la tarjeta pasó a un `TarjetaAnimal` local) y Avisos («Asistencia para reevaluar» aviso, «Consentimientos sin firmar» acento, «Vacunas y antiparasitarios» primario, «Cómo te avisamos» suave).
- Nuevo componente `FilaAcciones`: acciones de la tarjeta en fila, alineadas a la derecha y con ancho propio (terciaria primero, principal al final). Se usa en las tarjetas de Avisos («Ver carné» pasa a terciario junto a «Reservar») y en las alertas del carné («Reservar turno»).

## Cómo probarlo
`npx expo start`, Expo Go en el iPhone 15, modo claro y oscuro. Revisar Inicio, Turnos, Animales, Avisos, Perfil y la reserva.

## Verificación
`tsc --noEmit` sin errores. No se probó en pantalla ni en el navegador.

## Falta
- Probar en Expo Go y ajustar lo que no cierre.
- Si queda definitivo: registrar en `Diseño.md` y aplicar a Blazor (A-032) al terminar el móvil.
