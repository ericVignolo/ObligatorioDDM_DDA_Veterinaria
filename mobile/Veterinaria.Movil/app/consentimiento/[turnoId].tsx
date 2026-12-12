import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { Casilla } from '../../components/Casilla';
import { EstadoCarga } from '../../components/EstadoCarga';
import { EstadoConsentimiento } from '../../components/EstadoConsentimiento';
import { Pantalla } from '../../components/Pantalla';
import { Tarjeta } from '../../components/Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from '../../components/Textos';
import { Vacio } from '../../components/Vacio';
import { useAviso } from '../../context/AvisoContext';
import { useSesion } from '../../context/SesionContext';
import { useCarga } from '../../hooks/useCarga';
import { consentimiento, responderConsentimiento, type ConsentimientoApi } from '../../services/api/atencionApi';
import { LARGO_MAXIMO_NOMBRE, recordarEstado } from '../../services/consentimientoService';
import type { EstadoConsentimiento as Estado } from '../../types/Consentimiento';
import { diaLargo, hora } from '../../utils/fechas';
import { desdeApi } from '../../utils/fechasApi';

// Consentimiento informado (B-012, RF-CLI-11, CU-CLI-10) con la API (C-033, tramo 6), como FirmarConsentimiento.razor:
// leer, aceptar con casilla y nombre completo, no autorizar o retirar lo firmado (K-10). Es independiente de Términos
// y Privacidad (RN-43). La API controla la identidad, la versión vigente y si el turno ya empezó.
export default function Consentimiento() {
  const router = useRouter();
  const avisar = useAviso();
  const { usuario } = useSesion();
  const { turnoId } = useLocalSearchParams<{ turnoId: string }>();
  const [datos, setDatos] = useState<ConsentimientoApi | null>(null);
  const [acepta, setAcepta] = useState(false);
  const [nombre, setNombre] = useState('');
  const [errores, setErrores] = useState<{ acepta?: string; nombre?: string }>({});
  const [error, setError] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const clienteId = usuario?.rol === 'Cliente' ? usuario.id : null;
  const carga = useCarga(async () => {
    if (clienteId === null) return null;
    const r = await consentimiento(Number(turnoId));
    if (r.estado === 404 || r.estado === 403) {
      setDatos(null);
      return null;
    }
    if (!r.exito || !r.valor) return r.mensaje;
    setDatos(r.valor);
    return null;
  }, [turnoId, clienteId]);

  if (clienteId !== null && !carga.listo) return <EstadoCarga error={carga.error} reintentar={carga.recargar} />;

  // RN-18: no se distingue entre «no existe», «no es tuyo» y «no lo necesita».
  if (clienteId === null || !datos || datos.estado === 'No requiere') {
    return (
      <Pantalla>
        <Vacio icono="document-outline" titulo="Consentimiento no disponible" texto="No encontramos ese turno entre los tuyos o no necesita consentimiento." accion={{ texto: 'Ir a mis turnos', onPress: () => router.navigate('/turnos') }} />
      </Pantalla>
    );
  }

  const estado = datos.estado as Estado;
  const inicio = desdeApi(datos.inicio) ?? 0;
  // Se puede responder mientras el turno no empezó (K-02); si ya empezó, la API lo rechaza y lo explica.
  const puedeResponder = inicio > Date.now();

  const responder = async (aceptar: boolean) => {
    if (enviando) return;
    setEnviando(true);
    const r = await responderConsentimiento(datos.turnoId, aceptar, aceptar ? nombre : '');
    setEnviando(false);
    setConfirmando(false);
    if (!r.exito || !r.valor) {
      setError(r.mensaje);
      return;
    }
    setError('');
    setDatos(r.valor);
    recordarEstado(datos.turnoId, r.valor.estado as Estado);
    avisar(r.valor.mensaje || (aceptar ? 'Consentimiento firmado. Queda guardado junto al turno.' : 'No autorizaste el procedimiento.'), aceptar ? 'exito' : 'info');
    setAcepta(false);
    setNombre('');
    setErrores({});
  };

  const enviar = () => {
    const e = {
      acepta: acepta ? undefined : 'Marcá que leíste y aceptás el consentimiento.',
      nombre: nombre.trim() ? undefined : 'Escribí tu nombre completo.',
    };
    setErrores(e);
    setError('');
    if (!e.acepta && !e.nombre) void responder(true);
  };

  const dato = (etiqueta: string, valor: string) => (
    <View className="flex-row justify-between gap-3 border-b border-borde py-2 dark:border-borde-oscuro">
      <Text className="font-nunito-semi text-base text-texto-suave dark:text-texto-suave-oscuro">{etiqueta}</Text>
      <Text className="flex-1 text-right font-nunito text-base text-texto dark:text-texto-oscuro">{valor}</Text>
    </View>
  );

  return (
    <Pantalla>
      <Titulo>{datos.titulo || 'Consentimiento informado'}</Titulo>
      <EstadoConsentimiento estado={estado} />

      <Tarjeta>
        {dato('Procedimiento', datos.prestacion)}
        {dato('Paciente', datos.animal)}
        {dato('Turno', `${diaLargo(inicio)}, ${hora(inicio)} (n.º ${datos.turnoId})`)}
        {datos.version ? dato('Versión', datos.version) : null}
      </Tarjeta>

      <Tarjeta>
        <Subtitulo>Texto del consentimiento</Subtitulo>
        <Parrafo>{datos.texto || 'El documento no está disponible. Consultá en la clínica.'}</Parrafo>
      </Tarjeta>

      {error ? (
        <View accessibilityRole="alert" className="rounded-boton bg-peligro-suave p-3 dark:bg-peligro-suave-oscuro">
          <Text className="font-nunito-semi text-base text-peligro dark:text-peligro-oscuro">{error}</Text>
        </View>
      ) : null}

      {estado === 'Firmado' ? (
        <>
          <View className="gap-1 rounded-tarjeta bg-exito-suave p-4 dark:bg-exito-suave-oscuro">
            <Text className="font-nunito-negrita text-base text-texto dark:text-texto-oscuro">{datos.mensaje || 'Consentimiento firmado. Queda guardado junto al turno.'}</Text>
          </View>
          {!puedeResponder ? null : confirmando ? (
            <View className="gap-2 rounded-boton bg-superficie-2 p-3 dark:bg-superficie-2-oscuro">
              <Parrafo>¿Retirar el consentimiento? La cirugía no se podrá hacer. La firma anterior queda en el historial.</Parrafo>
              <Boton texto="Sí, retirar" variante="peligro" cargando={enviando} onPress={() => void responder(false)} />
              <Boton texto="No, volver" variante="terciario" onPress={() => setConfirmando(false)} />
            </View>
          ) : (
            <Boton texto="Retirar consentimiento" variante="secundario" onPress={() => setConfirmando(true)} />
          )}
        </>
      ) : puedeResponder ? (
        <>
          {estado === 'Versión nueva' ? <Parrafo>La clínica actualizó el documento: tenés que volver a firmarlo.</Parrafo> : null}
          {estado === 'Rechazado' ? <Parrafo>No autorizaste este procedimiento. Si cambiaste de opinión, podés firmarlo ahora.</Parrafo> : null}
          <Casilla
            marcada={acepta}
            onCambio={(v) => {
              setAcepta(v);
              setErrores((e) => ({ ...e, acepta: undefined }));
            }}
            etiqueta="Leí el texto, pude hacer preguntas y autorizo el procedimiento"
            error={errores.acepta}
          >
            <Parrafo>Leí el texto, pude hacer preguntas y autorizo el procedimiento.</Parrafo>
          </Casilla>
          <Campo
            etiqueta="Tu nombre completo, como figura en tu cuenta"
            value={nombre}
            onChangeText={(v) => {
              setNombre(v);
              setErrores((e) => ({ ...e, nombre: undefined }));
            }}
            error={errores.nombre}
            maxLength={LARGO_MAXIMO_NOMBRE}
            autoComplete="name"
            autoCapitalize="words"
          />
          <Nota>Se guardan la versión, la fecha, el canal y una huella del texto. Es independiente de los Términos y la Política de privacidad. No es una firma electrónica avanzada.</Nota>
          <Boton texto="Firmar consentimiento" icono="create-outline" cargando={enviando} onPress={enviar} />
          {estado !== 'Rechazado' ? <Boton texto="No autorizo" variante="secundario" cargando={enviando} onPress={() => void responder(false)} /> : null}
        </>
      ) : (
        <Parrafo suave>El turno ya empezó o terminó: el consentimiento no se puede cambiar.</Parrafo>
      )}
    </Pantalla>
  );
}
