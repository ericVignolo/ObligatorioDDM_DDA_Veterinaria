import { profesionales } from '../data/profesionales';
import type { Profesional } from '../types/Profesional';

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export function obtenerPublicos(): Profesional[] {
  return profesionales.filter((p) => p.publicado);
}

export function obtenerPorId(id: number): Profesional | undefined {
  return obtenerPublicos().find((p) => p.id === id);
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
