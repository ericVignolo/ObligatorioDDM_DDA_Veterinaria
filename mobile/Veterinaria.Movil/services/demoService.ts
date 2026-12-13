import { DevSettings, Platform } from 'react-native';

// Recargar la app desde la pantalla de error (B-019, RNF-USA-02). Los datos están en la API, así que recargar no
// pierde nada. En la web recarga la página; en el celular recarga el paquete, solo en desarrollo (Expo Go).
export const FIXTURES_REPETIBLES = true;

export function puedeReiniciar(): boolean {
  if (Platform.OS === 'web') return typeof window !== 'undefined';
  return __DEV__ && typeof DevSettings?.reload === 'function';
}

export function reiniciarDemostracion(): void {
  if (Platform.OS === 'web') {
    window.location.assign('/');
    return;
  }
  DevSettings.reload();
}
