import type { Resultado } from '../types/Cuenta';
import type { Usuario } from '../types/Usuario';
import { proximosDelProfesional, turnosDelDia } from './agendaService';
import { obtenerParaPersonal as obtenerAnimal } from './animalService';
import { deVeterinario } from './asistenciaService';
import { estadoDe as estadoConsentimiento, requiere } from './consentimientoService';
import { abiertasDe } from './consultaService';
import { obtenerPorId as obtenerPrestacion } from './prestacionService';
import { diaCorto, hora } from '../utils/fechas';

// Avisos del Veterinario en el móvil (B-017, precisión de RF-VET-16 del 2026-12-03). Se arman con el estado actual:
// desaparecen solos cuando se resuelven (aceptar la asistencia, iniciar la atención, firmar la consulta).
// En la sección C los manda la API como notificaciones push; la lista se lee con GET /api/v1/veterinario/avisos.

export type TipoAvisoVeterinario = 'Asistencia ofrecida' | 'Paciente en espera' | 'Consentimiento firmado' | 'Consulta abierta';

export type AvisoVeterinario = {
  clave: string;
  tipo: TipoAvisoVeterinario;
  titulo: string;
  detalle: string;
  // Adónde lleva el aviso al tocarlo.
  destino: { pathname: '/asistencias/[id]' | '/agenda/[turnoId]' | '/consulta/[turnoId]'; params: Record<string, string> };
};

export type TipoInfo = { tipo: TipoAvisoVeterinario; descripcion: string; esencial: boolean };

// Asistencia ofrecida es esencial: un rojo no puede esperar (RF-VET-16). Los demás se silencian como notificación
// del teléfono, pero siguen apareciendo en la lista.
export const tiposDeAviso: TipoInfo[] = [
  { tipo: 'Asistencia ofrecida', descripcion: 'Te ofrecen una asistencia compatible con vos: aceptala o rechazala.', esencial: true },
  { tipo: 'Paciente en espera', descripcion: 'Recepción registró la llegada de un paciente de tu agenda de hoy.', esencial: false },
  { tipo: 'Consentimiento firmado', descripcion: 'El responsable firmó el consentimiento de un turno tuyo (RN-10).', esencial: false },
  { tipo: 'Consulta abierta', descripcion: 'Una consulta tuya sigue en borrador: firmala o cancelala (P-RC-04).', esencial: false },
];

const silenciados = new Map<number, Set<TipoAvisoVeterinario>>();

export const notificaEnTelefono = (personalId: number, tipo: TipoAvisoVeterinario) =>
  tiposDeAviso.find((t) => t.tipo === tipo)?.esencial === true || !silenciados.get(personalId)?.has(tipo);

export function cambiarNotificacion(usuario: Usuario | null, tipo: TipoAvisoVeterinario, activa: boolean): Resultado {
  const info = tiposDeAviso.find((t) => t.tipo === tipo);
  if (usuario?.rol !== 'Veterinario' || !info) return { exito: false, mensaje: 'No pudimos guardar esa preferencia.' };
  if (info.esencial && !activa) return { exito: false, mensaje: `«${tipo}» no se puede silenciar: una asistencia urgente no puede esperar.` };
  const propios = silenciados.get(usuario.id) ?? new Set<TipoAvisoVeterinario>();
  if (activa) propios.delete(tipo);
  else propios.add(tipo);
  silenciados.set(usuario.id, propios);
  return { exito: true, mensaje: activa ? `Te vamos a notificar «${tipo}» en el teléfono.` : `«${tipo}» queda solo en esta lista, sin notificación.` };
}

const nombreAnimal = (animalId: number) => obtenerAnimal(animalId)?.nombre ?? 'Paciente';

// Avisos vigentes del veterinario, primero los esenciales.
export function avisosDe(usuario: Usuario | null): AvisoVeterinario[] {
  if (usuario?.rol !== 'Veterinario' || usuario.profesionalId === undefined) return [];
  const profesionalId = usuario.profesionalId;
  const avisos: AvisoVeterinario[] = [];

  for (const s of deVeterinario(usuario.id).filter((x) => x.estado === 'Ofrecida')) {
    avisos.push({
      clave: `asistencia-${s.id}`,
      tipo: 'Asistencia ofrecida',
      titulo: `Asistencia de nivel ${s.nivel.toLowerCase()}: ${s.especie.toLowerCase()}`,
      detalle: s.direccion || 'Sin dirección cargada',
      destino: { pathname: '/asistencias/[id]', params: { id: String(s.id) } },
    });
  }

  for (const t of turnosDelDia(new Date(), profesionalId).filter((x) => x.estado === 'En espera')) {
    avisos.push({
      clave: `espera-${t.id}`,
      tipo: 'Paciente en espera',
      titulo: `${nombreAnimal(t.animalId)} está en espera`,
      detalle: `${obtenerPrestacion(t.prestacionId)?.nombre ?? 'Servicio'} de las ${hora(t.inicio)}`,
      destino: { pathname: '/agenda/[turnoId]', params: { turnoId: String(t.id) } },
    });
  }

  for (const t of proximosDelProfesional(profesionalId).filter((x) => x.estado !== 'En curso' && requiere(x) && estadoConsentimiento(x) === 'Firmado')) {
    avisos.push({
      clave: `consentimiento-${t.id}`,
      tipo: 'Consentimiento firmado',
      titulo: `Consentimiento firmado: ${nombreAnimal(t.animalId)}`,
      detalle: `${obtenerPrestacion(t.prestacionId)?.nombre ?? 'Servicio'} del ${diaCorto(t.inicio)} a las ${hora(t.inicio)}`,
      destino: { pathname: '/agenda/[turnoId]', params: { turnoId: String(t.id) } },
    });
  }

  for (const c of abiertasDe(usuario)) {
    avisos.push({
      clave: `consulta-${c.id}`,
      tipo: 'Consulta abierta',
      titulo: `Consulta abierta: ${nombreAnimal(c.animalId)}`,
      detalle: `Empezada a las ${hora(c.fechaInicio)}: firmala o cancelala.`,
      destino: { pathname: '/consulta/[turnoId]', params: { turnoId: String(c.turnoId) } },
    });
  }

  return avisos;
}
