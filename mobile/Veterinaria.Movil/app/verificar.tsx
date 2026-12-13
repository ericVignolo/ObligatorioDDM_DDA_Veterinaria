import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Boton } from '../components/Boton';
import { Campo } from '../components/Campo';
import { Insignia } from '../components/Insignia';
import { Pantalla } from '../components/Pantalla';
import { Tarjeta } from '../components/Tarjeta';
import { Nota, Parrafo, Titulo } from '../components/Textos';
import { useAviso } from '../context/AvisoContext';
import { obtenerCodigoDesarrollo, obtenerCorreoPendiente, reenviarCodigo, verificar } from '../services/api/cuentaApi';

// Verificación del correo con un código de 6 números (A-007, D-REG-02) contra la API (C-033, tramo 3).
// Verificada la cuenta, se ingresa con la contraseña (como en Blazor) y el ingreso retoma la acción interrumpida (A-011).
export default function Verificar() {
  const router = useRouter();
  const avisar = useAviso();
  const [correo] = useState(obtenerCorreoPendiente());
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [exito, setExito] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [codigoDev, setCodigoDev] = useState(obtenerCodigoDesarrollo());

  if (!correo) {
    return (
      <Pantalla>
        <Titulo>Verificá tu correo</Titulo>
        <Parrafo>No hay una cuenta pendiente de verificar.</Parrafo>
        <Boton texto="Crear cuenta" icono="person-add-outline" onPress={() => router.replace('/registro')} />
      </Pantalla>
    );
  }

  const confirmar = async () => {
    if (enviando) return;
    if (!/^\d{6}$/.test(codigo.trim())) {
      setError('El código tiene 6 números.');
      return;
    }
    setError('');
    setEnviando(true);
    const r = await verificar(correo, codigo);
    setEnviando(false);
    setExito(r.exito);
    setMensaje(r.mensaje);
    setCodigo('');
    if (r.exito) {
      avisar(`${r.mensaje} Ingresá con tu contraseña.`, 'exito');
      router.replace('/ingresar');
    }
  };

  const reenviar = async () => {
    if (enviando) return;
    setEnviando(true);
    const r = await reenviarCodigo(correo);
    setEnviando(false);
    setExito(r.exito);
    setMensaje(r.mensaje);
    setCodigo('');
    setError('');
    setCodigoDev(obtenerCodigoDesarrollo());
  };

  return (
    <Pantalla>
      <Titulo>Verificá tu correo</Titulo>
      <Parrafo>
        Enviamos un código de 6 números a <Text className="font-nunito-negrita">{correo}</Text>. Vence a los 15 minutos.
      </Parrafo>

      {/* SOLO DESARROLLO: la API devuelve el código mientras no se envían correos reales. */}
      {codigoDev ? (
        <Tarjeta>
          <Insignia texto="Desarrollo" tipo="aviso" />
          <Parrafo>
            Como todavía no se envían correos, el código es <Text className="font-nunito-negrita">{codigoDev}</Text>.
          </Parrafo>
        </Tarjeta>
      ) : null}

      {mensaje ? (
        <View
          accessibilityLiveRegion="polite"
          className={`rounded-boton p-3 ${exito ? 'bg-info-suave dark:bg-info-suave-oscuro' : 'bg-peligro-suave dark:bg-peligro-suave-oscuro'}`}
        >
          <Text className={`font-nunito-semi text-base ${exito ? 'text-info dark:text-info-oscuro' : 'text-peligro dark:text-peligro-oscuro'}`}>{mensaje}</Text>
        </View>
      ) : null}

      <Campo
        etiqueta="Código"
        value={codigo}
        onChangeText={setCodigo}
        error={error}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        maxLength={6}
        onSubmitEditing={confirmar}
      />
      <Boton texto={enviando ? 'Verificando…' : 'Verificar'} icono="checkmark-circle-outline" onPress={confirmar} />
      <Boton texto="Enviarme otro código" variante="terciario" onPress={reenviar} />
      <Nota>Tenés 5 intentos por código y podés pedir hasta 3 códigos por hora.</Nota>
    </Pantalla>
  );
}
