import { Linking } from 'react-native';
import { clinica as clinicaInicial } from '../data/clinica';
import type { Clinica } from '../types/Clinica';
import { api } from './api/apiCliente';

// Datos de la clínica desde la API (C-033, tramo 2): GET /api/v1/clinica. Mientras no llega la respuesta
// (o sin conexión) se usan los datos que trae la app, para que el teléfono de la guardia siempre esté a mano.
let clinica: Clinica = clinicaInicial;

export async function cargarClinica(): Promise<string | null> {
  const r = await api.get<Clinica>('api/v1/clinica');
  if (!r.exito || !r.valor) return r.mensaje;
  clinica = { ...clinicaInicial, ...r.valor };
  return null;
}

export function obtenerClinica(): Clinica {
  return clinica;
}

// Igual que EnlaceTelefono de Blazor: "+598 4544 0000" → "tel:+59845440000".
export function llamar(telefono: string) {
  return Linking.openURL('tel:' + telefono.replace(/\s/g, ''));
}

export function escribir(correo: string) {
  return Linking.openURL('mailto:' + correo);
}
