import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { FotoAnimal } from '../../components/FotoAnimal';
import { Pantalla } from '../../components/Pantalla';
import { RegistroClinico } from '../../components/RegistroClinico';
import { Tarjeta } from '../../components/Tarjeta';
import { Nota, Parrafo, Titulo } from '../../components/Textos';
import { Vacio } from '../../components/Vacio';
import { useAviso } from '../../context/AvisoContext';
import { useSesion } from '../../context/SesionContext';
import { obtenerParaPersonal as obtenerAnimal } from '../../services/animalService';
import { historiaParaVeterinario, LARGO_MOTIVO_ACCESO, necesitaMotivo, registrarLectura } from '../../services/historiaService';

// Historia clínica de un paciente para el Veterinario (B-015, «paciente autorizado»), como HistoriaClinica.razor.
// Con un turno, una internación o una asistencia activos se lee directamente; si no, pide el motivo del acceso,
// que queda registrado (P-RC-05, RN-40). Solo lectura: las enmiendas y la consulta nueva llegan en B-016.
export default function HistoriaPaciente() {
  const router = useRouter();
  const avisar = useAviso();
  const { usuario } = useSesion();
  const { animalId } = useLocalSearchParams<{ animalId: string }>();
  const id = Number(animalId);
  const esVeterinario = usuario?.rol === 'Veterinario';
  const animal = esVeterinario ? obtenerAnimal(id) : undefined;
  const pideMotivo = animal ? necesitaMotivo(animal.id) : false;
  const [autorizado, setAutorizado] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');

  // Sin motivo necesario, la lectura se registra al abrir (RN-40).
  useEffect(() => {
    if (animal && !pideMotivo && !autorizado && registrarLectura(usuario, animal.id, '').exito) setAutorizado(true);
  }, [animal, pideMotivo, autorizado, usuario]);

  if (!animal) {
    return (
      <Pantalla>
        <Vacio icono="paw-outline" titulo="Paciente no disponible" texto="La historia clínica completa es solo para veterinarios." accion={{ texto: 'Volver', onPress: () => router.back() }} />
      </Pantalla>
    );
  }

  const acceder = () => {
    if (!motivo.trim()) return setError('Escribí el motivo.');
    const r = registrarLectura(usuario, animal.id, motivo);
    if (!r.exito) return setError(r.mensaje);
    setAutorizado(true);
  };

  const historia = autorizado ? historiaParaVeterinario(animal.id) : [];

  return (
    <Pantalla>
      <Stack.Screen options={{ title: `Historia de ${animal.nombre}` }} />
      <View className="flex-row items-center gap-3">
        <FotoAnimal uri={animal.foto} nombre={animal.nombre} decorativa />
        <View className="flex-1">
          <Titulo>{animal.nombre}</Titulo>
          <Parrafo suave>{[animal.especie, animal.raza].filter(Boolean).join(' · ')}</Parrafo>
        </View>
      </View>

      {!autorizado ? (
        <Tarjeta>
          <Parrafo>Este animal no tiene un turno, una internación ni una asistencia activos con la clínica. Para leer su historia indicá el motivo del acceso; queda registrado.</Parrafo>
          <Campo
            etiqueta="Motivo del acceso"
            value={motivo}
            onChangeText={(v) => {
              setMotivo(v);
              setError('');
            }}
            error={error}
            maxLength={LARGO_MOTIVO_ACCESO}
          />
          <Boton texto="Ver la historia" icono="folder-open-outline" onPress={acceder} />
        </Tarjeta>
      ) : (
        <>
          <Nota>
            {pideMotivo ? 'Acceso con motivo, registrado. ' : 'Paciente con atención activa: la lectura queda registrada. '}
            Consultas firmadas, de la más reciente a la más antigua; las enmiendas van debajo del original.
          </Nota>
          {animal.antecedentes.trim() ? (
            <Tarjeta>
              <Parrafo>Antecedentes que indicó el responsable: {animal.antecedentes}</Parrafo>
            </Tarjeta>
          ) : null}
          {historia.length === 0 ? (
            <Vacio icono="document-text-outline" titulo={`Todavía no hay consultas firmadas para ${animal.nombre}`} />
          ) : (
            historia.map((c) => (
              <RegistroClinico
                key={c.id}
                consulta={c}
                onAbrirAdjunto={() => avisar('Los archivos se abren con un acceso temporal que emite la API (sección C).', 'info')}
              />
            ))
          )}
        </>
      )}
    </Pantalla>
  );
}
