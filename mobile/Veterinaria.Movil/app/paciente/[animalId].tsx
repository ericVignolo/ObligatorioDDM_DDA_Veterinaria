import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { EstadoCarga } from '../../components/EstadoCarga';
import { Pantalla } from '../../components/Pantalla';
import { RegistroClinico } from '../../components/RegistroClinico';
import { Tarjeta } from '../../components/Tarjeta';
import { Nota, Parrafo, Titulo } from '../../components/Textos';
import { Vacio } from '../../components/Vacio';
import { useAviso } from '../../context/AvisoContext';
import { useSesion } from '../../context/SesionContext';
import { useCarga } from '../../hooks/useCarga';
import { aConsulta, historiaVeterinario, type HistoriaApi } from '../../services/api/atencionApi';
import { LARGO_MOTIVO_ACCESO } from '../../services/historiaService';

// Historia clínica de un paciente para el Veterinario (B-015, «paciente autorizado») con la API (C-033, tramo 6),
// como HistoriaClinica.razor. Con un turno o una internación activos la API la entrega directamente; si no, pide
// el motivo del acceso, que queda registrado (P-RC-05, RN-40). Solo lectura.
export default function HistoriaPaciente() {
  const router = useRouter();
  const avisar = useAviso();
  const { usuario } = useSesion();
  const { animalId, nombre } = useLocalSearchParams<{ animalId: string; nombre?: string }>();
  const id = Number(animalId);
  const esVeterinario = usuario?.rol === 'Veterinario';
  const [historia, setHistoria] = useState<HistoriaApi | null>(null);
  const [pideMotivo, setPideMotivo] = useState(false);
  const [conMotivo, setConMotivo] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Primero sin motivo: si la API lo pide (MOTIVO_REQUERIDO), se muestra el campo.
  const carga = useCarga(async () => {
    if (!esVeterinario || historia) return null;
    const r = await historiaVeterinario(id, '');
    if (r.codigo === 'MOTIVO_REQUERIDO') {
      setPideMotivo(true);
      return null;
    }
    if (r.estado === 403 || r.estado === 404) return null;
    if (!r.exito || !r.valor) return r.mensaje;
    setHistoria(r.valor);
    return null;
  }, [id, esVeterinario]);

  if (!esVeterinario) {
    return (
      <Pantalla>
        <Vacio icono="paw-outline" titulo="Paciente no disponible" texto="La historia clínica completa es solo para veterinarios." accion={{ texto: 'Volver', onPress: () => router.back() }} />
      </Pantalla>
    );
  }

  if (!carga.listo) return <EstadoCarga error={carga.error} reintentar={carga.recargar} />;

  const acceder = async () => {
    if (!motivo.trim()) return setError('Escribí el motivo.');
    if (enviando) return;
    setEnviando(true);
    const r = await historiaVeterinario(id, motivo);
    setEnviando(false);
    if (!r.exito || !r.valor) return setError(r.mensaje);
    setError('');
    setConMotivo(true);
    setHistoria(r.valor);
  };

  const titulo = historia?.animal || nombre || 'Paciente';

  if (!historia && !pideMotivo) {
    return (
      <Pantalla>
        <Vacio icono="paw-outline" titulo="Paciente no disponible" texto="No encontramos ese paciente." accion={{ texto: 'Volver', onPress: () => router.back() }} />
      </Pantalla>
    );
  }

  return (
    <Pantalla>
      <Stack.Screen options={{ title: `Historia de ${titulo}` }} />
      <View className="gap-1">
        <Titulo>{titulo}</Titulo>
        {historia?.especie ? <Parrafo suave>{historia.especie}</Parrafo> : null}
      </View>

      {!historia ? (
        <Tarjeta>
          <Parrafo>Este animal no tiene un turno ni una internación activos con la clínica. Para leer su historia indicá el motivo del acceso; queda registrado.</Parrafo>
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
          <Boton texto="Ver la historia" icono="folder-open-outline" cargando={enviando} onPress={() => void acceder()} />
        </Tarjeta>
      ) : (
        <>
          <Nota>
            {conMotivo ? 'Acceso con motivo, registrado. ' : 'Paciente con atención activa: la lectura queda registrada. '}
            Consultas firmadas, de la más reciente a la más antigua; las enmiendas van debajo del original.
          </Nota>
          {historia.alergias.length > 0 ? (
            <Tarjeta>
              <Parrafo>Alergias registradas: {historia.alergias.join(', ')}</Parrafo>
            </Tarjeta>
          ) : null}
          {historia.consultas.length === 0 ? (
            <Vacio icono="document-text-outline" titulo={`Todavía no hay consultas firmadas para ${titulo}`} />
          ) : (
            historia.consultas.map((c) => (
              <RegistroClinico key={c.id} consulta={aConsulta(c)} onAbrirAdjunto={() => avisar('Los adjuntos se abren desde el escritorio.', 'info')} />
            ))
          )}
        </>
      )}
    </Pantalla>
  );
}
