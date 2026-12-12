import type { SeguimientoInternacion } from '../types/Internacion';
import { desdeApi } from '../utils/fechasApi';
import { api } from './api/apiCliente';
import { obtenerPorId as obtenerAnimal } from './animalService';

// Seguimiento de internación del Cliente, solo lectura (B-011, RF-CLI-09, CU-CLI-08), con la API (C-033, tramo 7):
// GET /api/v1/mis-internaciones (lista) y GET /api/v1/mis-internaciones/{id} (con las novedades visibles).
// La API filtra lo interno (RN-23) y muestra la evolución final recién con el alta (RN-25). Sin tiempo real:
// las novedades se ven al actualizar (RNF-DIS-04).

type NovedadApi = { id: number; texto: string; visible: boolean; rectificaId: number | null; fecha: string; autor: string };
type InternacionApi = {
  id: number;
  animalId: number;
  estado: string;
  motivo: string;
  fechaAdmision: string;
  evolucionFinal: string;
  indicacionesDomicilio: string;
  fechaAlta: string | null;
  novedades: NovedadApi[];
};

const porAnimal = new Map<number, SeguimientoInternacion[]>();

function aSeguimiento(i: InternacionApi): SeguimientoInternacion {
  const fechaAlta = desdeApi(i.fechaAlta);
  return {
    id: i.id,
    estado: i.estado === 'Alta' ? 'Alta' : i.estado === 'Internado' ? 'Internado' : 'Admitida',
    motivo: i.motivo,
    fechaAdmision: desdeApi(i.fechaAdmision) ?? 0,
    alta: i.estado === 'Alta' && fechaAlta !== null ? { fecha: fechaAlta, veterinario: 'la clínica', evolucionFinal: i.evolucionFinal, indicaciones: i.indicacionesDomicilio } : null,
    novedades: (i.novedades ?? [])
      .filter((n) => n.visible !== false)
      .map((n) => ({ id: n.id, texto: n.texto, fecha: desdeApi(n.fecha) ?? 0, autorNombre: n.autor, rectificaId: n.rectificaId ?? 0 }))
      .sort((a, b) => b.fecha - a.fecha || b.id - a.id),
  };
}

// Las internaciones de los animales del cliente, cada una con sus novedades visibles.
export async function cargarInternaciones(): Promise<string | null> {
  const r = await api.get<InternacionApi[]>('api/v1/mis-internaciones');
  if (!r.exito || !r.valor) return r.mensaje;
  const validas = r.valor.filter((i) => i.estado !== 'Anulada');
  const detalles = await Promise.all(validas.map((i) => api.get<InternacionApi>(`api/v1/mis-internaciones/${i.id}`)));
  porAnimal.clear();
  validas.forEach((i, n) => {
    const detalle = detalles[n].exito && detalles[n].valor ? detalles[n].valor! : i;
    const lista = porAnimal.get(i.animalId) ?? [];
    lista.push(aSeguimiento(detalle));
    porAnimal.set(i.animalId, lista);
  });
  return null;
}

// Abiertas y altas de un animal del cliente, de la más reciente a la más antigua. Si no es suyo, lista vacía (RN-18).
export function seguimientoDe(animalId: number, clienteId: number): SeguimientoInternacion[] {
  if (!obtenerAnimal(animalId, clienteId)) return [];
  return [...(porAnimal.get(animalId) ?? [])].sort((a, b) => b.fechaAdmision - a.fechaAdmision);
}
