import type { Consentimiento, EstadoConsentimiento } from '../types/Consentimiento';
import type { Turno } from '../types/Turno';
import { consentimientosPendientes } from './api/atencionApi';
import { proximosDe } from './agendaService';
import { obtenerPorId as obtenerPrestacion } from './prestacionService';

// Consentimiento informado del Cliente (B-012, RF-CLI-11, RN-10, RN-43) con la API (C-033, tramo 6):
// GET /api/v1/turnos/consentimientos-pendientes, GET y POST /turnos/{id}/consentimiento. La API verifica
// la identidad, la versión vigente y guarda la huella (K-01 a K-14). Acá queda el estado leído de cada turno.

export const LARGO_MAXIMO_NOMBRE = 120;

// Estado de los turnos que la API informó como pendientes (los demás que lo requieren están firmados).
const pendientes = new Map<number, EstadoConsentimiento>();
let leido = false;

export const requiere = (turno: Turno) => obtenerPrestacion(turno.prestacionId)?.requiereConsentimiento === true;

// Se puede responder mientras el turno no empezó (K-02, incluye «Pendiente de seña» como Blazor).
export const abierto = (t: Turno) => t.estado === 'Confirmado' || t.estado === 'En espera' || t.estado === 'Pendiente de seña';

export async function cargarPendientes(): Promise<string | null> {
  const r = await consentimientosPendientes();
  if (!r.exito || !r.valor) return r.mensaje;
  pendientes.clear();
  r.valor.forEach((c) => pendientes.set(c.turnoId, c.estado as EstadoConsentimiento));
  leido = true;
  return null;
}

// Después de firmar o rechazar en la pantalla del consentimiento.
export function recordarEstado(turnoId: number, estado: EstadoConsentimiento): void {
  if (estado === 'Firmado' || estado === 'No requiere') pendientes.delete(turnoId);
  else pendientes.set(turnoId, estado);
}

// RN-10: vale si la última respuesta es una aceptación de la versión vigente (lo calcula la API).
export function estadoDe(turno: Turno): EstadoConsentimiento {
  if (!requiere(turno)) return 'No requiere';
  const pendiente = pendientes.get(turno.id);
  if (pendiente) return pendiente;
  // Sin leer todavía la lista de la API no se afirma que esté firmado.
  if (!leido) return 'Pendiente';
  return 'Firmado';
}

// K-08: turnos próximos del cliente que necesitan su consentimiento.
export const pendientesDe = (clienteId: number) => proximosDe(clienteId).filter((t) => abierto(t) && requiere(t) && estadoDe(t) !== 'Firmado');

// El historial de respuestas lo guarda la API; en el móvil no se lista (se ve en el escritorio).
export const respuestasDeCliente = (_clienteId: number): Consentimiento[] => [];
