import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Boton } from '../../components/Boton';
import { EstadoCarga } from '../../components/EstadoCarga';
import { EstadoTurno } from '../../components/EstadoTurno';
import { FilaAcciones } from '../../components/FilaAcciones';
import { Pantalla } from '../../components/Pantalla';
import { Tarjeta } from '../../components/Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from '../../components/Textos';
import { Vacio } from '../../components/Vacio';
import { useAviso } from '../../context/AvisoContext';
import { useSesion } from '../../context/SesionContext';
import { useCarga } from '../../hooks/useCarga';
import { turnoGuardado } from '../../services/agendaService';
import { iniciarORetomar, serviciosAnteriores, type ServicioAnterior } from '../../services/api/atencionApi';
import { obtenerPorId as obtenerPrestacion } from '../../services/prestacionService';
import { diaCorto, diaLargo, hora } from '../../utils/fechas';

// Detalle de un turno de la agenda del Veterinario (B-015, RF-VET-01) con la API (C-033, tramo 6): paciente,
// responsable, servicio, servicios anteriores y acceso a la historia (P-RC-05). Solo ve sus propios turnos.
// «Iniciar atención» abre la consulta (B-016); la API controla el consentimiento de las cirugías (RN-10).
export default function TurnoVeterinario() {
  const router = useRouter();
  const avisar = useAviso();
  const { usuario } = useSesion();
  const { turnoId } = useLocalSearchParams<{ turnoId: string }>();
  const esVeterinario = usuario?.rol === 'Veterinario';
  // El turno se leyó con la agenda; si se llegó por un enlace directo, se vuelve a la agenda.
  const turno = esVeterinario ? turnoGuardado(Number(turnoId)) : undefined;
  const [anteriores, setAnteriores] = useState<ServicioAnterior[]>([]);
  const [ultimo, setUltimo] = useState<ServicioAnterior | null>(null);
  const [abriendo, setAbriendo] = useState(false);

  // Servicios ya hechos (precisión de RF-VET-01, 2026-12-03): datos de agenda, sin el turno actual.
  const carga = useCarga(async () => {
    if (!turno) return null;
    const r = await serviciosAnteriores(turno.animalId, turno.prestacionId);
    if (!r.exito || !r.valor) return r.mensaje;
    setAnteriores(r.valor.servicios.filter((s) => s.turnoId !== turno.id));
    setUltimo(r.valor.ultimo && r.valor.ultimo.turnoId !== turno.id ? r.valor.ultimo : null);
    return null;
  }, [turno?.id]);

  // Un turno de otro profesional no se distingue de uno que no existe.
  if (!esVeterinario || !turno) {
    return (
      <Pantalla>
        <Vacio icono="today-outline" titulo="Turno no disponible" texto="No encontramos ese turno en tu agenda." accion={{ texto: 'Volver a la agenda', onPress: () => router.navigate('/agenda') }} />
      </Pantalla>
    );
  }

  if (!carga.listo) return <EstadoCarga error={carga.error} reintentar={carga.recargar} />;

  const prestacion = obtenerPrestacion(turno.prestacionId);
  const dato = (etiqueta: string, valor: string) =>
    valor.trim() ? (
      <View className="gap-0.5">
        <Text className="font-nunito-semi text-sm text-texto-suave dark:text-texto-suave-oscuro">{etiqueta}</Text>
        <Parrafo>{valor}</Parrafo>
      </View>
    ) : null;

  // B-016: la API crea la consulta (o devuelve la que ya existe) y se abre.
  const abrirConsulta = async () => {
    if (abriendo) return;
    setAbriendo(true);
    const r = await iniciarORetomar(turno.id);
    setAbriendo(false);
    if (!r.exito) {
      avisar(r.mensaje, 'error');
      return;
    }
    if (turno.estado === 'En espera') turno.estado = 'En curso';
    router.push({ pathname: '/consulta/[turnoId]', params: { turnoId: String(turno.id) } });
  };

  return (
    <Pantalla>
      <Titulo>
        {hora(turno.inicio)}–{hora(turno.fin)}
      </Titulo>
      <Nota>{diaLargo(turno.inicio)}</Nota>

      <Tarjeta>
        <View className="flex-row flex-wrap gap-2">
          <EstadoTurno estado={turno.estado} />
        </View>
        <Parrafo>
          {turno.nombrePrestacion || prestacion?.nombre || 'Servicio'}
          {prestacion?.duracionMinutos ? ` · ${prestacion.duracionMinutos} min` : ''}
        </Parrafo>
        {ultimo ? (
          <View accessibilityRole="text" className="rounded-boton bg-info-suave p-3 dark:bg-info-suave-oscuro">
            <Text className="font-nunito text-base text-texto dark:text-texto-oscuro">
              <Text className="font-nunito-negrita">Ya tuvo este servicio </Text>
              el {diaCorto(ultimo.fecha)} con {ultimo.profesional}.
            </Text>
          </View>
        ) : null}
        {turno.estado === 'Pendiente de seña' ? <Nota>Espera la seña en Recepción: todavía no está confirmado.</Nota> : null}
        {turno.estado === 'Cancelado' && turno.motivoCancelacion ? <Nota>Motivo de la cancelación: {turno.motivoCancelacion}</Nota> : null}
        {prestacion?.requiereConsentimiento && turno.estado === 'En espera' ? (
          <Nota>Este procedimiento necesita el consentimiento informado firmado por el responsable (RN-10): si falta, la atención no se inicia.</Nota>
        ) : null}

        {turno.estado === 'En espera' ? (
          <Boton texto={abriendo ? 'Abriendo…' : 'Iniciar atención'} icono="play-outline" onPress={abrirConsulta} />
        ) : turno.estado === 'En curso' || turno.estado === 'Finalizado' ? (
          <Boton
            texto={turno.estado === 'En curso' ? 'Continuar consulta' : 'Ver consulta'}
            icono="document-text-outline"
            variante="secundario"
            onPress={abrirConsulta}
          />
        ) : null}
        {turno.estado === 'Confirmado' ? <Nota>«Iniciar atención» aparece cuando Recepción registra la llegada.</Nota> : null}
      </Tarjeta>

      <Subtitulo punto="primario">Paciente</Subtitulo>
      <Tarjeta>
        <Text className="font-nunito-negrita text-lg text-texto dark:text-texto-oscuro">{turno.nombreAnimal || 'Paciente'}</Text>
        {dato('Especie', turno.especie ?? '')}
        <View className="gap-0.5">
          <Text className="font-nunito-semi text-sm text-texto-suave dark:text-texto-suave-oscuro">Servicios anteriores</Text>
          {anteriores.length === 0 ? (
            <Parrafo suave>Sin servicios anteriores en la clínica.</Parrafo>
          ) : (
            anteriores.slice(0, 5).map((t) => (
              <Parrafo key={t.turnoId}>
                • {diaCorto(t.fecha)} · {t.prestacion} · {t.profesional}
              </Parrafo>
            ))
          )}
        </View>
        <FilaAcciones>
          <Boton
            texto="Ver historia clínica"
            icono="folder-open-outline"
            variante="secundario"
            onPress={() => router.push({ pathname: '/paciente/[animalId]', params: { animalId: String(turno.animalId), nombre: turno.nombreAnimal ?? '' } })}
          />
        </FilaAcciones>
      </Tarjeta>

      <Subtitulo punto="suave">Responsable</Subtitulo>
      <Tarjeta>
        <Text className="font-nunito-negrita text-base text-texto dark:text-texto-oscuro">{turno.nombreCliente || 'Responsable'}</Text>
        <Nota>Los datos de contacto están en el escritorio (Recepción).</Nota>
      </Tarjeta>
    </Pantalla>
  );
}
