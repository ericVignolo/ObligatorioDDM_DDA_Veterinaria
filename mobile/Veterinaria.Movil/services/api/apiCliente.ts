import { API_URL } from './config';
import { avisarSesionVencida, borrarSesion, cambiarTokens, sesionActual, tokenAcceso } from './tokens';

// Cliente HTTP de la app (C-033), igual que ApiCliente de Blazor: manda el token, con un 401 renueva la sesión
// una sola vez y repite el pedido, y devuelve los errores de la API (Problem Details) en español.
// La API es la única autoridad: el móvil no decide reglas, solo muestra lo que responde.

export const SIN_CONEXION = 'No pudimos conectar con el servidor. Revisá tu conexión y probá de nuevo.';
export const SESION_VENCIDA = 'Tu sesión venció. Volvé a ingresar.';

export type RespuestaApi<T> = {
  exito: boolean;
  valor?: T;
  estado: number; // 0 = sin conexión
  codigo: string;
  mensaje: string;
};

type Metodo = 'GET' | 'POST' | 'PUT' | 'DELETE';

// Se puede reemplazar en las pruebas.
let pedirHttp: typeof fetch = (...args) => fetch(...args);
export function usarFetch(f: typeof fetch): void {
  pedirHttp = f;
}

let renovando: Promise<boolean> | null = null;

export const api = {
  get: <T>(ruta: string) => enviar<T>('GET', ruta),
  post: <T>(ruta: string, cuerpo?: unknown) => enviar<T>('POST', ruta, cuerpo),
  put: <T>(ruta: string, cuerpo?: unknown) => enviar<T>('PUT', ruta, cuerpo),
  delete: <T>(ruta: string, cuerpo?: unknown) => enviar<T>('DELETE', ruta, cuerpo),
  // Archivo en multipart, campo «archivo» (foto del animal). uri: la que devuelve expo-image-picker.
  archivo: <T>(metodo: 'POST' | 'PUT', ruta: string, uri: string, nombre: string, tipo: string) => {
    const form = new FormData();
    // React Native arma la parte del archivo a partir de { uri, name, type }.
    form.append('archivo', { uri, name: nombre, type: tipo } as unknown as Blob);
    return enviar<T>(metodo, ruta, form);
  },
};

// Dirección completa de un recurso (por ejemplo una foto), para el «source» de una imagen con su token.
export function url(ruta: string): string {
  return API_URL + ruta.replace(/^\/+/, '');
}

export function encabezadoToken(): Record<string, string> {
  const token = tokenAcceso();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function enviar<T>(metodo: Metodo, ruta: string, cuerpo?: unknown): Promise<RespuestaApi<T>> {
  try {
    const tokenUsado = tokenAcceso();
    let respuesta = await mandar(metodo, ruta, cuerpo, tokenUsado);

    if (respuesta.status === 401 && tokenUsado) {
      if (!(await renovar(tokenUsado))) {
        await borrarSesion();
        avisarSesionVencida();
        return { exito: false, estado: 401, codigo: 'SESION_INVALIDA', mensaje: SESION_VENCIDA };
      }
      respuesta = await mandar(metodo, ruta, cuerpo, tokenAcceso());
    }

    return await leer<T>(respuesta);
  } catch {
    return { exito: false, estado: 0, codigo: 'SIN_CONEXION', mensaje: SIN_CONEXION };
  }
}

function mandar(metodo: Metodo, ruta: string, cuerpo: unknown, token: string): Promise<Response> {
  const encabezados: Record<string, string> = { Accept: 'application/json' };
  if (token) encabezados.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (cuerpo instanceof FormData) {
    body = cuerpo; // fetch pone el Content-Type con el separador
  } else if (cuerpo !== undefined) {
    encabezados['Content-Type'] = 'application/json';
    body = JSON.stringify(cuerpo);
  }
  return pedirHttp(url(ruta), { method: metodo, headers: encabezados, body });
}

// Una sola renovación a la vez: si varios pedidos reciben 401 juntos, esperan la misma.
function renovar(tokenVencido: string): Promise<boolean> {
  if (tokenAcceso() && tokenAcceso() !== tokenVencido) return Promise.resolve(true);
  renovando ??= (async () => {
    try {
      const refresco = sesionActual()?.refresco;
      if (!refresco) return false;
      const r = await pedirHttp(url('api/v1/sesiones/refresco'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ tokenRefresco: refresco }),
      });
      if (!r.ok) return false;
      const sesion = (await r.json()) as { tokenAcceso?: string; tokenRefresco?: string };
      if (!sesion.tokenAcceso || !sesion.tokenRefresco) return false;
      await cambiarTokens(sesion.tokenAcceso, sesion.tokenRefresco);
      return true;
    } catch {
      return false;
    } finally {
      renovando = null;
    }
  })();
  return renovando;
}

async function leer<T>(respuesta: Response): Promise<RespuestaApi<T>> {
  const estado = respuesta.status;
  const texto = await respuesta.text();
  if (respuesta.ok) {
    let valor: T | undefined;
    if (texto) {
      try {
        valor = JSON.parse(texto) as T;
      } catch {
        valor = undefined;
      }
    }
    return { exito: true, estado, valor, codigo: '', mensaje: '' };
  }
  const { codigo, mensaje } = leerProblema(estado, texto);
  return { exito: false, estado, codigo, mensaje };
}

// Problem Details: «detail» y la extensión «code»; en los errores de validación, los mensajes de «errors».
export function leerProblema(estado: number, texto: string): { codigo: string; mensaje: string } {
  const porDefecto =
    estado === 401
      ? SESION_VENCIDA
      : estado === 403
        ? 'No tenés permiso para hacer esto.'
        : estado === 404
          ? 'No encontramos lo que buscabas.'
          : estado === 429
            ? 'Hiciste muchos pedidos seguidos. Esperá un minuto y volvé a intentar.'
            : 'Algo salió mal. Probá de nuevo en unos minutos.';
  try {
    const p = JSON.parse(texto) as { detail?: string; code?: string; errors?: Record<string, string[]> };
    const errores = p.errors ? Object.values(p.errors).flat().filter(Boolean) : [];
    const mensaje = errores.length > 0 ? errores.join(' ') : p.detail || porDefecto;
    return { codigo: p.code ?? (errores.length > 0 ? 'VALIDACION' : ''), mensaje };
  } catch {
    return { codigo: '', mensaje: porDefecto };
  }
}
