import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

// Carga datos de la API cada vez que la pantalla queda a la vista (C-033).
// cargar devuelve null si salió bien o el mensaje de error de la API.
// Los servicios guardan lo leído y las pantallas lo siguen leyendo con sus funciones de siempre.
export function useCarga(cargar: () => Promise<string | null>, deps: unknown[] = []) {
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const montada = useRef(true);

  useEffect(
    () => () => {
      montada.current = false;
    },
    [],
  );

  const ejecutar = useCallback(async () => {
    setError(null);
    const e = await cargar();
    if (!montada.current) return;
    setError(e);
    setListo(e === null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useFocusEffect(
    useCallback(() => {
      void ejecutar();
    }, [ejecutar]),
  );

  return { listo, error, recargar: ejecutar };
}
