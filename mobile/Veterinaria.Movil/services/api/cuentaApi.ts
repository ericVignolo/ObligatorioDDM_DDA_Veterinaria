import type { DatosRegistro, Resultado } from '../../types/Cuenta';
import { normalizarCorreo } from '../../utils/validacion';
import { api } from './apiCliente';

// Registro, verificación y recuperación con la API (C-033, tramo 3), como CuentaApiService de Blazor:
// POST /api/v1/cuentas, /cuentas/verificacion, /verificacion/reenvio, /recuperacion y /recuperacion/confirmar.
// La API valida, guarda y manda el correo. Después de verificar se ingresa con la contraseña (D-REG-05).

type RespuestaCodigo = { mensaje: string; codigoDesarrollo?: string | null };
type Mensaje = { mensaje: string };

let correoPendiente = '';
let correoRecuperacion = '';
// SOLO DESARROLLO: la API devuelve el código mientras no se envían correos de verdad (en producción no viene).
let codigoDesarrollo = '';

export const obtenerCorreoPendiente = () => correoPendiente;
export const obtenerCorreoRecuperacion = () => correoRecuperacion;
export const obtenerCodigoDesarrollo = () => codigoDesarrollo;

// Para retomar la verificación de una cuenta que no la completó (por ejemplo, al ingresar).
export function marcarPendiente(correo: string) {
  correoPendiente = normalizarCorreo(correo);
  codigoDesarrollo = '';
}

export async function registrar(d: DatosRegistro): Promise<Resultado> {
  const correo = normalizarCorreo(d.correo);
  const r = await api.post<RespuestaCodigo>('api/v1/cuentas', {
    nombre: d.nombre.trim(),
    apellido: d.apellido.trim(),
    correo,
    telefono: d.telefono.trim(),
    tipoDocumento: d.tipoDocumento,
    numeroDocumento: d.numeroDocumento.trim(),
    calle: d.calle.trim(),
    numeroPuerta: d.numeroPuerta.trim(),
    apartamento: d.apartamento.trim(),
    localidad: d.localidad.trim(),
    departamento: d.departamento,
    referencias: d.referencias.trim(),
    contrasena: d.contrasena,
    aceptaTerminos: d.aceptaTerminos,
    aceptaPrivacidad: d.aceptaPrivacidad,
  });
  if (!r.exito) return { exito: false, mensaje: r.mensaje };
  correoPendiente = correo;
  codigoDesarrollo = r.valor?.codigoDesarrollo ?? '';
  return { exito: true, mensaje: r.valor?.mensaje || 'Cuenta creada. Te enviamos un código para verificar tu correo.' };
}

export async function verificar(correo: string, codigo: string): Promise<Resultado> {
  const r = await api.post<Mensaje>('api/v1/cuentas/verificacion', { correo, codigo: codigo.trim() });
  if (!r.exito) return { exito: false, mensaje: r.mensaje };
  correoPendiente = '';
  codigoDesarrollo = '';
  return { exito: true, mensaje: r.valor?.mensaje || '¡Listo! Tu correo quedó verificado.' };
}

export async function reenviarCodigo(correo: string): Promise<Resultado> {
  const r = await api.post<RespuestaCodigo>('api/v1/cuentas/verificacion/reenvio', { correo });
  if (!r.exito) return { exito: false, mensaje: r.mensaje };
  codigoDesarrollo = r.valor?.codigoDesarrollo ?? '';
  return { exito: true, mensaje: r.valor?.mensaje || 'Te enviamos un código nuevo. El anterior ya no sirve.' };
}

// D-REG-03: la API responde siempre lo mismo, exista o no la cuenta (REG-08).
export async function solicitarRecuperacion(correo: string): Promise<Resultado> {
  correoRecuperacion = normalizarCorreo(correo);
  const r = await api.post<RespuestaCodigo>('api/v1/cuentas/recuperacion', { correo: correoRecuperacion });
  if (!r.exito) return { exito: false, mensaje: r.mensaje };
  codigoDesarrollo = r.valor?.codigoDesarrollo ?? '';
  return { exito: true, mensaje: r.valor?.mensaje || 'Si el correo está registrado, te enviamos un código para crear una contraseña nueva.' };
}

export async function restablecer(correo: string, codigo: string, nuevaContrasena: string): Promise<Resultado> {
  const r = await api.post<Mensaje>('api/v1/cuentas/recuperacion/confirmar', { correo, codigo: codigo.trim(), contrasena: nuevaContrasena });
  if (!r.exito) return { exito: false, mensaje: r.mensaje };
  correoRecuperacion = '';
  codigoDesarrollo = '';
  return { exito: true, mensaje: r.valor?.mensaje || 'Listo, tu contraseña cambió. Ya podés ingresar con la nueva.' };
}
