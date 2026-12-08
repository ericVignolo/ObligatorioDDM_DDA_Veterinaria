import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { Boton } from '../../../components/Boton';
import { CarnetSanitario } from '../../../components/CarnetSanitario';
import { FotoAnimal } from '../../../components/FotoAnimal';
import { Insignia } from '../../../components/Insignia';
import { Pantalla } from '../../../components/Pantalla';
import { SeguimientoInternacion } from '../../../components/SeguimientoInternacion';
import { Tarjeta } from '../../../components/Tarjeta';
import { Parrafo, Subtitulo, Titulo } from '../../../components/Textos';
import { Vacio } from '../../../components/Vacio';
import { useSesion } from '../../../context/SesionContext';
import { EstadoCarga } from '../../../components/EstadoCarga';
import { useCarga } from '../../../hooks/useCarga';
import { cargarAnimal, mostrarFecha, obtenerPorId } from '../../../services/animalService';
import { cargarInternaciones } from '../../../services/internacionService';
import { cargarCarnet } from '../../../services/vacunaService';
import type { Animal } from '../../../types/Animal';

// Ficha del animal (B-007, RF-CLI-01). Si no existe o no es del Cliente, no se distingue el caso (RN-18).
export default function FichaAnimal() {
  const router = useRouter();
  const { usuario } = useSesion();
  const { id } = useLocalSearchParams<{ id: string }>();
  const cuentaId = usuario?.rol === 'Cliente' ? usuario.id : null;
  // Se vuelve a leer de la API al volver de «Editar» para mostrar los datos nuevos.
  const carga = useCarga(async () => (cuentaId === null ? null : ((await cargarAnimal(Number(id), cuentaId)) ?? (await cargarCarnet(Number(id))) ?? (await cargarInternaciones()))), [id, cuentaId]);
  const animal: Animal | undefined = cuentaId === null ? undefined : obtenerPorId(Number(id), cuentaId);

  if (cuentaId !== null && !carga.listo) return <EstadoCarga error={carga.error} reintentar={carga.recargar} />;

  if (!usuario || !animal) {
    return (
      <Pantalla>
        <Vacio icono="paw-outline" titulo="Animal no disponible" texto="No encontramos ese animal entre los tuyos." accion={{ texto: 'Ir a mis animales', onPress: () => router.navigate('/animales') }} />
      </Pantalla>
    );
  }

  const dato = (etiqueta: string, valor: string) => (
    <View className="flex-row justify-between gap-3 border-b border-borde py-2 dark:border-borde-oscuro">
      <Text className="font-nunito-semi text-base text-texto-suave dark:text-texto-suave-oscuro">{etiqueta}</Text>
      <Text className="flex-1 text-right font-nunito text-base text-texto dark:text-texto-oscuro">{valor || 'Sin dato'}</Text>
    </View>
  );

  return (
    <Pantalla>
      <FotoAnimal uri={animal.foto} nombre={animal.nombre} tamano="grande" />
      <View className="gap-2">
        <Titulo>{animal.nombre}</Titulo>
        <View className="flex-row flex-wrap items-center gap-2">
          <Parrafo suave>{animal.especie}</Parrafo>
          {animal.esGrupo ? <Insignia texto={`Grupo de ${animal.cantidadGrupo}`} tipo="info" /> : null}
        </View>
      </View>

      <Tarjeta>
        <Subtitulo>Datos</Subtitulo>
        {dato('Raza', animal.raza)}
        {dato('Sexo', animal.sexo)}
        {!animal.esGrupo ? dato('Nacimiento', mostrarFecha(animal.fechaNacimiento)) : null}
        {!animal.esGrupo ? dato('Microchip', animal.microchip) : null}
        {dato('Caravana', animal.caravana)}
      </Tarjeta>

      <Tarjeta>
        <Subtitulo>Responsable</Subtitulo>
        <Parrafo>{usuario.nombre}</Parrafo>
        <Subtitulo>Señas particulares</Subtitulo>
        <Parrafo>{animal.senasParticulares || 'Sin dato'}</Parrafo>
        <Subtitulo>Antecedentes informados</Subtitulo>
        <Parrafo>{animal.antecedentes || 'Sin dato'}</Parrafo>
      </Tarjeta>

      <Boton texto={`Reservar turno para ${animal.nombre}`} icono="calendar-outline" onPress={() => router.push({ pathname: '/reservar', params: { animal: String(animal.id) } })} />
      <Boton texto={`Pedir asistencia para ${animal.nombre}`} icono="medkit-outline" variante="acento" onPress={() => router.push({ pathname: '/asistencia/nueva', params: { animal: String(animal.id) } })} />
      <Boton texto="Editar" icono="create-outline" variante="secundario" onPress={() => router.push(`/animales/${animal.id}/editar`)} />

      <Boton texto="Historia clínica" icono="document-text-outline" variante="secundario" onPress={() => router.push(`/animales/${animal.id}/historia`)} />

      <SeguimientoInternacion key={animal.id} animalId={animal.id} clienteId={usuario.id} nombre={animal.nombre} />

      <CarnetSanitario animalId={animal.id} clienteId={usuario.id} nombre={animal.nombre} />
    </Pantalla>
  );
}
