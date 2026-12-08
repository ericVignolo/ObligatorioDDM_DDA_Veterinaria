import type { Animal } from '../types/Animal';
import type { Resultado } from '../types/Cuenta';
import type { Profesional } from '../types/Profesional';
import type { EstadoTurno, Turno } from '../types/Turno';
import { inicioDelDia, mismoDia, sumarDias } from '../utils/fechas';
import { desdeApi, diaApi, haciaApi } from '../utils/fechasApi';
import { api } from './api/apiCliente';
import { obtenerPorId as obtenerPrestacion, obtenerPublicas } from './prestacionService';
import { obtenerPublicos } from './profesionalService';

// Turnos con la API (C-033, tramo 5): GET /api/v1/turnos/disponibilidad, POST /turnos, PUT /turnos/{id}/horario,
// POST /turnos/{id}/cancelacion y GET /turnos?vista=. La API calcula la disponibilidad y revalida al confirmar
// (RN-01, RN-02, RN-07, RN-06, RN-08). Lo leído queda guardado acá y las pantallas lo consultan como antes.

// Reglas de P-RC-02 (parámetros por defecto, RF-ADM-10).
export const MINUTOS_ENTRE_HORARIOS = 15;
export const HORAS_DE_ANTICIPACION = 2;
export const DIAS_HACIA_ADELANTE = 60;
export const HORAS_PARA_CANCELAR = 24;
// RN-08: desde 2 ausencias sin aviso en 12 meses se advierte; desde 3 se reserva por Recepción.
export const AVISO_AUSENCIAS = 2;
export const LIMITE_AUSENCIAS = 3;
// RN-35: las cirugías esperan la seña (el porcentaje es el de CobroService de Blazor).
export const PORCENTAJE_SENA = 30;

const UNA_HORA = 60 * 60 * 1000;
const UN_MINUTO = 60 * 1000;

// Estados que ocupan la agenda (FLUJO_RESERVA_CONSULTA §4.1).
const ESTADOS_QUE_OCUPAN: EstadoTurno[] = ['Pendiente de seña', 'Confirmado', 'En espera', 'En curso'];
export const ocupa = (t: Turno) => ESTADOS_QUE_OCUPAN.includes(t.estado);

// Días no laborables de la clínica (los mismos que Blazor).
const feriados = ['2026-12-25', '2027-01-01', '2027-01-06'];
const clave = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const esFeriado = (dia: Date) => feriados.includes(clave(dia));

const turnos: Turno[] = [];

const minutos = (texto: string) => {
  const [h, m] = texto.split(':').map(Number);
  return h * 60 + m;
};
const enDia = (dia: Date, hhmm: string) => new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), 0, minutos(hhmm)).getTime();

function profesionalPorId(id: number): Profesional | undefined {
  return obtenerPublicos().find((p) => p.id === id);
}

export type TurnoApi = {
  id: number;
  estado: EstadoTurno;
  inicio: string;
  fin: string;
  inicioAnterior: string | null;
  clienteId: number;
  cliente: string;
  animalId: number;
  animal: string;
  especie: string;
  prestacionId: number;
  prestacion: string;
  profesionalId: number;
  profesional: string;
  esSobreturno: boolean;
  horaLlegada: string | null;
  motivoCancelacion: string;
  canceladoPor: string;
  puedeGestionar: boolean;
};

export function aTurno(t: TurnoApi): Turno {
  return {
    id: t.id,
    clienteId: t.clienteId,
    animalId: t.animalId,
    prestacionId: t.prestacionId,
    profesionalId: t.profesionalId,
    inicio: desdeApi(t.inicio) ?? 0,
    fin: desdeApi(t.fin) ?? 0,
    estado: t.estado,
    fechaCreacion: 0,
    motivoCancelacion: t.motivoCancelacion ?? '',
    fechaCancelacion: null,
    canceladoPor: t.canceladoPor ?? '',
    inicioAnterior: desdeApi(t.inicioAnterior),
    nombreCliente: t.cliente,
    nombreAnimal: t.animal,
    especie: t.especie,
    nombrePrestacion: t.prestacion,
    nombreProfesional: t.profesional,
    puedeGestionarApi: t.puedeGestionar,
    esSobreturno: t.esSobreturno,
    horaLlegada: desdeApi(t.horaLlegada),
  };
}

// Un turno ya leído de la API (por ejemplo, de la agenda del veterinario).
export const turnoGuardado = (turnoId: number) => turnos.find((t) => t.id === turnoId);

// Guarda (o reemplaza) turnos leídos de la API.
export function recordarTurnos(lista: Turno[]): void {
  for (const t of lista) {
    const i = turnos.findIndex((x) => x.id === t.id);
    if (i >= 0) turnos[i] = t;
    else turnos.push(t);
  }
}

// «Mis turnos» del Cliente: próximos e historial. null si salió bien; si no, el mensaje de la API.
export async function cargarMisTurnos(clienteId: number): Promise<string | null> {
  const [proximos, historial] = await Promise.all([
    api.get<{ items: TurnoApi[] }>('api/v1/turnos?vista=proximos&page=1&pageSize=50'),
    api.get<{ items: TurnoApi[] }>('api/v1/turnos?vista=historial&page=1&pageSize=50'),
  ]);
  if (!proximos.exito || !proximos.valor) return proximos.mensaje;
  if (!historial.exito || !historial.valor) return historial.mensaje;
  for (let i = turnos.length - 1; i >= 0; i--) if (turnos[i].clienteId === clienteId) turnos.splice(i, 1);
  recordarTurnos([...proximos.valor.items, ...historial.valor.items].map(aTurno));
  return null;
}

export async function cargarTurno(turnoId: number): Promise<string | null> {
  const r = await api.get<TurnoApi>(`api/v1/turnos/${turnoId}`);
  if (r.estado === 404) return null; // la pantalla dice que el turno no está disponible (RN-18)
  if (!r.exito || !r.valor) return r.mensaje;
  recordarTurnos([aTurno(r.valor)]);
  return null;
}

export type Disponibilidad = { horarios: number[]; proximo: Date | null; avisoAusencias: string; error: string | null };

// Horarios libres de un día según la API y, si no hay, el primer día con horarios (RF-CLI-04).
export async function disponibilidad(profesionalId: number, prestacionId: number, animalId: number, dia: Date): Promise<Disponibilidad> {
  const r = await api.get<{ horarios: string[]; proximoDiaConHorarios: string | null; avisoAusencias: string }>(
    `api/v1/turnos/disponibilidad?profesionalId=${profesionalId}&prestacionId=${prestacionId}&animalId=${animalId}&fecha=${diaApi(dia.getTime())}`,
  );
  if (!r.exito || !r.valor) return { horarios: [], proximo: null, avisoAusencias: '', error: r.mensaje };
  const proximo = desdeApi(r.valor.proximoDiaConHorarios);
  return {
    horarios: r.valor.horarios.map((h) => desdeApi(h) ?? 0).filter((h) => h > 0),
    proximo: proximo === null ? null : inicioDelDia(proximo),
    avisoAusencias: r.valor.avisoAusencias ?? '',
    error: null,
  };
}

export const primerDia = () => inicioDelDia(Date.now() + HORAS_DE_ANTICIPACION * UNA_HORA);
export const ultimoDia = () => sumarDias(inicioDelDia(new Date()), DIAS_HACIA_ADELANTE);

// Servicios que se reservan en línea (con duración).
export function reservables() {
  return obtenerPublicas().filter((p) => p.reservableEnLinea && (p.duracionMinutos ?? 0) > 0);
}

// Solo quienes hacen ese servicio y atienden esa especie (como ObtenerPara de Blazor).
export function profesionalesPara(prestacionId: number, especie: string): Profesional[] {
  return obtenerPublicos().filter((p) => p.prestacionIds.includes(prestacionId) && p.especies.includes(especie));
}

// Por qué un día no tiene horarios (mismos textos que Blazor).
export function motivoSinHorarios(profesionalId: number, dia: Date): string {
  const d = inicioDelDia(dia);
  const profesional = profesionalPorId(profesionalId);
  if (d < primerDia() || d > ultimoDia())
    return `Elegí un día entre hoy y los próximos ${DIAS_HACIA_ADELANTE} días, con al menos ${HORAS_DE_ANTICIPACION} horas de anticipación.`;
  if (esFeriado(d)) return 'Ese día la clínica no atiende. Elegí otro día.';
  if (profesional && !profesional.jornada.some((f) => f.dia === d.getDay())) return `${profesional.nombre} no atiende ese día de la semana. Elegí otro día.`;
  return 'No quedan horarios libres ese día. Probá con otro.';
}

// RN-08: ausencias sin aviso del cliente en los últimos 12 meses.
export function ausenciasRecientes(clienteId: number): number {
  const desde = new Date();
  desde.setMonth(desde.getMonth() - 12);
  return turnos.filter((t) => t.clienteId === clienteId && t.estado === 'Ausente' && t.inicio >= desde.getTime()).length;
}

export const bloqueadoPorAusencias = (clienteId: number) => ausenciasRecientes(clienteId) >= LIMITE_AUSENCIAS;

export function mensajeAusencias(clienteId: number): string {
  const n = ausenciasRecientes(clienteId);
  if (n >= LIMITE_AUSENCIAS) return `Tenés ${n} turnos sin asistir ni avisar en los últimos 12 meses: para reservar comunicate con Recepción.`;
  if (n >= AVISO_AUSENCIAS)
    return `Tenés ${n} turnos sin asistir ni avisar en los últimos 12 meses. Si llegás a ${LIMITE_AUSENCIAS}, vas a tener que reservar por Recepción. Si no podés venir, cancelá con anticipación.`;
  return '';
}

// La API revalida todo al confirmar: el horario pudo ocuparse mientras el cliente elegía (CU-CLI-02, paso 5).
export async function reservar(clienteId: number, animalId: number, prestacionId: number, profesionalId: number, inicio: number): Promise<Resultado & { turno?: Turno }> {
  const r = await api.post<TurnoApi>('api/v1/turnos', { animalId, prestacionId, profesionalId, inicio: haciaApi(inicio) });
  if (!r.exito || !r.valor) return { exito: false, mensaje: r.mensaje };
  const turno = aTurno(r.valor);
  recordarTurnos([turno]);
  return {
    exito: true,
    mensaje: turno.estado === 'Pendiente de seña' ? 'Horario reservado. La cirugía se confirma cuando pagues la seña en Recepción.' : 'Turno confirmado.',
    turno,
  };
}

// Próximos turnos del cliente (RF-CLI-04).
export function proximosDe(clienteId: number): Turno[] {
  return turnos.filter((t) => t.clienteId === clienteId && t.fin >= Date.now() && ocupa(t)).sort((a, b) => a.inicio - b.inicio);
}

// Cancelados o ya pasados (RF-CLI-04).
export function historialDe(clienteId: number): Turno[] {
  return turnos.filter((t) => t.clienteId === clienteId && (!ocupa(t) || t.fin < Date.now())).sort((a, b) => b.inicio - a.inicio);
}

// Solo turnos del propio cliente (RN-18).
export function obtenerDe(turnoId: number, clienteId: number): Turno | undefined {
  return turnos.find((t) => t.id === turnoId && t.clienteId === clienteId);
}

// RN-06: el cliente cancela o reprograma solo un turno Confirmado (o esperando seña) con más de 24 h. Lo decide la API.
export function puedeGestionar(t: Turno): boolean {
  if (t.puedeGestionarApi !== undefined) return t.puedeGestionarApi;
  return (t.estado === 'Confirmado' || t.estado === 'Pendiente de seña') && t.inicio - Date.now() > HORAS_PARA_CANCELAR * UNA_HORA;
}

export async function cancelar(turnoId: number, clienteId: number, motivo: string): Promise<Resultado> {
  const r = await api.post<TurnoApi>(`api/v1/turnos/${turnoId}/cancelacion`, { motivo: motivo.trim() });
  if (!r.exito) return { exito: false, mensaje: r.mensaje };
  if (r.valor) recordarTurnos([aTurno(r.valor)]);
  return { exito: true, mensaje: 'El turno quedó cancelado y el horario se liberó.' };
}

// Cambia el horario del mismo turno. Si el nuevo no está libre, la API lo deja como estaba.
export async function reprogramar(turnoId: number, clienteId: number, nuevoInicio: number): Promise<Resultado> {
  const r = await api.put<TurnoApi>(`api/v1/turnos/${turnoId}/horario`, { inicio: haciaApi(nuevoInicio) });
  if (!r.exito) return { exito: false, mensaje: r.mensaje };
  if (r.valor) recordarTurnos([aTurno(r.valor)]);
  return { exito: true, mensaje: 'Turno reprogramado.' };
}

// «Consulta clínica general para Toby con Dra. Lucía Ferreira»
export function resumen(t: Turno, animal: Animal | undefined): string {
  const servicio = t.nombrePrestacion || obtenerPrestacion(t.prestacionId)?.nombre || 'Servicio';
  const profesional = t.nombreProfesional || profesionalPorId(t.profesionalId)?.nombre || '';
  return `${servicio} para ${animal?.nombre ?? t.nombreAnimal ?? 'tu animal'} con ${profesional}`;
}

export { mismoDia };

// ---------------------------------------------------------------------------------------------------------------
// Veterinario (B-015, RF-VET-01), como AgendaVeterinario.razor y AgendaService de Blazor.
// En la sección C: GET /api/v1/agenda/mia?fecha=…; la API devuelve solo los turnos del profesional que ingresó.

// Todos los turnos del profesional ese día, por hora (también los cancelados y ausentes, como en Blazor).
export function turnosDelDia(dia: Date, profesionalId: number): Turno[] {
  return turnos.filter((t) => t.profesionalId === profesionalId && mismoDia(t.inicio, dia) && t.clienteId !== 0).sort((a, b) => a.inicio - b.inicio);
}

// Solo un turno del propio profesional; si es de otro, no se distingue de «no existe».
export function obtenerParaVeterinario(turnoId: number, profesionalId: number): Turno | undefined {
  return turnos.find((t) => t.id === turnoId && t.profesionalId === profesionalId);
}

// P-RC-05: un turno que ocupa la agenda habilita leer la historia sin motivo.
// Un Confirmado de un día anterior que nunca se cerró no cuenta.
export function tieneTurnoActivo(animalId: number): boolean {
  const hoy = inicioDelDia(new Date()).getTime();
  return turnos.some((t) => t.animalId === animalId && ocupa(t) && (t.estado !== 'Confirmado' || t.inicio >= hoy));
}

// SOLO DEMOSTRACIÓN: hace lo que en la versión final hace Recepción desde el escritorio (registrar la llegada),
// para ver el turno «En espera» en la agenda del veterinario.
export function simularLlegada(turnoId: number, profesionalId: number): Resultado {
  const turno = obtenerParaVeterinario(turnoId, profesionalId);
  if (!turno || turno.estado !== 'Confirmado') return { exito: false, mensaje: 'Solo llega un paciente con el turno Confirmado.' };
  if (!mismoDia(turno.inicio, new Date())) return { exito: false, mensaje: 'La llegada se registra el día del turno.' };
  turno.estado = 'En espera';
  return { exito: true, mensaje: 'Demostración: Recepción registró la llegada. El paciente está En espera.' };
}

// Servicios ya realizados de un animal (RF-VET-01 y RF-REC-01, precisión del 2026-12-03), como ServiciosAnteriores de
// AgendaService de Blazor: solo Finalizados, del más reciente al más antiguo. Datos de agenda, no clínicos (sin motivo, P-RC-05).
// En la sección C: GET /api/v1/veterinario/animales/{id}/servicios-anteriores?prestacionId=…
export function serviciosAnteriores(animalId: number): Turno[] {
  return turnos.filter((t) => t.animalId === animalId && t.estado === 'Finalizado').sort((a, b) => b.inicio - a.inicio);
}

// La última vez que se le hizo ese servicio, sin contar el turno que se está mirando.
export const ultimoDelMismoServicio = (animalId: number, prestacionId: number, excluirTurnoId = 0) =>
  serviciosAnteriores(animalId).find((t) => t.prestacionId === prestacionId && t.id !== excluirTurnoId);

// ---------------------------------------------------------------------------------------------------------------
// Cambios de estado de la consulta (B-016), como IniciarAtencion, Finalizar y CancelarSinAtencion de AgendaService de Blazor.
// Los llama solo consultaService, que valida antes quién atiende. En la sección C los hace la API en la misma transacción.

export function iniciarAtencion(turnoId: number): boolean {
  const turno = turnos.find((t) => t.id === turnoId);
  if (!turno || turno.estado !== 'En espera') return false;
  turno.estado = 'En curso';
  return true;
}

export function finalizarTurno(turnoId: number) {
  const turno = turnos.find((t) => t.id === turnoId);
  if (turno?.estado === 'En curso') turno.estado = 'Finalizado';
}

// P-RC-04: se cancela sin atención con motivo; queda como cancelado por el Veterinario.
export function cancelarSinAtencion(turnoId: number, motivo: string): boolean {
  const turno = turnos.find((t) => t.id === turnoId);
  if (!turno || turno.estado !== 'En curso') return false;
  turno.estado = 'Cancelado';
  turno.motivoCancelacion = motivo.trim();
  turno.fechaCancelacion = Date.now();
  turno.canceladoPor = 'Veterinario';
  return true;
}

// Turnos del profesional desde hoy que todavía ocupan la agenda (B-017: avisos de consentimiento firmado).
export function proximosDelProfesional(profesionalId: number): Turno[] {
  const hoy = inicioDelDia(new Date()).getTime();
  return turnos.filter((t) => t.profesionalId === profesionalId && t.clienteId !== 0 && t.inicio >= hoy && ocupa(t)).sort((a, b) => a.inicio - b.inicio);
}
