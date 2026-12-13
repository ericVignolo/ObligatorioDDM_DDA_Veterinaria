import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Fila } from '../components/Fila';
import { Opcion } from '../components/Opcion';
import { Pantalla } from '../components/Pantalla';
import { Tarjeta } from '../components/Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from '../components/Textos';
import { textoPantallaBloqueada } from '../services/notificacionService';
import { Vacio } from '../components/Vacio';
import { useAviso } from '../context/AvisoContext';
import { useSesion } from '../context/SesionContext';
import { EstadoCarga } from '../components/EstadoCarga';
import { useCarga } from '../hooks/useCarga';
import { cambiarPreferencia, canalesDe, cargarPreferencias, tiposLeidos, type TipoConCanal } from '../services/comunicacionesService';
import { obtenerPorCodigo } from '../services/legalService';

// Preferencias y privacidad del Cliente (B-012, RF-CLI-18, RF-CLI-20, CU-CLI-17). Separa lo que se puede cambiar,
// las aceptaciones obligatorias y los consentimientos clínicos (RN-43). Exportar o eliminar datos no está en la app.
export default function Preferencias() {
  const router = useRouter();
  const avisar = useAviso();
  const { usuario } = useSesion();
  const [, setCambios] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const esCliente = usuario?.rol === 'Cliente';
  // C-033, tramo 7: las preferencias y su canal salen de la API.
  const carga = useCarga(async () => (esCliente ? cargarPreferencias() : null), [esCliente]);

  if (!esCliente) {
    return (
      <Pantalla>
        <Vacio icono="options-outline" titulo="Ingresá como cliente para ver tus preferencias" accion={{ texto: 'Ir al inicio', onPress: () => router.navigate('/') }} />
      </Pantalla>
    );
  }

  if (!carga.listo) return <EstadoCarga error={carga.error} reintentar={carga.recargar} />;

  const tipos = tiposLeidos();
  const grupo = (tipo: TipoConCanal) => {
    return (
      <Tarjeta key={tipo.nombre}>
        <Text className="font-nunito-negrita text-base text-texto dark:text-texto-oscuro">{tipo.nombre}</Text>
        <Nota>{tipo.descripcion}</Nota>
        <View accessibilityRole="radiogroup" accessibilityLabel={`Canal para ${tipo.nombre}`} className="gap-2">
          {canalesDe(tipo).map((canal) => (
            <Opcion
              key={canal}
              titulo={canal}
              elegida={tipo.canal === canal}
              onPress={async () => {
                if (tipo.canal === canal || guardando) return;
                setGuardando(true);
                const r = await cambiarPreferencia(tipo, canal);
                setGuardando(false);
                avisar(r.mensaje, r.exito ? 'exito' : 'error');
                setCambios((n) => n + 1);
              }}
            />
          ))}
        </View>
      </Tarjeta>
    );
  };

  // La API guarda la versión aceptada al crear la cuenta; acá se muestra la vigente.
  const aceptado = (codigo: 'terminos' | 'privacidad') => {
    const vigente = obtenerPorCodigo(codigo);
    return (
      <Fila
        icono="document-text-outline"
        texto={vigente?.titulo ?? codigo}
        detalle={`Versión vigente ${vigente?.version ?? ''}. La aceptaste al crear la cuenta.`}
        onPress={() => router.push({ pathname: '/legales/[codigo]', params: { codigo } })}
      />
    );
  };

  return (
    <Pantalla>
      <Titulo>Preferencias y privacidad</Titulo>

      <Subtitulo>Avisos opcionales</Subtitulo>
      <Parrafo suave>Podés cambiarlos o apagarlos cuando quieras.</Parrafo>
      {tipos.filter((t) => !t.esencial).map(grupo)}

      <Subtitulo>Mensajes del servicio</Subtitulo>
      <Parrafo suave>Son parte de la atención: elegís por dónde te llegan.</Parrafo>
      {tipos.filter((t) => t.esencial).map(grupo)}
      {/* PM-03: lo que se ve en la pantalla bloqueada. */}
      <Nota>En la pantalla bloqueada las notificaciones solo dicen el tipo, por ejemplo «{textoPantallaBloqueada('Resumen clínico').cuerpo}», sin el nombre de tu animal ni datos de la consulta.</Nota>

      <Tarjeta>
        <Subtitulo>Aceptaciones obligatorias</Subtitulo>
        <Nota>Se aceptan al crear la cuenta y no se cambian desde las preferencias.</Nota>
        {aceptado('terminos')}
        {aceptado('privacidad')}
      </Tarjeta>

      <Tarjeta>
        <Subtitulo>Consentimientos clínicos</Subtitulo>
        <Parrafo suave>Cada consentimiento se firma desde el turno que lo pide, en Turnos o en Avisos. El historial completo lo guarda la clínica.</Parrafo>
      </Tarjeta>

      <Tarjeta>
        <Subtitulo>Privacidad en la app</Subtitulo>
        <Parrafo>La app no usa publicidad, analítica ni rastreadores, así que no hay nada opcional que aceptar para usarla.</Parrafo>
        <Nota>Descargar tus datos o pedir que se eliminen todavía no está en la app: se hace en «Mi cuenta» del sitio web.</Nota>
      </Tarjeta>

    </Pantalla>
  );
}
