import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Boton } from '../components/Boton';
import { EstadoCarga } from '../components/EstadoCarga';
import { Pantalla } from '../components/Pantalla';
import { Tarjeta } from '../components/Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from '../components/Textos';
import { Vacio } from '../components/Vacio';
import { useSesion } from '../context/SesionContext';
import { useCarga } from '../hooks/useCarga';
import { api } from '../services/api/apiCliente';

type CuentaApi = {
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  tipoDocumento: string;
  numeroDocumento: string;
  calle: string;
  numeroPuerta: string;
  apartamento: string;
  localidad: string;
  departamento: string;
  referencias: string;
};

// «Mi cuenta» del Cliente (A-009, B-006) con la API (C-033, tramo 7): GET /api/v1/cuentas/yo.
// La API todavía no tiene la edición de los datos personales (igual que «Mi cuenta» de Blazor), así que se muestran
// en modo lectura. La contraseña se cambia con un código por correo (recuperación, D-REG-03).
export default function MiCuenta() {
  const router = useRouter();
  const { usuario } = useSesion();
  const esCliente = usuario?.rol === 'Cliente';
  const [cuenta, setCuenta] = useState<CuentaApi | null>(null);

  const carga = useCarga(async () => {
    if (!esCliente) return null;
    const r = await api.get<CuentaApi>('api/v1/cuentas/yo');
    if (!r.exito || !r.valor) return r.mensaje;
    setCuenta(r.valor);
    return null;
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

  return (
    <Pantalla>
      <Titulo>Mi cuenta</Titulo>

      <Tarjeta>
        <Subtitulo>Tus datos</Subtitulo>
        {dato('Nombre', `${cuenta.nombre} ${cuenta.apellido}`)}
        {dato('Correo', cuenta.correo)}
        {dato('Teléfono', cuenta.telefono)}
        {cuenta.numeroDocumento ? dato('Documento', `${cuenta.tipoDocumento} ${cuenta.numeroDocumento}`) : null}
        {dato('Dirección', direccion)}
        {dato('Referencias', cuenta.referencias)}
        <Nota>Para cambiar tus datos, avisá en Recepción. El documento solo lo cambia Recepción (RN-42).</Nota>
      </Tarjeta>

      <Tarjeta>
        <Subtitulo>Contraseña</Subtitulo>
        <Parrafo>Te mandamos un código al correo de tu cuenta para crear una contraseña nueva. Al cambiarla, volvés a ingresar.</Parrafo>
        <Boton texto="Cambiar contraseña" icono="key-outline" variante="secundario" onPress={() => router.push('/recuperar?desde=cuenta')} />
      </Tarjeta>
    </Pantalla>
  );
}
