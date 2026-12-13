// Fechas entre el móvil y la API (C-033). El móvil usa milisegundos; la API, texto ISO 8601 en hora local
// del servidor sin zona («2026-12-08T10:30:00»), como lo guarda MySQL. La conversión se hace solo acá.

const dos = (n: number) => String(n).padStart(2, '0');

// «2026-12-08T10:30:00» → milisegundos (hora local). Acepta también fechas con zona («…Z», «…-03:00»).
export function desdeApi(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const sinZona = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?)?$/.exec(iso);
  if (sinZona) {
    const [, a, m, d, h = '0', mi = '0', s = '0'] = sinZona;
    return new Date(+a, +m - 1, +d, +h, +mi, +s).getTime();
  }
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : ms;
}

// Milisegundos → «2026-12-08T10:30:00» (hora local, sin zona).
export function haciaApi(ms: number): string {
  const f = new Date(ms);
  return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}T${dos(f.getHours())}:${dos(f.getMinutes())}:${dos(f.getSeconds())}`;
}

// Milisegundos → «2026-12-08» (para los parámetros ?fecha= de la API).
export function diaApi(ms: number): string {
  const f = new Date(ms);
  return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
}
