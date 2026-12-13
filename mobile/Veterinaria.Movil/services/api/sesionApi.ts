import type { Rol, Usuario } from '../../types/Usuario';
import { api } from './apiCliente';
import { borrarSesion, guardarSesion, leerSesionGuardada, sesionActual } from './tokens';

// Ingreso y salida con la API (C-033, tramo 1). POST/DELETE /api/v1/sesiones.

type SesionApi = {
  tokenAcceso: string;
  tokenRefresco: string;
  cuentaId: number;
  nombre: string;
  roles: string[];
  requiereSegundoFactor: boolean;
};

export type ResultadoIngresoApi =
  | { tipo: 'ok'; usuario: Usuario }
  | { tipo: 'segundo-factor' }
  | { tipo: 'sin-verificar' }
  | { tipo: 'error'; mensaje: string };

// Si la cuenta tiene más de un rol, el que manda en el móvil.
const PRIORIDAD: Rol[] = ['Veterinario', 'Cliente', 'Recepcionista', 'Administrador'];

export function rolPrincipal(roles: string[]): Rol | null {
  return PRIORIDAD.find((r) => roles.includes(r)) ?? null;
}

export async function ingresar(correo: string, contrasena: string, codigoSegundoFactor?: string): Promise<ResultadoIngresoApi> {
  await borrarSesion();
  const r = await api.post<SesionApi>('api/v1/sesiones', {
    correo: correo.trim(),
    contrasena,
    codigoSegundoFactor: codigoSegundoFactor?.trim() || null,
  });

  if (!r.exito || !r.valor) {
    if (r.codigo === 'CUENTA_NO_VERIFICADA') return { tipo: 'sin-verificar' };
    return { tipo: 'error', mensaje: r.mensaje };
  }
  if (r.valor.requiereSegundoFactor) return { tipo: 'segundo-factor' };

  const rol = rolPrincipal(r.valor.roles ?? []);
  if (!rol) return { tipo: 'error', mensaje: 'Tu cuenta no tiene un rol para usar la app.' };

  const usuario: Usuario = { id: r.valor.cuentaId, nombre: r.valor.nombre, correo: correo.trim().toLowerCase(), rol };
  await guardarSesion({ acceso: r.valor.tokenAcceso, refresco: r.valor.tokenRefresco, usuario });
  return { tipo: 'ok', usuario };
}

// Cierra la sesión en la API (revoca el refresco) y borra los tokens del dispositivo.
// La salida local no espera a la API: si no hay conexión, igual se sale.
export async function salir(): Promise<void> {
  const refresco = sesionActual()?.refresco;
  await borrarSesion();
  if (refresco) {
    void api.delete('api/v1/sesiones', { tokenRefresco: refresco });
  }
}

// Al abrir la app: quién había ingresado. Si el token venció, el primer pedido lo renueva solo.
export async function restaurar(): Promise<Usuario | null> {
  return (await leerSesionGuardada())?.usuario ?? null;
}
