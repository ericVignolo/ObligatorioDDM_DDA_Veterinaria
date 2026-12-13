import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { SESION_VENCIDA } from '../services/api/apiCliente';
import { restaurar, salir as salirDeLaApi } from '../services/api/sesionApi';
import { alVencerSesion, guardarSesion, sesionActual } from '../services/api/tokens';
import { debeCerrarPorInactividad, MENSAJE_CIERRE_POR_INACTIVIDAD } from '../services/sesionService';
import type { Usuario } from '../types/Usuario';

// Sesión con la API (C-033): los tokens viven en expo-secure-store (services/api/tokens.ts), así que la sesión
// sobrevive al cerrar la app. Ingresar.tsx pide los tokens a la API y después llama a ingresar(usuario).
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

  // Al abrir la app se recupera la sesión guardada en el dispositivo.
  useEffect(() => {
    let vigente = true;
    void restaurar().then((u) => {
      if (vigente && u) setUsuario((actual) => actual ?? u);
    });
    return () => {
      vigente = false;
    };
  }, []);

  // La API ya no acepta el refresco: hay que ingresar de nuevo.
  useEffect(
    () =>
      alVencerSesion(() => {
        setUsuario(null);
        setMotivoCierre(SESION_VENCIDA);
      }),
    [],
  );

  // PM-02: al volver del segundo plano, la sesión del Veterinario se cierra si pasó el tiempo límite.
  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'background') {
        enSegundoPlanDesde.current ??= Date.now();
        return;
      }
      if (estado === 'active') {
        if (debeCerrarPorInactividad(usuario?.rol, enSegundoPlanDesde.current, Date.now())) {
          void salirDeLaApi();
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
      actualizar: (u) => {
        setUsuario(u);
        // Se guarda también el nombre nuevo, para que siga igual al volver a abrir la app.
        const guardada = sesionActual();
        if (guardada) void guardarSesion({ ...guardada, usuario: u });
      },
      salir: () => {
        void salirDeLaApi();
        setUsuario(null);
      },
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
