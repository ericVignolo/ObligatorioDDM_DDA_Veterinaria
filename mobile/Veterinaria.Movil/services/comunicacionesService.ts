import type { Canal, TipoComunicacion } from '../types/Comunicacion';
import type { Resultado } from '../types/Cuenta';
import { api } from './api/apiCliente';

// Preferencias de comunicación del Cliente (B-012, RF-CLI-18, RF-CLI-20, RN-43) con la API (C-033, tramo 7):
// GET /api/v1/comunicaciones/preferencias y PUT /comunicaciones/preferencias/{tipoId}. La API guarda la elección
// con la fecha y no deja apagar los mensajes esenciales (D-COM-02). La app no envía mensajes.

type PreferenciaApi = { tipoId: number; tipo: string; descripcion: string; esencial: boolean; canal: string };

export type TipoConCanal = TipoComunicacion & { id: number; canal: Canal };

let tipos: TipoConCanal[] = [];

const comoCanal = (c: string): Canal => (c === 'Solo en la app' || c === 'No recibir' ? c : 'Correo');

export async function cargarPreferencias(): Promise<string | null> {
  const r = await api.get<PreferenciaApi[]>('api/v1/comunicaciones/preferencias');
  if (!r.exito || !r.valor) return r.mensaje;
  tipos = r.valor.map((p) => ({ id: p.tipoId, nombre: p.tipo, descripcion: p.descripcion, esencial: p.esencial, canalPorDefecto: comoCanal(p.canal), canal: comoCanal(p.canal) }));
  return null;
}

export const tiposLeidos = () => tipos;

export const canalesDe = (tipo: TipoComunicacion): Canal[] => (tipo.esencial ? ['Correo', 'Solo en la app'] : ['Correo', 'Solo en la app', 'No recibir']);

export async function cambiarPreferencia(tipo: TipoConCanal, canal: Canal): Promise<Resultado> {
  const r = await api.put<PreferenciaApi>(`api/v1/comunicaciones/preferencias/${tipo.id}`, { canal });
  if (!r.exito) return { exito: false, mensaje: r.mensaje };
  tipo.canal = r.valor ? comoCanal(r.valor.canal) : canal;
  return { exito: true, mensaje: `Listo: «${tipo.nombre}» → ${tipo.canal}. Vale para los próximos mensajes.` };
}
