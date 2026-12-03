# Especificación de accesibilidad y adaptación de escritorio (A-029)

Requisitos cubiertos: RNF-USA-03 a RNF-USA-07, RN-44 y WCAG 2.1 AA, en los límites de un prototipo de sección A.
Las advertencias comunes (autoridad de la API, límites de los prototipos) están en `CONTEXTO_BASE.md`, sección 3.1.

## Reglas aplicadas

| Id | Regla | Criterio WCAG | Dónde |
|---|---|---|---|
| AC-01 | Enlace «Saltar al contenido» como primer elemento enfocable; lleva el foco a `<main id="contenido-principal">`. | 2.4.1 | `MainLayout.razor`, `app.css` |
| AC-02 | Puntos de referencia: `<header>`, `<nav aria-label="Navegación principal">`, `<main>`. | 1.3.1, 2.4.1 | `MainLayout`, `NavMenu` |
| AC-03 | Botón del menú con nombre accesible. | 4.1.2 | `NavMenu.razor` |
| AC-04 | Foco visible en todo elemento interactivo (contorno de 3 px, blanco sobre la barra lateral). | 2.4.7 | `app.css` |
| AC-05 | Texto atenuado `.text-muted` con contraste ≥ 4,5:1 sobre fondo blanco. | 1.4.3 | `app.css` |
| AC-06 | Toda tabla tiene título (`caption` visible u oculto, o `aria-label`) y se desplaza dentro de `.table-responsive`. | 1.3.1, 1.4.10 | vistas con tablas |
| AC-07 | Todo campo tiene etiqueta (`label for`/`id`), o `aria-label`; toda `label for` apunta a un campo existente. | 1.3.1, 3.3.2 | vistas con formularios |
| AC-08 | Los mensajes de resultado de una acción se anuncian (`role="status"` o `role="alert"`). | 4.1.3 | vistas con `alert` dinámico |
| AC-09 | Enlaces que abren otra pestaña llevan `rel="noopener noreferrer"`. | seguridad | `Registro.razor` |
| AC-10 | Textos del sistema (reconexión, error inesperado, aviso de error) en español rioplatense; `lang="es-UY"`. | 3.1.1 | `ReconnectModal`, `app.css`, `App.razor` |
| AC-11 | Se respeta `prefers-reduced-motion`. | 2.3.3 | `app.css` |
| AC-12 | Por debajo de 641 px, botones y campos miden al menos 44 px; las casillas se agrandan; el contenido no desborda. | 2.5.5, 1.4.10 | `app.css` |
| AC-13 | Por encima de 1600 px el contenido se limita a 1400 px. | RNF-USA-06 | `app.css` |
| AC-14 | La impresión oculta el enlace de salto y la navegación. | — | `app.css` |

## Verificación

- Automática: `tests/Veterinaria.Tests/AccesibilidadTests.cs` lee los `.razor` y el CSS y falla si se pierde alguna de las reglas AC-01 a AC-12 (revisión estática, no ejecuta el navegador).
- Manual (Eric, con F5): recorrer con Tab sin mouse, probar el enlace de salto, ver el contorno de foco, reducir la ventana a 360 px, comprobar que las tablas se desplazan y que los textos de reconexión están en español.

## Limitaciones conocidas del prototipo

- No se hizo una auditoría con lector de pantalla (NVDA/VoiceOver) ni una medición de contraste de todos los colores; solo la de `.text-muted` y los colores de foco.
- `NavMenu` usa un `div` con `onclick` para cerrar el menú en pantallas angostas; funciona con mouse y toque, no es un control con teclado propio.
- Los avisos informativos estáticos no llevan `role`; solo los mensajes que aparecen tras una acción.
- Los colores, íconos y estados de carga se definen en la etapa de diseño (OpenPencil), que puede ajustar contrastes.
- Las pantallas móviles (React Native) tienen sus reglas en la sección siguiente.

## Aplicación móvil (B-018)

Requisitos: RNF-USA-04 y RNF-USA-06 (accesibilidad), RNF-SEG-03 y RNF-SEG-14 (sesión y pantalla bloqueada), RNF-LEG-06 y RNF-LEG-09 (datos y ubicación). Las dos decisiones de sesión y notificaciones son de Eric, del 2026-12-03.

### Accesibilidad

| Id | Regla | Criterio WCAG | Dónde |
|---|---|---|---|
| AM-01 | Todo `Pressable` tiene `accessibilityRole` y un nombre accesible (texto propio o `accessibilityLabel`). | 4.1.2 | componentes y pantallas |
| AM-02 | Área táctil de al menos 48 × 48 (`min-h-12`, o `hitSlop` si el control es más chico). | 2.5.5 | `Boton`, `Campo`, `Casilla`, `Selector`, `Tarjeta` |
| AM-03 | Los íconos son decorativos y quedan fuera del árbol de accesibilidad. Las fotos tienen descripción, salvo las decorativas. | 1.1.1 | `Icono`, `FotoAnimal`, adjuntos |
| AM-04 | Todo campo tiene etiqueta visible y `accessibilityLabel`; el error se anuncia al aparecer (`accessibilityLiveRegion`). | 1.3.1, 3.3.1, 4.1.3 | `Campo` |
| AM-05 | Los avisos tras una acción se anuncian (aviso flotante con `accessibilityLiveRegion`, errores con `role="alert"`). | 4.1.3 | `AvisoContext`, formularios |
| AM-06 | En una casilla, también el texto la marca y desmarca, no solo el cuadrito. | 2.5.5 | `Casilla` |
| AM-07 | La animación de carga respeta «reducir movimiento» del teléfono. | 2.3.3 | `Esqueleto` |
| AM-08 | Los campos de contraseña no ponen mayúscula automática ni autocorrigen, y declaran `autoComplete`. | 1.3.5 | `Campo` |
| AM-09 | Los estados y niveles siempre tienen texto, no solo color (RNF-USA-07). | 1.4.1 | `Insignia`, `NivelAsistencia` |

### Privacidad en el teléfono

| Id | Regla | Dónde |
|---|---|---|
| PM-01 | La sesión y los datos viven solo en memoria. No se guarda nada en el teléfono hasta la sección C, donde los tokens van en `expo-secure-store`. | `SesionContext` |
| PM-02 | La sesión del **Veterinario** se cierra si la app queda 15 minutos o más en segundo plano. Al volver pide ingresar de nuevo y explica por qué. El Cliente no tiene límite. *(Decisión de Eric, 2026-12-03; apoya RNF-SEG-03.)* | `SesionContext`, `sesionService` |
| PM-03 | El texto de una notificación en la pantalla bloqueada es **genérico**: solo el tipo, sin nombre del animal, diagnóstico, dirección ni coordenadas. El detalle se ve al abrir la app. *(Decisión de Eric, 2026-12-03; RNF-SEG-14.)* | `notificacionService` |
| PM-04 | La app no escribe en la consola datos personales, clínicos ni de ubicación (RNF-SEG-11). | todo el código |
| PM-05 | La ubicación se pide recién cuando se usa, explicando para qué, y la app sigue funcionando si se niega (RNF-LEG-09, RNF-DIS-05). | `UbicacionGps`, `PerfilVeterinario` |

### Verificación móvil

- Automática: `tsc --noEmit`, y la revisión estática de AM-01, AM-03 y PM-04 descrita en la bitácora de B-018.
- Manual: TalkBack o VoiceOver en el celular, letra grande del sistema, «reducir movimiento» activado y la app 15 minutos en segundo plano con la cuenta de un veterinario.
