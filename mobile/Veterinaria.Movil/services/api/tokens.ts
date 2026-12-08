import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { Usuario } from '../../types/Usuario';

// Tokens de la API (C-033, RNF-SEG-03). En el celular se guardan cifrados con expo-secure-store
// (Keychain en iOS, Keystore en Android) para que la sesión sobreviva al cerrar la app.
// En la versión web no hay almacenamiento seguro: quedan solo en memoria y se pierden al recargar.
const CLAVE = 'vitalia.sesion';

export type SesionGuardada = {
  acceso: string;
  refresco: string;
  usuario: Usuario;
};

let actual: SesionGuardada | null = null;
const alVencer = new Set<() => void>();

const persiste = () => Platform.OS !== 'web';

export function sesionActual(): SesionGuardada | null {
  return actual;
}

export function tokenAcceso(): string {
  return actual?.acceso ?? '';
}

export async function guardarSesion(sesion: SesionGuardada): Promise<void> {
  actual = sesion;
  if (persiste()) {
    try {
      await SecureStore.setItemAsync(CLAVE, JSON.stringify(sesion));
    } catch {
      // Si el dispositivo no deja guardar, la sesión sigue en memoria mientras la app esté abierta.
    }
  }
}

export async function cambiarTokens(acceso: string, refresco: string): Promise<void> {
  if (!actual) return;
  await guardarSesion({ ...actual, acceso, refresco });
}

export async function borrarSesion(): Promise<void> {
  actual = null;
  if (persiste()) {
    try {
      await SecureStore.deleteItemAsync(CLAVE);
    } catch {
      // Nada que hacer: en memoria ya no está.
    }
  }
}

// Al abrir la app: la sesión que quedó guardada, si la hay.
export async function leerSesionGuardada(): Promise<SesionGuardada | null> {
  if (!persiste()) return actual;
  try {
    const texto = await SecureStore.getItemAsync(CLAVE);
    actual = texto ? (JSON.parse(texto) as SesionGuardada) : null;
  } catch {
    actual = null;
  }
  return actual;
}

// El contexto de sesión se entera cuando la API ya no acepta el refresco (hay que ingresar de nuevo).
export function alVencerSesion(funcion: () => void): () => void {
  alVencer.add(funcion);
  return () => alVencer.delete(funcion);
}

export function avisarSesionVencida(): void {
  alVencer.forEach((f) => f());
}
