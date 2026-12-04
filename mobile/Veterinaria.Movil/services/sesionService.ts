import type { Rol } from '../types/Usuario';

// PM-02 (decisión de Eric, 2026-12-03; apoya RNF-SEG-03): la sesión del Veterinario se cierra si la app queda
// este tiempo o más en segundo plano, porque ve historias clínicas. El Cliente no tiene límite.
// En la sección C lo refuerza la expiración corta del token de la API.
export const MINUTOS_INACTIVIDAD_VETERINARIO = 15;

export const MENSAJE_CIERRE_POR_INACTIVIDAD = `Cerramos tu sesión porque la app estuvo más de ${MINUTOS_INACTIVIDAD_VETERINARIO} minutos en segundo plano. Ingresá de nuevo.`;

// desde: cuándo pasó a segundo plano (milisegundos); null si nunca pasó.
export function debeCerrarPorInactividad(rol: Rol | undefined, desde: number | null, ahora: number): boolean {
  if (rol !== 'Veterinario' || desde === null) return false;
  return ahora - desde >= MINUTOS_INACTIVIDAD_VETERINARIO * 60 * 1000;
}
