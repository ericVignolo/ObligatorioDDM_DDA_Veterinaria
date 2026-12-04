import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useAviso } from '../context/AvisoContext';
import { useSesion } from '../context/SesionContext';

// PM-02: cuando la sesión del Veterinario se cierra por inactividad, lleva a Ingresar y explica por qué.
// No dibuja nada; vive dentro de los proveedores de sesión y avisos.
export function CierrePorInactividad() {
  const router = useRouter();
  const avisar = useAviso();
  const { motivoCierre } = useSesion();

  useEffect(() => {
    if (!motivoCierre) return;
    avisar(motivoCierre, 'info');
    router.replace('/ingresar');
  }, [motivoCierre]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
