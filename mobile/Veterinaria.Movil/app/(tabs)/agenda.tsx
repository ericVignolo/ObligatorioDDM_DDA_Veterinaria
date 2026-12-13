import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { EstadoCarga } from '../../components/EstadoCarga';
import { EstadoTurno } from '../../components/EstadoTurno';
import { Icono } from '../../components/Icono';
import { Pantalla } from '../../components/Pantalla';
import { Tarjeta } from '../../components/Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from '../../components/Textos';
import { Vacio } from '../../components/Vacio';
import { useSesion } from '../../context/SesionContext';
import { aTurno, ocupa, recordarTurnos } from '../../services/agendaService';
import { agendaDelDia, consultasAbiertas, type ConsultaApi } from '../../services/api/atencionApi';
import { cargarDeVeterinario, deVeterinario } from '../../services/asistenciaService';
import { desdeApi } from '../../utils/fechasApi';
import type { Turno } from '../../types/Turno';
import { diaCorto, diaLargo, hora, inicioDelDia, mismoDia, sumarDias } from '../../utils/fechas';

// «Mi agenda» del Veterinario (B-015, RF-VET-01), como AgendaVeterinario.razor: solo sus turnos del día elegido,
// cuántos pacientes esperan, las consultas sin cerrar y, arriba, las asistencias que le ofrecieron. La consulta se abre desde el turno (B-016).
export default function Agenda() {
  const router = useRouter();
  const { usuario } = useSesion();
  const esVeterinario = usuario?.rol === 'Veterinario';
  const [dia, setDia] = useState(() => inicioDelDia(new Date()));
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [abiertas, setAbiertas] = useState<ConsultaApi[]>([]);
  const [ofrecidas, setOfrecidas] = useState(0);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // C-033, tramo 6: la API devuelve solo los turnos del profesional de la cuenta.
  const cargar = useCallback(
    async (elegido: Date) => {
      if (!esVeterinario) return;
      setError(null);
      const [agenda, sinCerrar] = await Promise.all([agendaDelDia(elegido), consultasAbiertas()]);
      if (!agenda.exito || !agenda.valor) {
        setError(agenda.mensaje);
        return;
      }
      const lista = agenda.valor.map(aTurno).sort((a, b) => a.inicio - b.inicio);
      recordarTurnos(lista);
      setTurnos(lista);
      setAbiertas(sinCerrar.exito && sinCerrar.valor ? sinCerrar.valor : []);
      setListo(true);
    },
    [esVeterinario],
  );

  // Se vuelve a leer al entrar, para ver lo que cambió (llegadas que registró Recepción, consultas firmadas).
  useFocusEffect(
    useCallback(() => {
      void cargar(dia);
      setOfrecidas(0);
      if (usuario?.rol === 'Veterinario') {
        void cargarDeVeterinario().then(() => setOfrecidas(deVeterinario().filter((s) => s.ofrecidaAMi).length));
      }
    }, [cargar, dia, usuario]),
  );

  if (!esVeterinario) {
    return (
      <Pantalla>
        <Vacio icono="today-outline" titulo="La agenda es para veterinarios" accion={{ texto: 'Ir al inicio', onPress: () => router.navigate('/') }} />
      </Pantalla>
    );
  }

  if (!listo) return <EstadoCarga error={error} reintentar={() => void cargar(dia)} />;

  const cambiarDia = (dias: number) => {
    setDia(sumarDias(dia, dias));
  };

  const hoy = inicioDelDia(new Date());
  const enEspera = turnos.filter((t) => t.estado === 'En espera').length;
  const porAtender = turnos.filter(ocupa);
  const terminados = turnos.filter((t) => !ocupa(t));
  const etiquetaDia = mismoDia(dia, hoy) ? 'Hoy' : mismoDia(dia, sumarDias(hoy, 1)) ? 'Mañana' : mismoDia(dia, sumarDias(hoy, -1)) ? 'Ayer' : '';

  const tarjeta = (t: Turno) => {
    const animal = { nombre: t.nombreAnimal || 'Paciente', especie: t.especie ?? '' };
    const servicio = t.nombrePrestacion || 'Servicio';
    return (
      <Tarjeta
        key={t.id}
        onPress={() => router.push({ pathname: '/agenda/[turnoId]', params: { turnoId: String(t.id) } })}
        etiqueta={`${hora(t.inicio)}, ${animal?.nombre ?? 'Paciente'}, ${servicio}, ${t.estado}. Ver turno`}
      >
        <View className="flex-row items-center gap-3">
          <View className="flex-1 gap-1">
            <Subtitulo>
              {hora(t.inicio)}–{hora(t.fin)}
            </Subtitulo>
            <Parrafo>
              {animal?.nombre ?? 'Paciente'} ({animal?.especie}) · {servicio}
            </Parrafo>
          </View>
          <Icono nombre="chevron-forward-outline" color="texto-suave" tamano={18} />
        </View>
        <View className="flex-row flex-wrap gap-2">
          <EstadoTurno estado={t.estado} />
          {t.esSobreturno ? <Nota>Sobreturno</Nota> : null}
        </View>
      </Tarjeta>
    );
  };

  return (
    <Pantalla>
      <Titulo>Mi agenda</Titulo>
      <Nota>{usuario?.nombre} · solo tus turnos.</Nota>

      {/* Asistencias que esperan respuesta (RF-VET-16): el atajo lleva a la pestaña Asistencias. */}
      {ofrecidas > 0 ? (
        <Pressable
          onPress={() => router.navigate('/asistencias')}
          accessibilityRole="button"
          className="min-h-12 flex-row items-center gap-3 rounded-tarjeta bg-aviso-suave p-4 active:opacity-80 dark:bg-aviso-suave-oscuro"
        >
          <Icono nombre="navigate-outline" color="aviso" />
          <Text className="flex-1 font-nunito-semi text-base text-texto dark:text-texto-oscuro">
            {ofrecidas === 1 ? 'Te ofrecieron una asistencia: aceptala o rechazala.' : `Te ofrecieron ${ofrecidas} asistencias: aceptalas o rechazalas.`}
          </Text>
          <Icono nombre="chevron-forward-outline" color="texto-suave" tamano={18} />
        </Pressable>
      ) : null}

      {/* Día elegido, con flechas para moverse. */}
      <View className="flex-row items-center gap-2 rounded-tarjeta border border-borde bg-superficie p-2 dark:border-borde-oscuro dark:bg-superficie-oscuro">
        <Pressable onPress={() => cambiarDia(-1)} accessibilityRole="button" accessibilityLabel="Día anterior" className="h-12 w-12 items-center justify-center rounded-boton active:opacity-60">
          <Icono nombre="chevron-back-outline" color="primario" />
        </Pressable>
        <View className="flex-1 items-center" accessibilityLiveRegion="polite">
          {etiquetaDia ? <Text className="font-nunito-negrita text-base text-texto dark:text-texto-oscuro">{etiquetaDia}</Text> : null}
          <Text className="font-nunito text-sm text-texto-suave dark:text-texto-suave-oscuro">{diaLargo(dia)}</Text>
        </View>
        <Pressable onPress={() => cambiarDia(1)} accessibilityRole="button" accessibilityLabel="Día siguiente" className="h-12 w-12 items-center justify-center rounded-boton active:opacity-60">
          <Icono nombre="chevron-forward-outline" color="primario" />
        </Pressable>
      </View>
      {!mismoDia(dia, hoy) ? (
        <Pressable onPress={() => cambiarDia(Math.round((hoy.getTime() - dia.getTime()) / 86400000))} accessibilityRole="button" className="min-h-12 items-center justify-center active:opacity-60">
          <Text className="font-nunito-semi text-base text-primario dark:text-primario-oscuro">Volver a hoy</Text>
        </Pressable>
      ) : null}

      {/* P-RC-04: consultas sin cerrar para resolver antes de terminar el día. */}
      {abiertas.map((c) => (
        <Pressable
          key={c.id}
          onPress={() => router.push({ pathname: '/consulta/[turnoId]', params: { turnoId: String(c.turnoId) } })}
          accessibilityRole="button"
          className="min-h-12 flex-row items-center gap-3 rounded-tarjeta bg-aviso-suave p-4 active:opacity-80 dark:bg-aviso-suave-oscuro"
        >
          <Icono nombre="document-text-outline" color="aviso" />
          <Text className="flex-1 font-nunito-semi text-base text-texto dark:text-texto-oscuro">
            Consulta abierta de {c.animal || 'un paciente'} ({hora(desdeApi(c.fechaInicio) ?? 0)}): firmala o cancelala.
          </Text>
          <Icono nombre="chevron-forward-outline" color="texto-suave" tamano={18} />
        </Pressable>
      ))}

      {enEspera > 0 ? (
        <View accessibilityRole="alert" className="rounded-tarjeta bg-info-suave p-4 dark:bg-info-suave-oscuro">
          <Text className="font-nunito-semi text-base text-texto dark:text-texto-oscuro">
            Hay {enEspera} {enEspera === 1 ? 'paciente' : 'pacientes'} en espera.
          </Text>
        </View>
      ) : null}

      {error ? <Nota>{error}</Nota> : null}
      {turnos.length === 0 ? (
        <Vacio icono="today-outline" titulo="No tenés turnos este día" />
      ) : (
        <>
          {porAtender.length > 0 ? <Subtitulo punto="primario">Por atender ({porAtender.length})</Subtitulo> : null}
          {porAtender.map(tarjeta)}
          {terminados.length > 0 ? <Subtitulo punto="suave">Terminados y cancelados ({terminados.length})</Subtitulo> : null}
          {terminados.map(tarjeta)}
          <Nota>«Iniciar atención» aparece cuando Recepción registra la llegada. La historia de un animal sin turno activo pide un motivo (P-RC-05).</Nota>
        </>
      )}
    </Pantalla>
  );
}
