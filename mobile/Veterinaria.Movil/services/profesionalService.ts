import type { FranjaHoraria, Profesional } from '../types/Profesional';
import { api } from './api/apiCliente';

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// Profesionales públicos desde la API (C-033, tramo 2): GET /api/v1/profesionales y /profesionales/{id}
// (el horario viene solo en el detalle). Lo leído queda guardado acá, como en prestacionService.

type TramoApi = { desde: string; hasta: string };
type ProfesionalApi = {
  id: number;
  nombre: string;
  especialidad: string;
  descripcion: string;
  especies: string[];
  servicios: { id: number }[];
  horario?: { dia: string; jornadas: TramoApi[]; descansos: TramoApi[] }[];
};

let profesionales: Profesional[] = [];

const franjas = (dia: number, tramos: TramoApi[]): FranjaHoraria[] =>
  tramos.map((t) => ({ dia, inicio: t.desde.slice(0, 5), fin: t.hasta.slice(0, 5) }));

export function aProfesional(p: ProfesionalApi): Profesional {
  const jornada: FranjaHoraria[] = [];
  const descansos: FranjaHoraria[] = [];
  for (const d of p.horario ?? []) {
    const dia = DIAS.indexOf(d.dia);
    if (dia < 0) continue;
    jornada.push(...franjas(dia, d.jornadas ?? []));
    descansos.push(...franjas(dia, d.descansos ?? []));
  }
  return {
    id: p.id,
    nombre: p.nombre,
    especialidad: p.especialidad,
    descripcion: p.descripcion,
    jornada,
    descansos,
    especies: p.especies ?? [],
    prestacionIds: (p.servicios ?? []).map((s) => s.id),
    publicado: true,
  };
}

// null si salió bien; si no, el mensaje de la API. Trae la lista y el detalle de cada uno (con su horario).
export async function cargarProfesionales(): Promise<string | null> {
  const lista = await api.get<{ items: ProfesionalApi[] }>('api/v1/profesionales?page=1&pageSize=50');
  if (!lista.exito || !lista.valor) return lista.mensaje;
  const detalles = await Promise.all(lista.valor.items.map((p) => api.get<ProfesionalApi>(`api/v1/profesionales/${p.id}`)));
  profesionales = lista.valor.items.map((p, i) => aProfesional(detalles[i].exito && detalles[i].valor ? detalles[i].valor! : p));
  return null;
}

export function obtenerPublicos(): Profesional[] {
  return profesionales;
}

export function obtenerPorId(id: number): Profesional | undefined {
  return profesionales.find((p) => p.id === id);
}

// Igual que DescribirJornada de Blazor: «Lunes: 09:00 a 14:00 (descanso 11:30 a 12:00)», de lunes a domingo.
export function describirJornada(p: Profesional): string[] {
  return [...p.jornada]
    .sort((a, b) => (a.dia + 6) % 7 - (b.dia + 6) % 7 || a.inicio.localeCompare(b.inicio))
    .map((f) => {
      const descanso = p.descansos.find((d) => d.dia === f.dia && d.inicio >= f.inicio && d.fin <= f.fin);
      return `${DIAS[f.dia]}: ${f.inicio} a ${f.fin}` + (descanso ? ` (descanso ${descanso.inicio} a ${descanso.fin})` : '');
    });
}

// Ficha privada del profesional (B-017): matrícula y vigencia, las mismas de ProfesionalService de Blazor.
// No es pública: solo la ve el propio Veterinario. La cambia el Administrador desde el escritorio.
// En la sección C: GET /api/v1/veterinario/mi-ficha; la API valida la vigencia al firmar.
const enUnAnio = (() => {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.getTime();
})();

const FICHAS: Record<number, { matricula: string; vigenteHasta: number }> = {
  1: { matricula: 'VET-4521', vigenteHasta: enUnAnio },
  2: { matricula: 'VET-3378', vigenteHasta: enUnAnio },
  3: { matricula: 'VET-5102', vigenteHasta: enUnAnio },
};

export const fichaPrivada = (profesionalId: number) => FICHAS[profesionalId];

// RN-13: matrícula vigente para firmar.
export const matriculaVigente = (profesionalId: number) => (FICHAS[profesionalId]?.vigenteHasta ?? 0) >= Date.now();

// Días que faltan para que venza (negativo si ya venció); para avisar con tiempo en el perfil.
export const diasDeMatricula = (profesionalId: number) => Math.floor(((FICHAS[profesionalId]?.vigenteHasta ?? 0) - Date.now()) / (24 * 60 * 60 * 1000));
