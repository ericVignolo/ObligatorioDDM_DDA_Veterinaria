import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { Boton } from '../../components/Boton';
import { EstadoConsentimiento } from '../../components/EstadoConsentimiento';
import { EstadoTurno } from '../../components/EstadoTurno';
import { FilaAcciones } from '../../components/FilaAcciones';
import { FotoAnimal } from '../../components/FotoAnimal';
import { Insignia } from '../../components/Insignia';
import { Pantalla } from '../../components/Pantalla';
import { Tarjeta } from '../../components/Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from '../../components/Textos';
import { Vacio } from '../../components/Vacio';
import { useAviso } from '../../context/AvisoContext';
import { useSesion } from '../../context/SesionContext';
import { obtenerParaVeterinario, serviciosAnteriores, simularLlegada, ultimoDelMismoServicio } from '../../services/agendaService';
import { mostrarFecha, obtenerParaPersonal as obtenerAnimal } from '../../services/animalService';
import { llamar } from '../../services/clinicaService';
import { estadoDe as estadoConsentimiento, requiere } from '../../services/consentimientoService';
import { iniciar } from '../../services/consultaService';
import { obtenerPorId as obtenerCuenta } from '../../services/cuentaService';
import { obtenerPorId as obtenerPrestacion } from '../../services/prestacionService';
import { obtenerPorId as obtenerProfesional } from '../../services/profesionalService';
import { diaCorto, diaLargo, hora, mismoDia } from '../../utils/fechas';

// Detalle de un turno de la agenda del Veterinario (B-015, RF-VET-01): paciente, responsable, servicio, consentimiento
// y acceso a la historia (paciente autorizado, P-RC-05). Solo ve sus propios turnos.
// «Iniciar atención» abre la consulta (B-016).
export default function TurnoVeterinario() {
  const router = useRouter();
  const avisar = useAviso();
  const { usuario } = useSesion();
  const { turnoId } = useLocalSearchParams<{ turnoId: string }>();
  const profesionalId = usuario?.rol === 'Veterinario' ? usuario.profesionalId : undefined;
  const [, setVersion] = useState(0);
  const refrescar = () => setVersion((v) => v + 1);

  useFocusEffect(useCallback(() => refrescar(), []));

  const turno = profesionalId === undefined ? undefined : obtenerParaVeterinario(Number(turnoId), profesionalId);

  // Un turno de otro profesional no se distingue de uno que no existe.
  if (profesionalId === undefined || !turno) {
    return (
      <Pantalla>
        <Vacio icono="today-outline" titulo="Turno no disponible" texto="No encontramos ese turno en tu agenda." accion={{ texto: 'Volver a la agenda', onPress: () => router.navigate('/agenda') }} />
      </Pantalla>
    );
  }

  const animal = obtenerAnimal(turno.animalId);
  const responsable = obtenerCuenta(turno.clienteId);
  const prestacion = obtenerPrestacion(turno.prestacionId);
  const consentimiento = estadoConsentimiento(turno);
  // RN-10: una cirugía no empieza sin el consentimiento firmado.
  const faltaConsentimiento = requiere(turno) && consentimiento !== 'Firmado';
  // Servicios ya hechos (precisión de RF-VET-01, 2026-12-03): datos de agenda, sin el turno actual.
  const anteriores = serviciosAnteriores(turno.animalId).filter((t) => t.id !== turno.id);
  const ultimo = ultimoDelMismoServicio(turno.animalId, turno.prestacionId, turno.id);
  const nombreProfesional = (id: number) => obtenerProfesional(id)?.nombre ?? 'otro profesional';
  const dato =(etiqueta: string, valor: string) =>
    valor.trim() ? (
      <View className="gap-0.5">
        <Text className="font-nunito-semi text-sm text-texto-suave dark:text-texto-suave-oscuro">{etiqueta}</Text>
        <Parrafo>{valor}</Parrafo>
      </View>
    ) : null;

  // B-016: crea la consulta (o retoma la que ya existe) y la abre.
  const abrirConsulta = () => {
    if (turno.estado === 'En espera') {
      const r = iniciar(turno.id, usuario);
      if (!r.exito) {
        avisar(r.mensaje, 'error');
        refrescar();
        return;
      }
    }
    router.push({ pathname: '/consulta/[turnoId]', params: { turnoId: String(turno.id) } });
  };

  const llegadaDemo = () => {
    const r = simularLlegada(turno.id, profesionalId);
    avisar(r.mensaje, r.exito ? 'info' : 'error');
    refrescar();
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
          <EstadoConsentimiento estado={consentimiento} />
        </View>
        <Parrafo>{prestacion?.nombre ?? 'Servicio'}{prestacion?.duracionMinutos ? ` · ${prestacion.duracionMinutos} min` : ''}</Parrafo>
        {ultimo ? (
          <View accessibilityRole="text" className="rounded-boton bg-info-suave p-3 dark:bg-info-suave-oscuro">
            <Text className="font-nunito text-base text-texto dark:text-texto-oscuro">
              <Text className="font-nunito-negrita">Ya tuvo este servicio </Text>
              el {diaCorto(ultimo.inicio)} con {nombreProfesional(ultimo.profesionalId)}.
            </Text>
          </View>
        ) : null}
        {turno.estado === 'Pendiente de seña' ? <Nota>Espera la seña en Recepción: todavía no está confirmado.</Nota> : null}
        {turno.estado === 'Cancelado' && turno.motivoCancelacion ? <Nota>Motivo de la cancelación: {turno.motivoCancelacion}</Nota> : null}

        {turno.estado === 'En espera' ? (
          <>
            {faltaConsentimiento ? (
              <View accessibilityRole="alert" className="rounded-boton bg-aviso-suave p-3 dark:bg-aviso-suave-oscuro">
                <Text className="font-nunito text-base text-texto dark:text-texto-oscuro">
                  Este procedimiento necesita el consentimiento informado firmado por el responsable (RN-10). Todavía no está firmado.
                </Text>
              </View>
            ) : null}
            <Boton texto="Iniciar atención" icono="play-outline" deshabilitado={faltaConsentimiento} onPress={abrirConsulta} />
          </>
        ) : turno.estado === 'En curso' || turno.estado === 'Finalizado' ? (
          <Boton texto={turno.estado === 'En curso' ? 'Continuar consulta' : 'Ver consulta'} icono="document-text-outline" variante="secundario" onPress={abrirConsulta} />
        ) : null}
      </Tarjeta>

      <Subtitulo punto="primario">Paciente</Subtitulo>
      <Tarjeta>
        <View className="flex-row items-center gap-3">
          <FotoAnimal uri={animal?.foto ?? ''} nombre={animal?.nombre ?? 'Paciente'} decorativa />
          <View className="flex-1 gap-1">
            <Text className="font-nunito-negrita text-lg text-texto dark:text-texto-oscuro">{animal?.nombre ?? 'Paciente'}</Text>
            <Parrafo suave>{[animal?.especie, animal?.raza, animal?.sexo].filter(Boolean).join(' · ')}</Parrafo>
            {animal?.esGrupo ? <Insignia texto={`Grupo de ${animal.cantidadGrupo}`} tipo="info" /> : null}
          </View>
        </View>
        {animal?.fechaNacimiento ? dato('Nacimiento', mostrarFecha(animal.fechaNacimiento)) : null}
        {dato('Microchip', animal?.microchip ?? '')}
        {dato('Caravana', animal?.caravana ?? '')}
        {dato('Señas particulares', animal?.senasParticulares ?? '')}
        {dato('Antecedentes que indicó el responsable', animal?.antecedentes ?? '')}
        <View className="gap-0.5">
          <Text className="font-nunito-semi text-sm text-texto-suave dark:text-texto-suave-oscuro">Servicios anteriores</Text>
          {anteriores.length === 0 ? (
            <Parrafo suave>Sin servicios anteriores en la clínica.</Parrafo>
          ) : (
            anteriores.slice(0, 5).map((t) => (
              <Parrafo key={t.id}>
                • {diaCorto(t.inicio)} · {obtenerPrestacion(t.prestacionId)?.nombre ?? 'Servicio'} · {nombreProfesional(t.profesionalId)}
              </Parrafo>
            ))
          )}
        </View>
        <FilaAcciones>
          <Boton
            texto="Ver historia clínica"
            icono="folder-open-outline"
            variante="secundario"
            onPress={() => router.push({ pathname: '/paciente/[animalId]', params: { animalId: String(turno.animalId) } })}
          />
        </FilaAcciones>
      </Tarjeta>

      <Subtitulo punto="suave">Responsable</Subtitulo>
      <Tarjeta>
        <Text className="font-nunito-negrita text-base text-texto dark:text-texto-oscuro">
          {responsable ? `${responsable.nombre} ${responsable.apellido}` : 'Responsable'}
        </Text>
        {dato('Teléfono', responsable?.telefono ?? '')}
        {responsable?.telefono ? (
          <FilaAcciones>
            <Boton texto="Llamar" icono="call-outline" variante="secundario" onPress={() => llamar(responsable.telefono)} />
          </FilaAcciones>
        ) : null}
      </Tarjeta>

      {/* SOLO DEMOSTRACIÓN: en la versión final la llegada la registra Recepción desde el escritorio. */}
      {turno.estado === 'Confirmado' && mismoDia(turno.inicio, new Date()) ? (
        <Tarjeta>
          <Insignia texto="Demostración" tipo="aviso" />
          <Nota>Simula que Recepción registró la llegada, para ver el paciente En espera.</Nota>
          <Boton texto="Marcar la llegada" icono="enter-outline" variante="secundario" onPress={llegadaDemo} />
        </Tarjeta>
      ) : null}
    </Pantalla>
  );
}
