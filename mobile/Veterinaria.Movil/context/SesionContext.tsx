import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { debeCerrarPorInactividad, MENSAJE_CIERRE_POR_INACTIVIDAD } from '../services/sesionService';
import type { Usuario } from '../types/Usuario';

// Sesión simulada de la sección B: vive en memoria y se pierde al cerrar la app (PM-01).
// En la sección C se reemplaza por los tokens de la API guardados con expo-secure-store (C-033).
type Sesion = {
  usuario: Usuario | null;
  ingresar: (usuario: Usuario) => void;
  // Cambia los datos de quien ya ingresó (por ejemplo, el nombre al editar «Mi cuenta»).
  actualizar: (usuario: Usuario) => void;
  salir: () => void;
  // Por qué se cerró sola la última sesión (PM-02); se muestra una vez en Ingresar y se borra.
  motivoCierre: string | null;
  olvidarMotivoCierre: () => void;
};

const SesionContext = createContext<Sesion | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [motivoCierre, setMotivoCierre] = useState<string | null>(null);
  const enSegundoPlanDesde = useRef<number | null>(null);

  // PM-02: al volver del segundo plano, la sesión del Veterinario se cierra si pasó el tiempo límite.
  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'background') {
        enSegundoPlanDesde.current ??= Date.now();
        return;
      }
      if (estado === 'active') {
        if (debeCerrarPorInactividad(usuario?.rol, enSegundoPlanDesde.current, Date.now())) {
          setUsuario(null);
          setMotivoCierre(MENSAJE_CIERRE_POR_INACTIVIDAD);
        }
        enSegundoPlanDesde.current = null;
      }
    });
    return () => suscripcion.remove();
  }, [usuario]);

  const valor = useMemo<Sesion>(
    () => ({
      usuario,
      ingresar: (u) => {
        setMotivoCierre(null);
        setUsuario(u);
      },
      actualizar: setUsuario,
      salir: () => setUsuario(null),
      motivoCierre,
      olvidarMotivoCierre: () => setMotivoCierre(null),
    }),
    [usuario, motivoCierre],
  );

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

export function useSesion(): Sesion {
  const sesion = useContext(SesionContext);
  if (!sesion) throw new Error('useSesion se usa dentro de SesionProvider');
  return sesion;
}
