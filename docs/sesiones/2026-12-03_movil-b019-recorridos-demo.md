# Sesión 2026-12-03 (6) — B-019: recorridos móviles de demostración

Rama: `eric/sesion-2026-12-03-movil-b019`, desde `eric/sesion-2026-12-03-movil-b018`. El PR de B-018 todavía no se había mezclado.

## Contexto
- La rama `eric/sesion-2026-12-03-movil-b018` se subió a GitHub, con todo lo hecho desde el diseño E hasta B-018, para abrir un solo PR contra `desarrollo`. En esta PC no está el CLI `gh`: Eric abre el PR desde el navegador.

## Qué se hizo
- `docs/analisis/RECORRIDOS_MOVILES_DEMO.md` (nuevo):
  - dos recorridos, Cliente (Ana, 9 pasos) y Veterinario (Ferreira, 9 pasos);
  - en cada paso, la respuesta simulada, el servicio que la da y el endpoint de la API que la reemplaza en la sección C. Los endpoints se tomaron de los controladores de `api/Veterinaria.Api`;
  - cómo repetir los recorridos y cuál es la alternativa visual ante errores.
- **Datos repetibles:**
  - `services/demoService.ts` (nuevo) recarga la app y así vuelven los datos iniciales. En la web navega al Inicio; en el celular usa `DevSettings.reload`, que solo funciona en modo desarrollo;
  - Ingresar suma el botón «Reiniciar la demostración» en la tarjeta de cuentas de prueba.
- **Alternativa ante errores:** `components/ErrorPantalla.tsx` (nuevo), conectado como `ErrorBoundary` en `app/_layout.tsx`. Si una pantalla falla, en vez de la pantalla roja o en blanco aparece «Algo no salió bien», con «Reintentar» y «Reiniciar la app». No muestra el detalle técnico (RNF-USA-02, PM-04).

## Pruebas
- `tsc --noEmit` sin errores. `npm run revisar`: 95 archivos, sin hallazgos.
- Chrome:
  - una ruta temporal que fallaba a propósito mostró la pantalla de error con los dos botones. La ruta se borró;
  - «Reiniciar la demostración» volvió al Inicio con los datos iniciales, sin errores en la consola.

## Cómo probarlo
1. Hacer el recorrido 1 o el 2 de `RECORRIDOS_MOVILES_DEMO.md`.
2. Cerrar sesión → Ingresar → «Reiniciar la demostración». Repetir el recorrido: tiene que dar lo mismo.
3. En el celular, con Expo en modo desarrollo, el botón recarga la app.

## Falta
- B-020: revisar la sección B y preparar la integración con la API.
- Mezclar el PR de B-018 y después el de B-019 contra `desarrollo`, con el CI en verde.
- En una versión instalable, sin modo desarrollo, el botón de reinicio no aparece: hay que cerrar y abrir la app.
