import type { TipoAvisoVeterinario } from './avisoVeterinarioService';

// PM-03 (decisión de Eric, 2026-12-03; RNF-SEG-14): lo que se ve de una notificación en la pantalla bloqueada.
// Es genérico a propósito: solo el tipo, sin nombre del animal, diagnóstico, dirección ni coordenadas.
// El detalle se ve al abrir la app, con la sesión iniciada. En la sección C la API arma las notificaciones push
// con estos mismos textos; la app no manda notificaciones por su cuenta.

export type TipoNotificacion =
  | TipoAvisoVeterinario
  // Cliente (catálogo de comunicaciones y avance de asistencia, RF-CLI-23).
  | 'Resumen clínico'
  | 'Comprobante de cobro'
  | 'Aviso de la clínica'
  | 'Aviso de refuerzo'
  | 'Alerta sanitaria'
  | 'Asistencia aceptada'
  | 'Veterinario en camino'
  | 'Novedad de internación'
  | 'Consentimiento pendiente';

const TEXTOS: Record<TipoNotificacion, string> = {
  'Asistencia ofrecida': 'Tenés una asistencia ofrecida. Abrí la app para responder.',
  'Paciente en espera': 'Un paciente de tu agenda está en espera.',
  'Consentimiento firmado': 'Se firmó un consentimiento de un turno tuyo.',
  'Consulta abierta': 'Tenés una consulta sin cerrar.',
  'Resumen clínico': 'Tenés un resumen de consulta nuevo.',
  'Comprobante de cobro': 'Tenés un comprobante de cobro nuevo.',
  'Aviso de la clínica': 'La clínica te envió un aviso.',
  'Aviso de refuerzo': 'Hay un refuerzo de vacuna o antiparasitario próximo.',
  'Alerta sanitaria': 'La clínica envió una alerta sanitaria.',
  'Asistencia aceptada': 'Un veterinario aceptó tu solicitud de asistencia.',
  'Veterinario en camino': 'El veterinario está en camino. Abrí la app para ver el estado.',
  'Novedad de internación': 'Hay una novedad de internación.',
  'Consentimiento pendiente': 'Tenés un consentimiento para leer y responder.',
};

export const TITULO_NOTIFICACION = 'VITALIA';

export function textoPantallaBloqueada(tipo: TipoNotificacion): { titulo: string; cuerpo: string } {
  return { titulo: TITULO_NOTIFICACION, cuerpo: TEXTOS[tipo] };
}

export const tiposDeNotificacion = Object.keys(TEXTOS) as TipoNotificacion[];
