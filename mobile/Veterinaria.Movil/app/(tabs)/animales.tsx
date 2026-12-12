import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Boton } from '../../components/Boton';
import { FotoAnimal } from '../../components/FotoAnimal';
import { Icono } from '../../components/Icono';
import { Insignia } from '../../components/Insignia';
import { Pantalla } from '../../components/Pantalla';
import { Tarjeta } from '../../components/Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from '../../components/Textos';
import { Vacio } from '../../components/Vacio';
import { useSesion } from '../../context/SesionContext';
import { EstadoCarga } from '../../components/EstadoCarga';
import { useCarga } from '../../hooks/useCarga';
import { useAviso } from '../../context/AvisoContext';
import { cargarEjemplos, cargarMisAnimales, obtenerDe } from '../../services/animalService';
import type { Animal } from '../../types/Animal';

// «Mis animales» del Cliente (B-007, RF-CLI-01). Solo ve los animales de los que es responsable (RN-18).
export default function Animales() {
  const router = useRouter();
  const { usuario } = useSesion();
  const cuentaId = usuario?.rol === 'Cliente' ? usuario.id : null;
  const avisar = useAviso();
  const [cargandoEjemplos, setCargandoEjemplos] = useState(false);
  // Se vuelve a leer de la API cada vez que se entra, para ver las altas y los cambios recién guardados.
  const carga = useCarga(async () => (cuentaId === null ? null : cargarMisAnimales(cuentaId)), [cuentaId]);
  const animales: Animal[] = cuentaId === null ? [] : obtenerDe(cuentaId);

  if (cuentaId === null) {
    return (
      <Pantalla>
        <Vacio icono="paw-outline" titulo="Ingresá para ver tus animales" accion={{ texto: 'Ingresar', onPress: () => router.navigate('/ingresar') }} />
      </Pantalla>
    );
  }

  if (!carga.listo) return <EstadoCarga error={carga.error} reintentar={carga.recargar} />;

  const ejemplos = async () => {
    if (cargandoEjemplos) return;
    setCargandoEjemplos(true);
    const r = await cargarEjemplos(cuentaId);
    setCargandoEjemplos(false);
    if (!r.exito) avisar(r.mensaje, 'error');
    await carga.recargar();
  };

  return (
    <Pantalla>
      <Titulo>Mis animales</Titulo>
      <Nota>Solo ves los animales de los que sos responsable.</Nota>
      <Boton texto="Registrar animal" icono="add-circle-outline" onPress={() => router.push('/animales/nuevo')} />

      {animales.length === 0 ? (
        <>
          <Vacio icono="paw-outline" titulo="Todavía no registraste ningún animal" texto="Registralo para poder reservar turnos y ver su historia." />
          <Boton texto="Cargar ejemplos (caballo y oveja)" variante="secundario" onPress={ejemplos} />
        </>
      ) : (
        // Diseño E: una sección por tipo, con su punto (individuales en primario, grupos en info como su insignia).
        [
          { titulo: 'Animales', punto: 'primario' as const, lista: animales.filter((a) => !a.esGrupo) },
          { titulo: 'Grupos', punto: 'info' as const, lista: animales.filter((a) => a.esGrupo) },
        ]
          .filter((s) => s.lista.length > 0)
          .map((s) => (
            <View key={s.titulo} className="gap-5">
              <Subtitulo punto={s.punto}>
                {s.titulo} ({s.lista.length})
              </Subtitulo>
              {s.lista.map((a) => (
                <TarjetaAnimal key={a.id} animal={a} onPress={() => router.push(`/animales/${a.id}`)} />
              ))}
            </View>
          ))
      )}
    </Pantalla>
  );
}

function TarjetaAnimal({ animal: a, onPress }: { animal: Animal; onPress: () => void }) {
  return (
    <Tarjeta onPress={onPress} etiqueta={`${a.nombre}, ${a.especie}. Ver ficha`}>
      <View className="flex-row items-center gap-3">
        <FotoAnimal uri={a.foto} nombre={a.nombre} decorativa />
        <View className="flex-1 gap-1">
          <Subtitulo>{a.nombre}</Subtitulo>
          <Parrafo suave>{[a.especie, a.raza].filter(Boolean).join(' · ')}</Parrafo>
          {a.esGrupo ? <Insignia texto={`Grupo de ${a.cantidadGrupo}`} tipo="info" /> : null}
        </View>
        <Icono nombre="chevron-forward-outline" color="texto-suave" tamano={18} />
      </View>
    </Tarjeta>
  );
}
