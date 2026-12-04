import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { Icono } from '../../components/Icono';
import { Insignia } from '../../components/Insignia';
import { NivelAsistencia } from '../../components/NivelAsistencia';
import { Pantalla } from '../../components/Pantalla';
import { Tarjeta } from '../../components/Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from '../../components/Textos';
import { Vacio } from '../../components/Vacio';
import { useSesion } from '../../context/SesionContext';
import { obtenerParaPersonal as obtenerAnimal } from '../../services/animalService';
import { cola, COBERTURA_KM, deVeterinario, enHorarioClinica, MINUTOS_ESCALAR_ROJO, paraProximoDia } from '../../services/asistenciaService';
import type { SolicitudAsistencia } from '../../types/Asistencia';

const SEGUNDOS_ACTUALIZAR = 30;

// Asistencias del Veterinario (B-015, RF-VET-16, RF-VET-17), como Asistencias.razor: arriba las que le ofrecieron
// o aceptó y, debajo, la cola de la clínica por prioridad, para leer. Ofrecer y registrar por teléfono es de Recepción.
export default function Asistencias() {
  const router = useRouter();
  const { usuario } = useSesion();
  const personalId = usuario?.rol === 'Veterinario' ? usuario.id : null;
  const [mias, setMias] = useState<SolicitudAsistencia[]>([]);
  const [resto, setResto] = useState<SolicitudAsistencia[]>([]);
  const [ahora, setAhora] = useState(Date.now());

  // Se vuelve a leer al entrar y cada 30 segundos (los plazos de RN-50 y RN-55 corren solos).
  useFocusEffect(
    useCallback(() => {
      const cargar = () => {
        if (personalId === null) return;
        const propias = deVeterinario(personalId);
        setMias(propias);
        setResto(cola().filter((s) => !propias.includes(s)));
        setAhora(Date.now());
      };
      cargar();
      const reloj = setInterval(cargar, SEGUNDOS_ACTUALIZAR * 1000);
      return () => clearInterval(reloj);
    }, [personalId]),
  );

  if (personalId === null) {
    return (
      <Pantalla>
        <Vacio icono="navigate-outline" titulo="Las asistencias son para veterinarios" accion={{ texto: 'Ir al inicio', onPress: () => router.navigate('/') }} />
      </Pantalla>
    );
  }

  const antiguedad = (fecha: number) => {
    const minutos = Math.max(0, Math.floor((ahora - fecha) / 60000));
    return minutos >= 60 ? `hace ${Math.floor(minutos / 60)} h` : `hace ${minutos} min`;
  };

  const tarjeta = (s: SolicitudAsistencia) => {
    const animal = s.animalId ? obtenerAnimal(s.animalId) : undefined;
    const ofrecidaAMi = s.estado === 'Ofrecida' && s.ofrecidaA.includes(personalId);
    return (
      <Tarjeta
        key={s.id}
        onPress={() => router.push({ pathname: '/asistencias/[id]', params: { id: String(s.id) } })}
        etiqueta={`Solicitud ${s.id}, nivel ${s.nivel}, ${s.especie}, ${ofrecidaAMi ? 'te la ofrecieron' : s.estado}. Abrir`}
      >
        <View className="flex-row items-start gap-3">
          <View className="flex-1 gap-2">
            <NivelAsistencia nivel={s.nivel} />
            <Text className="font-nunito-negrita text-base text-texto dark:text-texto-oscuro">
              N.º {s.id} · {animal?.nombre ?? 'Sin registrar'} · {s.especie}
              {s.cantidad > 1 ? ` (${s.cantidad})` : ''}
            </Text>
            <Parrafo suave>
              {s.modalidad}
              {s.modalidad === 'Visita' && s.distanciaKm > 0 ? ` · ${s.distanciaKm} km` : ''} · {antiguedad(s.fechaCreacion)}
            </Parrafo>
          </View>
          <Icono nombre="chevron-forward-outline" color="texto-suave" tamano={18} />
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Insignia
            texto={ofrecidaAMi ? 'Te la ofrecieron: aceptá o rechazá' : s.estado}
            tipo={ofrecidaAMi || s.estado === 'Requiere coordinación de Recepción' ? 'aviso' : s.veterinarioId === personalId ? 'exito' : 'neutro'}
          />
          {s.reevaluacionPedida ? <Insignia texto="Reevaluación pedida (24 h)" tipo="info" /> : null}
          {paraProximoDia(s, ahora) ? <Insignia texto="Próximo día de atención" tipo="neutro" /> : null}
        </View>
      </Tarjeta>
    );
  };

  return (
    <Pantalla>
      <Titulo>Asistencias</Titulo>
      <Nota>
        Orden: rojo, naranja, amarillo y verde; dentro de cada nivel, la más antigua primero. Cobertura {COBERTURA_KM} km · un rojo sin aceptar en {MINUTOS_ESCALAR_ROJO} minutos pasa a Recepción.
      </Nota>
      {!enHorarioClinica(ahora) ? (
        <View className="rounded-tarjeta bg-superficie-2 p-4 dark:bg-superficie-2-oscuro">
          <Text className="font-nunito-semi text-base text-texto dark:text-texto-oscuro">Fuera del horario de la clínica: lo que no es rojo queda para el próximo día de atención.</Text>
        </View>
      ) : null}

      <Subtitulo punto="aviso">Para vos</Subtitulo>
      {mias.length === 0 ? <Nota>No tenés solicitudes ofrecidas ni aceptadas.</Nota> : mias.map(tarjeta)}

      <Subtitulo punto="suave">Cola de la clínica</Subtitulo>
      {resto.length === 0 ? <Nota>No hay otras solicitudes activas.</Nota> : resto.map(tarjeta)}
      <Nota>Recepción ofrece cada solicitud a un veterinario elegible por especie y disponibilidad (RN-54).</Nota>
    </Pantalla>
  );
}
