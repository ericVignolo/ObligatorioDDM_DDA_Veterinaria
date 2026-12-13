import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { EstadoCarga } from '../components/EstadoCarga';
import { Insignia } from '../components/Insignia';
import { Pantalla } from '../components/Pantalla';
import { Tarjeta } from '../components/Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from '../components/Textos';
import { Vacio } from '../components/Vacio';
import { useSesion } from '../context/SesionContext';
import { useCarga } from '../hooks/useCarga';
import { misCargos, type CargoCliente } from '../services/api/cobroApi';
import { formatearPrecio } from '../services/prestacionService';
import { diaCorto } from '../utils/fechas';

// Cuenta corriente del Cliente (CLI-12): cargos de las atenciones, lo pagado, el saldo y los comprobantes.
// Solo lectura (decisión de Diego, 2026-12-07): se paga en Recepción, no hay pago en línea (DT-ALC-02).
export default function CuentaCorriente() {
  const router = useRouter();
  const { usuario } = useSesion();
  const esCliente = usuario?.rol === 'Cliente';
  const [cargos, setCargos] = useState<CargoCliente[]>([]);

  const carga = useCarga(async () => {
    if (!esCliente) return null;
    const r = await misCargos();
    if (!r.exito || !r.valor) return r.mensaje;
    setCargos(r.valor);
    return null;
  }, [esCliente]);

  if (!esCliente) {
    return (
      <Pantalla>
        <Vacio icono="wallet-outline" titulo="Ingresá para ver tu cuenta corriente" accion={{ texto: 'Ingresar', onPress: () => router.replace('/ingresar') }} />
      </Pantalla>
    );
  }

  if (!carga.listo) return <EstadoCarga error={carga.error} reintentar={carga.recargar} />;

  const saldo = cargos.reduce((total, c) => total + c.saldo, 0);
  const tipo = (estado: string) => (estado === 'Pagado' ? 'exito' : estado === 'Pago parcial' ? 'aviso' : 'neutro');

  return (
    <Pantalla>
      <Titulo>Cuenta corriente</Titulo>
      <Nota>Los cargos de las atenciones y los comprobantes de lo que pagaste. Se paga en Recepción.</Nota>

      <Tarjeta>
        <Text className="font-nunito-semi text-sm text-texto-suave dark:text-texto-suave-oscuro">Saldo pendiente</Text>
        <Text className="font-nunito-negrita text-2xl text-texto dark:text-texto-oscuro">{formatearPrecio(saldo)}</Text>
      </Tarjeta>

      {cargos.length === 0 ? (
        <Vacio icono="wallet-outline" titulo="Todavía no tenés cargos" texto="Cuando la clínica te atienda, el cargo aparece acá." />
      ) : (
        <>
          <Subtitulo punto="primario">Cargos ({cargos.length})</Subtitulo>
          {cargos.map((c) => (
            <Tarjeta key={c.id}>
              <View className="flex-row flex-wrap items-center justify-between gap-2">
                <Text className="font-nunito-negrita text-base text-texto dark:text-texto-oscuro">{diaCorto(c.fecha)}</Text>
                <Insignia texto={c.estado} tipo={tipo(c.estado)} />
              </View>
              <Parrafo>
                {c.descripcion}
                {c.animal ? ` · ${c.animal}` : ''}
                {c.esSena ? ' · seña' : ''}
              </Parrafo>
              <Nota>
                Importe {formatearPrecio(c.monto)} · pagado {formatearPrecio(c.pagado)} · saldo {formatearPrecio(c.saldo)}
              </Nota>
              {c.pagos.map((p) => (
                <Nota key={p.id}>
                  • Comprobante {p.numero} del {diaCorto(p.fecha)}: {formatearPrecio(p.monto)} ({p.medio}){p.anulado ? ` · anulado con la nota ${p.notaCredito}` : ''}
                </Nota>
              ))}
            </Tarjeta>
          ))}
        </>
      )}
    </Pantalla>
  );
}
