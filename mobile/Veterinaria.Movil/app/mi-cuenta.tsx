import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Boton } from '../components/Boton';
import { Campo } from '../components/Campo';
import { EstadoCarga } from '../components/EstadoCarga';
import { FilaAcciones } from '../components/FilaAcciones';
import { Pantalla } from '../components/Pantalla';
import { Selector } from '../components/Selector';
import { Tarjeta } from '../components/Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from '../components/Textos';
import { Vacio } from '../components/Vacio';
import { useAviso } from '../context/AvisoContext';
import { useSesion } from '../context/SesionContext';
import { useCarga } from '../hooks/useCarga';
import { actualizarPerfil, cambiarContrasena, type CuentaYo, type DatosPerfil, leerCuenta } from '../services/api/cuentaApi';
import { departamentos } from '../services/cuentaService';

// «Mi cuenta» del Cliente (A-009, B-006) con la API: GET y PUT /api/v1/cuentas/yo y PUT /api/v1/cuentas/yo/contrasena.
// Se editan nombre, teléfono y dirección. El correo no se cambia y el documento lo corrige Recepción (RN-42).
// Al cambiar la contraseña la API cierra todas las sesiones (D-PER-05): se vuelve a ingresar.
export default function MiCuenta() {
  const router = useRouter();
  const avisar = useAviso();
  const { usuario, salir } = useSesion();
  const esCliente = usuario?.rol === 'Cliente';
  const [cuenta, setCuenta] = useState<CuentaYo | null>(null);
  const [editando, setEditando] = useState(false);
  const [datos, setDatos] = useState<DatosPerfil | null>(null);
  const [cambiandoClave, setCambiandoClave] = useState(false);
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetida, setRepetida] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const carga = useCarga(async () => {
    if (!esCliente) return null;
    const r = await leerCuenta();
    if (r.cuenta) setCuenta(r.cuenta);
    return r.error;
  }, [esCliente]);

  if (!esCliente) {
    return (
      <Pantalla>
        <Vacio icono="person-circle-outline" titulo="Ingresá para ver tu cuenta" accion={{ texto: 'Ingresar', onPress: () => router.replace('/ingresar') }} />
      </Pantalla>
    );
  }

  if (!carga.listo || !cuenta) return <EstadoCarga error={carga.error} reintentar={carga.recargar} />;

  const dato = (etiqueta: string, valor: string) =>
    valor.trim() ? (
      <View className="gap-0.5">
        <Nota>{etiqueta}</Nota>
        <Parrafo>{valor}</Parrafo>
      </View>
    ) : null;

  const direccion = [`${cuenta.calle} ${cuenta.numeroPuerta}`.trim(), cuenta.apartamento ? `apto. ${cuenta.apartamento}` : '', cuenta.localidad, cuenta.departamento]
    .filter(Boolean)
    .join(', ');

  const mensajeError = error ? (
    <View accessibilityRole="alert" className="rounded-boton bg-peligro-suave p-3 dark:bg-peligro-suave-oscuro">
      <Text className="font-nunito-semi text-base text-peligro dark:text-peligro-oscuro">{error}</Text>
    </View>
  ) : null;

  const empezarEdicion = () => {
    setDatos({
      nombre: cuenta.nombre, apellido: cuenta.apellido, telefono: cuenta.telefono, calle: cuenta.calle, numeroPuerta: cuenta.numeroPuerta,
      apartamento: cuenta.apartamento, localidad: cuenta.localidad, departamento: cuenta.departamento, referencias: cuenta.referencias,
    });
    setError('');
    setEditando(true);
  };

  const cambiar = (c: Partial<DatosPerfil>) => {
    setDatos((d) => (d ? { ...d, ...c } : d));
    setError('');
  };

  const guardar = async () => {
    if (!datos || enviando) return;
    setEnviando(true);
    const r = await actualizarPerfil(datos);
    setEnviando(false);
    if (!r.exito) return setError(r.mensaje);
    avisar(r.mensaje, 'exito');
    setEditando(false);
    void carga.recargar();
  };

  const guardarContrasena = async () => {
    if (enviando) return;
    if (!actual) return setError('Escribí tu contraseña actual.');
    if (nueva.length < 8 || nueva.length > 64) return setError('La contraseña nueva debe tener entre 8 y 64 caracteres.');
    if (nueva !== repetida) return setError('Las dos contraseñas nuevas no coinciden.');
    setEnviando(true);
    const r = await cambiarContrasena(actual, nueva);
    setEnviando(false);
    if (!r.exito) return setError(r.mensaje);
    avisar(r.mensaje, 'exito');
    // La API ya cerró las sesiones: se olvida la de este celular y se vuelve a ingresar.
    salir();
    router.replace('/ingresar');
  };

  return (
    <Pantalla>
      <Titulo>Mi cuenta</Titulo>

      <Tarjeta>
        <Subtitulo>Tus datos</Subtitulo>
        {editando && datos ? (
          <>
            <Campo etiqueta="Nombre" value={datos.nombre} onChangeText={(nombre) => cambiar({ nombre })} maxLength={60} autoComplete="given-name" />
            <Campo etiqueta="Apellido" value={datos.apellido} onChangeText={(apellido) => cambiar({ apellido })} maxLength={60} autoComplete="family-name" />
            <Campo etiqueta="Teléfono" value={datos.telefono} onChangeText={(telefono) => cambiar({ telefono })} maxLength={20} keyboardType="phone-pad" autoComplete="tel" />
            <Campo etiqueta="Calle" value={datos.calle} onChangeText={(calle) => cambiar({ calle })} maxLength={100} />
            <Campo etiqueta="Número de puerta" value={datos.numeroPuerta} onChangeText={(numeroPuerta) => cambiar({ numeroPuerta })} maxLength={10} />
            <Campo etiqueta="Apartamento" opcional value={datos.apartamento} onChangeText={(apartamento) => cambiar({ apartamento })} maxLength={10} />
            <Campo etiqueta="Localidad" value={datos.localidad} onChangeText={(localidad) => cambiar({ localidad })} maxLength={60} />
            <Selector etiqueta="Departamento" valor={datos.departamento} opciones={departamentos} onCambio={(departamento) => cambiar({ departamento })} />
            <Campo etiqueta="Referencias" opcional value={datos.referencias} onChangeText={(referencias) => cambiar({ referencias })} maxLength={200} />
            {mensajeError}
            <FilaAcciones>
              <Boton texto="Cancelar" variante="terciario" onPress={() => setEditando(false)} />
              <Boton texto={enviando ? 'Guardando…' : 'Guardar'} icono="save-outline" onPress={() => void guardar()} deshabilitado={enviando} />
            </FilaAcciones>
          </>
        ) : (
          <>
            {dato('Nombre', `${cuenta.nombre} ${cuenta.apellido}`)}
            {dato('Correo', cuenta.correo)}
            {dato('Teléfono', cuenta.telefono)}
            {cuenta.numeroDocumento ? dato('Documento', `${cuenta.tipoDocumento} ${cuenta.numeroDocumento}`) : null}
            {dato('Dirección', direccion)}
            {dato('Referencias', cuenta.referencias)}
            <Nota>El correo no se cambia y el documento lo corrige Recepción (RN-42).</Nota>
            <Boton texto="Editar mis datos" icono="create-outline" variante="secundario" onPress={empezarEdicion} />
          </>
        )}
      </Tarjeta>

      <Tarjeta>
        <Subtitulo>Contraseña</Subtitulo>
        {cambiandoClave ? (
          <>
            <Campo etiqueta="Contraseña actual" value={actual} onChangeText={(v) => { setActual(v); setError(''); }} secureTextEntry autoComplete="current-password" maxLength={64} />
            <Campo etiqueta="Contraseña nueva" ayuda="Entre 8 y 64 caracteres." value={nueva} onChangeText={(v) => { setNueva(v); setError(''); }} secureTextEntry autoComplete="new-password" maxLength={64} />
            <Campo etiqueta="Repetí la contraseña nueva" value={repetida} onChangeText={(v) => { setRepetida(v); setError(''); }} secureTextEntry autoComplete="new-password" maxLength={64} />
            {mensajeError}
            <Nota>Al cambiarla se cierran tus sesiones en todos los dispositivos y volvés a ingresar.</Nota>
            <FilaAcciones>
              <Boton texto="Cancelar" variante="terciario" onPress={() => setCambiandoClave(false)} />
              <Boton texto="Cambiar contraseña" icono="key-outline" onPress={() => void guardarContrasena()} deshabilitado={enviando} />
            </FilaAcciones>
          </>
        ) : (
          <>
            <Parrafo>Cambiala con tu contraseña actual. Si no la recordás, podés recuperarla con un código por correo.</Parrafo>
            <FilaAcciones>
              <Boton texto="Cambiar contraseña" icono="key-outline" variante="secundario" onPress={() => { setCambiandoClave(true); setError(''); setActual(''); setNueva(''); setRepetida(''); }} />
              <Boton texto="No la recuerdo" variante="terciario" onPress={() => router.push('/recuperar?desde=cuenta')} />
            </FilaAcciones>
          </>
        )}
      </Tarjeta>
    </Pantalla>
  );
}
