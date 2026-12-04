import { DevSettings, Platform } from 'react-native';

// B-019: datos de demostración repetibles. Todos los datos viven en memoria (PM-01) y salen de data/*.ts,
// así que recargar la app los vuelve al estado inicial: cada recorrido arranca siempre igual.
// En la web recarga la página; en el celular recarga el paquete (solo en modo desarrollo, como la demostración con Expo).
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
