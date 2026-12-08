import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { EstadoCarga } from '../../../components/EstadoCarga';
import { FotoAnimal } from '../../../components/FotoAnimal';
import { Pantalla } from '../../../components/Pantalla';
import { RegistroClinico } from '../../../components/RegistroClinico';
import { Nota, Titulo } from '../../../components/Textos';
import { Vacio } from '../../../components/Vacio';
import { useAviso } from '../../../context/AvisoContext';
import { useSesion } from '../../../context/SesionContext';
import { useCarga } from '../../../hooks/useCarga';
import { cargarAnimal, obtenerPorId } from '../../../services/animalService';
import { adjuntosCliente, aConsulta, enlaceAdjunto, historiaCliente, type AdjuntoApi, type HistoriaApi } from '../../../services/api/atencionApi';

// Historia clínica del Cliente (B-009, RF-CLI-05, CU-CLI-05) con la API (C-033, tramo 6): solo lectura, solo
// consultas firmadas de sus animales (RN-12, RN-18). Los adjuntos se abren con un enlace que vence a los 5 minutos.
export default function HistoriaAnimal() {
  const router = useRouter();
  const avisar = useAviso();
  const { usuario } = useSesion();
  const { id } = useLocalSearchParams<{ id: string }>();
  const clienteId = usuario?.rol === 'Cliente' ? usuario.id : null;
  const [historia, setHistoria] = useState<HistoriaApi | null>(null);
  const [adjuntos, setAdjuntos] = useState<AdjuntoApi[]>([]);
  const [abriendo, setAbriendo] = useState(false);

  const carga = useCarga(async () => {
    if (clienteId === null) return null;
    const e = await cargarAnimal(Number(id), clienteId);
    if (e) return e;
    const [h, a] = await Promise.all([historiaCliente(Number(id)), adjuntosCliente(Number(id))]);
    if (h.estado === 404 || h.estado === 403) {
      setHistoria(null);
      return null;
    }
    if (!h.exito || !h.valor) return h.mensaje;
    setHistoria(h.valor);
    setAdjuntos(a.exito && a.valor ? a.valor : []);
    return null;
  }, [id, clienteId]);

  if (clienteId !== null && !carga.listo) return <EstadoCarga error={carga.error} reintentar={carga.recargar} />;

  const animal = clienteId === null ? undefined : obtenerPorId(Number(id), clienteId);

  // RN-18 y A-RC-14: no se distingue entre «no existe» y «no es tuyo», y no se muestra nada clínico.
  if (!animal || !historia) {
    return (
      <Pantalla>
        <Vacio icono="paw-outline" titulo="Animal no disponible" texto="No encontramos ese animal entre los tuyos." accion={{ texto: 'Ir a mis animales', onPress: () => router.navigate('/animales') }} />
      </Pantalla>
    );
  }

  // CU-CLI-05, pasos 5 a 7: la API emite un enlace temporal y el celular lo abre con su visor.
  const abrir = async (adjuntoId: number) => {
    if (abriendo) return;
    setAbriendo(true);
    const r = await enlaceAdjunto(animal.id, adjuntoId);
    setAbriendo(false);
    if (!r.exito || !r.valor) {
      avisar(r.mensaje, 'error');
      return;
    }
    try {
      await Linking.openURL(r.valor.url);
    } catch {
      avisar('No pudimos abrir el archivo en este celular.', 'error');
    }
  };

  return (
    <Pantalla>
      <Stack.Screen options={{ title: `Historia de ${animal.nombre}` }} />
      <View className="flex-row items-center gap-3">
        <FotoAnimal uri={animal.foto} nombre={animal.nombre} decorativa />
        <View className="flex-1">
          <Titulo>Historia clínica de {animal.nombre}</Titulo>
        </View>
      </View>
      <Nota>
        Consultas firmadas por la clínica, de la más reciente a la más antigua. Las correcciones (enmiendas) se muestran debajo del registro original, que
        nunca cambia. Los archivos se abren con un acceso que vence a los 5 minutos.
      </Nota>

      {historia.consultas.length === 0 ? (
        <Vacio icono="document-text-outline" titulo={`Todavía no hay consultas registradas para ${animal.nombre}`} texto="Cuando el veterinario firme una consulta, la vas a ver acá." />
      ) : (
        historia.consultas.map((c) => <RegistroClinico key={c.id} consulta={aConsulta(c, adjuntos)} onAbrirAdjunto={(a) => void abrir(a.id)} />)
      )}
    </Pantalla>
  );
}
