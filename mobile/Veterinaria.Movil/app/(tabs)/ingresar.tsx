import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { FilaAcciones } from '../../components/FilaAcciones';
import { puedeReiniciar, reiniciarDemostracion } from '../../services/demoService';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { Insignia } from '../../components/Insignia';
import { Pantalla } from '../../components/Pantalla';
import { Tarjeta } from '../../components/Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from '../../components/Textos';
import { useAviso } from '../../context/AvisoContext';
import { useSesion } from '../../context/SesionContext';
import { CONTRASENA_DEMO } from '../../data/cuentasDemo';
import { ingresar as ingresarEnLaApi, salir as salirDeLaApi } from '../../services/api/sesionApi';
import { marcarPendiente } from '../../services/api/cuentaApi';
import { asistenciaPendiente, guardarIntencion, intencionVigente, rutaPendiente } from '../../services/intencionService';
import { obtenerPorId } from '../../services/prestacionService';
import { correoValido } from '../../utils/validacion';

// Cuentas de prueba del personal que trae la base de la API (contraseña Vitalia2026!).
// Los clientes se crean con «Crear cuenta». Completan el formulario, no lo saltean.
const PRUEBAS = [
  { texto: 'Dra. Lucía Ferreira · Veterinario', correo: 'ferreira@vitalia.uy' },
  { texto: 'Laura Benítez · Recepción', correo: 'recepcion@vitalia.uy' },
];

// Ingreso (A-008, B-006). Acción protegida → ingresar → volver a lo que se estaba haciendo (A-011, D-REG-05).
export default function Ingresar() {
  const router = useRouter();
  const avisar = useAviso();
  const { ingresar, motivoCierre } = useSesion();
  const { servicio, asistencia } = useLocalSearchParams<{ servicio?: string; asistencia?: string }>();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [errores, setErrores] = useState<{ correo?: string; contrasena?: string }>({});
  const [mensaje, setMensaje] = useState('');
  const [codigo, setCodigo] = useState('');
  const [pideCodigo, setPideCodigo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  // La intención se guarda en el cliente y dura 30 minutos (REG-09).
  if (servicio) guardarIntencion(Number(servicio));
  if (asistencia) guardarIntencion('asistencia');
  const elegido = intencionVigente() !== null ? obtenerPorId(intencionVigente() as number) : undefined;

  const entrar = async () => {
    if (enviando) return;
    const e: { correo?: string; contrasena?: string } = {};
    if (!correo.trim()) e.correo = 'Ingresá tu correo electrónico.';
    else if (!correoValido(correo)) e.correo = 'El correo no tiene un formato válido.';
    if (!contrasena) e.contrasena = 'Ingresá tu contraseña.';
    setErrores(e);
    setMensaje('');
    if (e.correo || e.contrasena) return;

    setEnviando(true);
    const r = await ingresarEnLaApi(correo, contrasena, pideCodigo ? codigo : undefined);
    setEnviando(false);
    if (r.tipo === 'error') {
      // La API no distingue entre correo inexistente y contraseña incorrecta.
      setMensaje(r.mensaje);
      return;
    }
    if (r.tipo === 'segundo-factor') {
      setPideCodigo(true);
      setMensaje(pideCodigo ? 'El código no es correcto.' : 'Escribí el código de 6 cifras de tu app de verificación.');
      return;
    }
    if (r.tipo === 'sin-verificar') {
      marcarPendiente(correo.trim().toLowerCase());
      avisar('Tu correo todavía no está verificado.', 'info');
      router.push('/verificar');
      return;
    }

    const usuario = r.usuario;
    // Recepción y Administrador trabajan en escritorio (MAPA_MOVIL.md).
    if (usuario.rol === 'Recepcionista' || usuario.rol === 'Administrador') {
      await salirDeLaApi();
      setMensaje(`${usuario.rol}: usá la versión de escritorio para tu trabajo.`);
      return;
    }
    ingresar(usuario);
    avisar(`Ingresaste como ${usuario.nombre}.`, 'exito');
    if (usuario.rol === 'Veterinario') {
      router.replace('/agenda');
      return;
    }
    // Vuelve a la acción interrumpida (reserva o asistencia), con el inicio debajo para poder volver (A-011).
    const pendiente = rutaPendiente();
    // Se limpia el parámetro para que la pestaña no vuelva a guardar la intención al redibujarse.
    router.setParams({ servicio: undefined, asistencia: undefined });
    router.replace('/');
    if (pendiente !== null) router.push(pendiente);
  };

  return (
    <Pantalla>
      <Titulo>Ingresá o creá tu cuenta</Titulo>
      {elegido ? <Parrafo>Para reservar «{elegido.nombre}» necesitás ingresar.</Parrafo> : null}
      {asistenciaPendiente() ? <Parrafo>Para pedir asistencia necesitás ingresar. Si es grave, llamá a la guardia.</Parrafo> : null}
      {/* PM-02: queda a la vista hasta que vuelva a ingresar. */}
      {motivoCierre ? (
        <View accessibilityRole="alert" className="rounded-boton bg-info-suave p-3 dark:bg-info-suave-oscuro">
          <Text className="font-nunito text-base text-texto dark:text-texto-oscuro">{motivoCierre}</Text>
        </View>
      ) : null}

      <Tarjeta>
        <Campo
          etiqueta="Correo electrónico"
          value={correo}
          onChangeText={setCorreo}
          error={errores.correo}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
        />
        <Campo
          etiqueta="Contraseña"
          value={contrasena}
          onChangeText={setContrasena}
          error={errores.contrasena}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          onSubmitEditing={entrar}
        />
        {pideCodigo ? (
          <Campo
            etiqueta="Código de verificación"
            value={codigo}
            onChangeText={setCodigo}
            keyboardType="number-pad"
            maxLength={6}
            autoComplete="one-time-code"
            onSubmitEditing={entrar}
          />
        ) : null}
        {mensaje ? (
          <View accessibilityLiveRegion="polite" className="rounded-boton bg-peligro-suave p-3 dark:bg-peligro-suave-oscuro">
            <Text className="font-nunito-semi text-base text-peligro dark:text-peligro-oscuro">{mensaje}</Text>
          </View>
        ) : null}
        <Boton texto={enviando ? 'Ingresando…' : 'Ingresar'} icono="log-in-outline" onPress={entrar} />
        <Pressable accessibilityRole="link" onPress={() => router.push('/recuperar')} className="min-h-12 justify-center">
          <Text className="font-nunito-semi text-base text-primario dark:text-primario-oscuro">¿Olvidaste tu contraseña?</Text>
        </Pressable>
      </Tarjeta>

      <Boton texto="Crear cuenta" icono="person-add-outline" variante="secundario" onPress={() => router.push('/registro')} />

      <Tarjeta>
        <Insignia texto="Demostración" tipo="info" />
        <Subtitulo>Cuentas de prueba</Subtitulo>
        <Nota>Completan el correo y la contraseña de demostración; después tocá «Ingresar».</Nota>
        <View className="mt-1 gap-2">
          {PRUEBAS.map((c) => (
            <Boton
              key={c.correo}
              texto={c.texto}
              variante="secundario"
              onPress={() => {
                setCorreo(c.correo);
                setContrasena(CONTRASENA_DEMO);
                setErrores({});
                setMensaje('');
              }}
            />
          ))}
        </View>
        {/* B-019: cada recorrido de demostración arranca con los mismos datos (docs/analisis/RECORRIDOS_MOVILES_DEMO.md). */}
        {puedeReiniciar() ? (
          <>
            <Nota>¿Querés repetir un recorrido desde el principio? Reiniciá la demostración: vuelven los datos iniciales y se cierra la sesión.</Nota>
            <FilaAcciones>
              <Boton texto="Reiniciar la demostración" icono="reload-outline" variante="terciario" onPress={reiniciarDemostracion} />
            </FilaAcciones>
          </>
        ) : null}
      </Tarjeta>
    </Pantalla>
  );
}
