import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useAviso } from '../context/AvisoContext';
import { useSesion } from '../context/SesionContext';
import { cargarDeVeterinario } from '../services/asistenciaService';
import { avisosDe, cambiarNotificacion, notificaEnTelefono, tiposDeAviso, type AvisoVeterinario, type TipoAvisoVeterinario } from '../services/avisoVeterinarioService';
import { Casilla } from './Casilla';
import { Insignia } from './Insignia';
import { Pantalla } from './Pantalla';
import { Tarjeta } from './Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from './Textos';
import { Vacio } from './Vacio';

const INSIGNIA: Record<TipoAvisoVeterinario, 'peligro' | 'info' | 'exito' | 'aviso'> = {
  'Asistencia ofrecida': 'peligro',
  'Paciente en espera': 'info',
  'Consentimiento firmado': 'exito',
  'Consulta abierta': 'aviso',
};

// Avisos del Veterinario (B-017, precisión de RF-VET-16 del 2026-12-03): lo que necesita su atención ahora, y qué
// tipos le suenan en el teléfono. La lista se arma con el estado actual y se vuelve a leer cada 30 segundos.
export function AvisosVeterinario() {
  const router = useRouter();
  const avisar = useAviso();
  const { usuario } = useSesion();
  const [avisos, setAvisos] = useState<AvisoVeterinario[]>([]);
  const [, setCambio] = useState(0);

  // Las asistencias ofrecidas se leen de la API; el resto de los avisos sale de lo ya cargado.
  const leer = useCallback(() => {
    setAvisos(avisosDe(usuario));
    if (usuario?.rol === 'Veterinario') void cargarDeVeterinario().then(() => setAvisos(avisosDe(usuario)));
  }, [usuario]);
  useFocusEffect(leer);
  useEffect(() => {
    const id = setInterval(leer, 30_000);
    return () => clearInterval(id);
  }, [leer]);

  const cambiar = (tipo: TipoAvisoVeterinario, activa: boolean) => {
    const r = cambiarNotificacion(usuario, tipo, activa);
    avisar(r.mensaje, r.exito ? 'info' : 'error');
    setCambio((v) => v + 1);
  };

  return (
    <Pantalla>
      <Titulo>Avisos</Titulo>
      <Nota>Lo que necesita tu atención ahora. Cada aviso desaparece cuando lo resolvés.</Nota>

      {avisos.length === 0 ? (
        <Vacio icono="notifications-outline" titulo="No tenés avisos" texto="Cuando te ofrezcan una asistencia o llegue un paciente, aparece acá." />
      ) : (
        avisos.map((a) => (
          <Tarjeta key={a.clave} onPress={() => router.push(a.destino)} etiqueta={`${a.titulo}. ${a.detalle}. Abrir`}>
            <View className="flex-row flex-wrap gap-2">
              <Insignia texto={a.tipo} tipo={INSIGNIA[a.tipo]} />
              {!usuario || !notificaEnTelefono(usuario.id, a.tipo) ? <Insignia texto="Sin notificación" /> : null}
            </View>
            <Subtitulo>{a.titulo}</Subtitulo>
            <Parrafo suave>{a.detalle}</Parrafo>
          </Tarjeta>
        ))
      )}

      <Subtitulo punto="suave">Notificaciones en el teléfono</Subtitulo>
      <Tarjeta>
        {tiposDeAviso.map((t) => (
          <Casilla
            key={t.tipo}
            etiqueta={`Notificarme: ${t.tipo}`}
            marcada={!!usuario && notificaEnTelefono(usuario.id, t.tipo)}
            onCambio={(m) => cambiar(t.tipo, m)}
          >
            <Parrafo>
              {t.tipo}
              {t.esencial ? ' (siempre activa)' : ''}
            </Parrafo>
            <Nota>{t.descripcion}</Nota>
          </Casilla>
        ))}
        <Nota>Silenciar solo quita la notificación: el aviso sigue en esta lista. Las notificaciones las envía la clínica cuando la app se conecta a la API.</Nota>
      </Tarjeta>
    </Pantalla>
  );
}
