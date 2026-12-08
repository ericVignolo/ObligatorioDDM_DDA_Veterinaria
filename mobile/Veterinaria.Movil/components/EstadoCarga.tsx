import { Esqueleto } from './Esqueleto';
import { Pantalla } from './Pantalla';
import { Vacio } from './Vacio';

// Mientras la API responde: esqueleto (S6). Si falla: el mensaje de la API y «Reintentar» (C-033).
export function EstadoCarga({ error, reintentar, lineas = 3 }: { error?: string | null; reintentar?: () => void; lineas?: number }) {
  return (
    <Pantalla>
      {error ? (
        <Vacio
          icono="cloud-offline-outline"
          titulo="No pudimos cargar esto"
          texto={error}
          accion={reintentar ? { texto: 'Reintentar', onPress: reintentar } : undefined}
        />
      ) : (
        <>
          <Esqueleto lineas={lineas} />
          <Esqueleto lineas={lineas} />
        </>
      )}
    </Pantalla>
  );
}
