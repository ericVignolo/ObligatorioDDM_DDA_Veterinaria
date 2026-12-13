import { desdeApi } from '../../utils/fechasApi';
import { api, type RespuestaApi } from './apiCliente';

// Cuenta corriente del Cliente (CLI-12, decisión de Diego 2026-12-07): solo lectura, con GET /api/v1/cobros.
// El cobro es presencial en Recepción (DT-ALC-02): no hay pago en línea.

export type PagoCliente = { id: number; numero: string; monto: number; medio: string; fecha: number; anulado: boolean; notaCredito: string };

export type CargoCliente = {
  id: number;
  animal: string;
  descripcion: string;
  monto: number;
  pagado: number;
  saldo: number;
  estado: string;
  fecha: number;
  esSena: boolean;
  pagos: PagoCliente[];
};

type PagoApi = { id: number; numero: string; monto: number; medio: string; fecha: string; anulado: boolean; notaCredito: string };
type CargoApi = Omit<CargoCliente, 'fecha' | 'pagos'> & { fecha: string; pagos: PagoApi[] };

export async function misCargos(): Promise<RespuestaApi<CargoCliente[]>> {
  const r = await api.get<{ items: CargoApi[] }>('api/v1/cobros?page=1&pageSize=50');
  return {
    ...r,
    valor: r.valor
      ? r.valor.items.map((c) => ({
          ...c,
          fecha: desdeApi(c.fecha) ?? 0,
          pagos: (c.pagos ?? []).map((p) => ({ ...p, fecha: desdeApi(p.fecha) ?? 0 })),
        }))
      : undefined,
  };
}
