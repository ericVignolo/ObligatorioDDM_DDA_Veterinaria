import type { Prestacion } from '../types/Prestacion';
import { api } from './api/apiCliente';

// Catálogo público desde la API (C-033, tramo 2): GET /api/v1/servicios. Lo que se lee queda guardado acá
// y las pantallas lo siguen consultando con obtenerPublicas y obtenerPorId (ver hooks/useCatalogo.ts).
// La API ya filtra lo público (D-CAT-02/04).

type ServicioApi = {
  id: number;
  nombre: string;
  descripcion: string;
  reservableEnLinea: boolean;
  duracionMinutos: number;
  requiereConsentimiento?: boolean;
  precioReferencia: { importe: number };
};

type Pagina<T> = { items: T[]; totalItems: number };

let catalogo: Prestacion[] = [];

export const aPrestacion = (s: ServicioApi): Prestacion => ({
  id: s.id,
  nombre: s.nombre,
  descripcion: s.descripcion,
  precioDesde: s.precioReferencia?.importe ?? 0,
  reservableEnLinea: s.reservableEnLinea,
  duracionMinutos: s.duracionMinutos || undefined,
  publicado: true,
  requiereConsentimiento: s.requiereConsentimiento === true,
});

// null si salió bien; si no, el mensaje de la API.
export async function cargarCatalogo(): Promise<string | null> {
  const r = await api.get<Pagina<ServicioApi>>('api/v1/servicios?page=1&pageSize=50');
  if (!r.exito || !r.valor) return r.mensaje;
  catalogo = r.valor.items.map(aPrestacion);
  return null;
}

export function obtenerPublicas(): Prestacion[] {
  return catalogo;
}

export function obtenerPorId(id: number): Prestacion | undefined {
  return catalogo.find((p) => p.id === id);
}

export function formatearPrecio(valor: number): string {
  return `$ ${valor.toLocaleString('es-UY', { maximumFractionDigits: 0 })}`;
}
