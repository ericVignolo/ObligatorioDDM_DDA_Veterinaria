import type { Errores, Resultado } from '../types/Cuenta';
import type {
  DatosEmpeoramiento,
  DatosSolicitud,
  EstadoAsistencia,
  EventoAsistencia,
  Modalidad,
  NivelUrgencia,
  SolicitudAsistencia,
} from '../types/Asistencia';
import { desdeApi } from '../utils/fechasApi';
import { normalizarTelefono } from '../utils/validacion';
import { api } from './api/apiCliente';
import { especies, idDeEspecie, obtenerPorId as obtenerAnimal } from './animalService';

// Asistencia a domicilio con la API (C-033, sesión 2026-12-12; ESPECIFICACION_ALERTAS_ASISTENCIA, RN-46 a RN-59).
// Cliente: GET y POST /api/v1/asistencias, GET /api/v1/asistencias/{id} y POST …/{id}/empeoramiento.
// Veterinario: GET /api/v1/veterinario/asistencias (ofrecidas a él y las que aceptó), GET …/{id} y
// POST …/{id}/aceptacion, /rechazo, /avance, /finalizacion y /nivel.
// La API decide todo: clasifica, ofrece, escala, calcula el costo, corre los plazos y genera el cargo.
// Como en los demás servicios, lo leído queda guardado y las pantallas lo leen con funciones sincrónicas.

export const NIVELES: { nombre: NivelUrgencia; simbolo: string; descripcion: string }[] = [
  { nombre: 'Rojo', simbolo: '‼', descripcion: 'Posible riesgo vital: guardia inmediata' },
  { nombre: 'Naranja', simbolo: '!', descripcion: 'Urgencia alta: en el horario de la clínica, primero' },
  { nombre: 'Amarillo', simbolo: '●', descripcion: 'Prioritaria: tolera una espera controlada' },
  { nombre: 'Verde', simbolo: '✓', descripcion: 'Estable o programable' },
];

export const MODALIDADES: { nombre: Modalidad; detalle: string }[] = [
  { nombre: 'Visita', detalle: 'Un veterinario va a tu casa o a tu campo' },
  { nombre: 'Orientación y traslado', detalle: 'Te orientan y coordinás llevarlo a la clínica' },
];

// Parámetros de asistencia: los edita el Administrador y se leen de la API con cargarParametros().
// Estos valores son solo el arranque, hasta la primera lectura (decisiones del 31/10).
export let COBERTURA_KM = 30;
export let MINUTOS_ESCALAR_ROJO = 10;
export const HORAS_REEVALUAR = 24;
export let TARIFA_BASE = 1500;
export let TARIFA_POR_KM = 40;
export let TARIFA_POR_ANIMAL_EXTRA = 300;
export const CANTIDAD_MAXIMA = 1000;
export const LARGOS = { sintomas: 1000, inicioSintomas: 100, pesoAproximado: 40, riesgos: 300, direccion: 200, referencias: 300, telefono: 30, motivo: 300 };

type EventoApi = { id: number; fecha: string; tipo: string; texto: string; autor: string; nivelAnterior: string; nivelNuevo: string };
type SolicitudApi = {
  id: number;
  clienteId: number;
  cliente: string;
  animalId: number | null;
  animal: string;
  especie: string;
  cantidad: number;
  sintomas: string;
  modalidad: string;
  direccion: string;
  referencias: string;
  ubicacionGps: boolean;
  latitud: number | null;
  longitud: number | null;
  distanciaKm: number;
  telefonoContacto: string;
  canal: string;
  nivelCliente: string;
  nivel: string;
  estado: string;
  fechaCreacion: string;
  veterinarioId: number | null;
  veterinario: string;
  fechaAceptacion: string | null;
  etaMinutos: number | null;
  costo: number;
  reevaluacionPedida: boolean;
  motivoCoordinacion: string;
  motivoCierre: string;
  resultado: string;
  paraProximoDia: boolean;
  compartiendoUbicacion: boolean;
  ofrecidaA: string[];
  eventos: EventoApi[];
  mensaje: string;
};
type ParametrosApi = { coberturaKm: number; minutosEscaladoRojo: number; tarifaBase: number; tarifaKm: number; tarifaAnimalExtra: number };

const porId = new Map<number, SolicitudAsistencia>();
const eventosPorSolicitud = new Map<number, EventoAsistencia[]>();
// Ids de la última lectura de cada lista, en el orden de la API.
let idsCliente: number[] = [];
let idsVeterinario: number[] = [];
// La reevaluación de 24 h respondida en esta sesión (la API registra la respuesta como un aviso del cliente).
const respondidas = new Set<number>();

const nivel = (texto: string): NivelUrgencia => (['Rojo', 'Naranja', 'Amarillo', 'Verde'].includes(texto) ? (texto as NivelUrgencia) : 'Verde');

function guardar(d: SolicitudApi): SolicitudAsistencia {
  const anterior = porId.get(d.id);
  const s: SolicitudAsistencia = {
    id: d.id,
    clienteId: d.clienteId,
    clienteNombre: d.cliente ?? '',
    animalId: d.animalId ?? 0,
    animalNombre: d.animal ?? '',
    especie: d.especie,
    cantidad: d.cantidad,
    sintomas: d.sintomas,
    inicioSintomas: '',
    pesoAproximado: '',
    riesgos: '',
    modalidad: d.modalidad as Modalidad,
    direccion: d.direccion ?? '',
    referencias: d.referencias ?? '',
    ubicacionGps: d.ubicacionGps,
    latitud: d.latitud ?? null,
    longitud: d.longitud ?? null,
    distanciaKm: d.distanciaKm,
    telefonoContacto: d.telefonoContacto,
    canal: d.canal === 'App' ? 'App' : 'Teléfono',
    claveIdempotencia: anterior?.claveIdempotencia ?? '',
    nivelCliente: nivel(d.nivelCliente),
    nivel: nivel(d.nivel),
    estado: d.estado as EstadoAsistencia,
    fechaCreacion: desdeApi(d.fechaCreacion) ?? 0,
    ofrecidaA: d.ofrecidaA ?? [],
    ofrecidaAMi: anterior?.ofrecidaAMi ?? false,
    veterinarioId: d.veterinarioId ?? 0,
    veterinarioNombre: d.veterinario ?? '',
    fechaAceptacion: desdeApi(d.fechaAceptacion),
    etaMinutos: d.etaMinutos ?? null,
    costo: d.costo,
    reevaluacionPedida: d.reevaluacionPedida,
    reevaluacionRespondida: respondidas.has(d.id),
    paraProximoDia: d.paraProximoDia,
    compartiendoUbicacion: d.compartiendoUbicacion,
    motivoCoordinacion: d.motivoCoordinacion ?? '',
    motivoCierre: d.motivoCierre ?? '',
    resultado: d.resultado ?? '',
  };
  porId.set(s.id, s);
  if (d.eventos && d.eventos.length > 0) {
    eventosPorSolicitud.set(
      s.id,
      d.eventos.map((e) => ({
        id: e.id,
        solicitudId: s.id,
        fecha: desdeApi(e.fecha) ?? 0,
        tipo: e.tipo,
        texto: e.texto ?? '',
        autor: e.autor ?? '',
        nivelAnterior: e.nivelAnterior ? nivel(e.nivelAnterior) : undefined,
        nivelNuevo: e.nivelNuevo ? nivel(e.nivelNuevo) : undefined,
      })),
    );
  }
  return s;
}

// Resultado de una operación: guarda la solicitud que devuelve la API y su mensaje.
function resultado(r: { exito: boolean; valor?: SolicitudApi; mensaje: string }, textoExito: string): Resultado {
  if (!r.exito || !r.valor) return { exito: false, mensaje: r.mensaje };
  guardar(r.valor);
  return { exito: true, mensaje: r.valor.mensaje || textoExito };
}

// ---------------------------------------------------------------------------------------------------------------
// Parámetros (RF-ADM-13): cobertura, escalado del rojo y tarifas vigentes.

export async function cargarParametros(rol: 'Cliente' | 'Veterinario'): Promise<string | null> {
  const ruta = rol === 'Cliente' ? 'api/v1/asistencias/parametros' : 'api/v1/veterinario/asistencias/parametros';
  const r = await api.get<ParametrosApi>(ruta);
  if (!r.exito || !r.valor) return r.mensaje;
  COBERTURA_KM = r.valor.coberturaKm;
  MINUTOS_ESCALAR_ROJO = r.valor.minutosEscaladoRojo;
  TARIFA_BASE = r.valor.tarifaBase;
  TARIFA_POR_KM = r.valor.tarifaKm;
  TARIFA_POR_ANIMAL_EXTRA = r.valor.tarifaAnimalExtra;
  return null;
}

// 0 = máxima prioridad.
export const prioridad = (n: NivelUrgencia) => NIVELES.findIndex((x) => x.nombre === n);

// RN-58: base + distancia + animales extra; la orientación no tiene costo. Es la estimación que se muestra antes
// de enviar: el costo que vale es el que calcula la API.
export const calcularCosto = (modalidad: Modalidad, distanciaKm: number, cantidad: number) =>
  modalidad === 'Visita' ? TARIFA_BASE + TARIFA_POR_KM * distanciaKm + TARIFA_POR_ANIMAL_EXTRA * Math.max(0, cantidad - 1) : 0;

// RF-CLI-25: hay que aceptar el costo antes de confirmar, salvo que no tenga costo o sea un rojo (no se demora la urgencia).
export const pideAceptarCosto = (modalidad: Modalidad | '', n: NivelUrgencia | '') => modalidad === 'Visita' && n !== 'Rojo';

// RN-48: lunes a viernes de 9 a 19 y sábados de 9 a 13. Solo para el aviso de la pantalla: la API decide.
export function enHorarioClinica(momento: number): boolean {
  const d = new Date(momento);
  const horas = d.getHours() + d.getMinutes() / 60;
  if (d.getDay() === 0) return false;
  return horas >= 9 && horas < (d.getDay() === 6 ? 13 : 19);
}

export const sinAceptar = (s: SolicitudAsistencia) =>
  s.estado === 'Pendiente de asignación' || s.estado === 'Ofrecida' || s.estado === 'Requiere coordinación de Recepción';

// RN-48: lo calcula la API.
export const paraProximoDia = (s: SolicitudAsistencia) => s.paraProximoDia;

export const estaActiva = (s: SolicitudAsistencia) => !['Finalizada', 'Cancelada por la clínica', 'No concretada'].includes(s.estado);

// RN-57: la ubicación del veterinario se comparte solo durante el traslado.
export const compartiendoUbicacion = (s: SolicitudAsistencia) => s.compartiendoUbicacion;

// RN-50: pasaron 24 horas sin aceptar y el cliente todavía no respondió la reevaluación.
export const pideReevaluacion = (s: SolicitudAsistencia) => estaActiva(s) && sinAceptar(s) && s.reevaluacionPedida && !s.reevaluacionRespondida;

// ---------------------------------------------------------------------------------------------------------------
// Cliente (B-013, B-014, RF-CLI-21 a RF-CLI-25).

export const nuevaClave = () => `app-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const datosVacios = (telefono: string): DatosSolicitud => ({
  modalidad: '', animalId: null, especie: '', cantidad: '1', sintomas: '', inicioSintomas: '', pesoAproximado: '', riesgos: '',
  nivel: '', direccion: '', referencias: '', latitud: null, longitud: null, telefonoContacto: telefono, aceptaCosto: false, claveIdempotencia: nuevaClave(),
});

const cantidadDe = (texto: string) => (/^\d+$/.test(texto.trim()) ? Number(texto.trim()) : 0);
const tieneGps = (d: Pick<DatosSolicitud, 'latitud' | 'longitud'>) => d.latitud !== null && d.longitud !== null;

export function validar(datos: DatosSolicitud, clienteId: number): Errores<DatosSolicitud> {
  const e: Errores<DatosSolicitud> = {};
  const animal = datos.animalId ? obtenerAnimal(datos.animalId, clienteId) : undefined;
  if (!datos.modalidad) e.modalidad = 'Elegí la modalidad.';
  if (datos.animalId === null || (datos.animalId !== 0 && !animal)) e.animalId = 'Elegí el animal o «Sin registrar o grupo».';
  if (datos.animalId === 0 && !especies.includes(datos.especie)) e.especie = 'Indicá la especie del animal o del grupo.';
  if (datos.animalId === 0 || animal?.esGrupo) {
    const n = cantidadDe(datos.cantidad);
    if (n < 1 || n > CANTIDAD_MAXIMA) e.cantidad = `La cantidad debe estar entre 1 y ${CANTIDAD_MAXIMA}.`;
    else if (animal?.cantidadGrupo && n > animal.cantidadGrupo) e.cantidad = `El grupo tiene ${animal.cantidadGrupo} animales.`;
  }
  (['sintomas', 'inicioSintomas', 'pesoAproximado', 'riesgos', 'direccion', 'referencias'] as const).forEach((campo) => {
    if (datos[campo].trim().length > LARGOS[campo]) e[campo] = `Puede tener hasta ${LARGOS[campo]} caracteres.`;
  });
  if (!datos.sintomas.trim()) e.sintomas = 'Describí los síntomas.';
  if (!datos.inicioSintomas.trim()) e.inicioSintomas = 'Contá desde cuándo pasa.';
  if (!datos.nivel) e.nivel = 'Elegí qué tan grave lo ves.';
  // RN-56: una visita necesita destino: la ubicación del celular o la dirección escrita.
  if (datos.modalidad === 'Visita' && !datos.direccion.trim() && !tieneGps(datos)) {
    e.direccion = 'Una visita necesita tu ubicación o la dirección. Sin ninguna podés pedir orientación y traslado.';
  }
  if (!normalizarTelefono(datos.telefonoContacto)) e.telefonoContacto = 'Escribí un teléfono de contacto válido.';
  if (pideAceptarCosto(datos.modalidad, datos.nivel) && !datos.aceptaCosto) e.aceptaCosto = 'Para confirmar la visita aceptá el criterio de costo.';
  // Síntomas, inicio, peso y riesgos viajan juntos en el campo de síntomas de la API (hasta 1000 caracteres).
  if (!e.sintomas && textoSintomas(datos).length > LARGOS.sintomas) e.sintomas = `Entre síntomas, inicio, peso y riesgos puede haber hasta ${LARGOS.sintomas} caracteres.`;
  return e;
}

function textoSintomas(d: DatosSolicitud) {
  return [
    d.sintomas.trim(),
    d.inicioSintomas.trim() ? `Desde: ${d.inicioSintomas.trim()}.` : '',
    d.pesoAproximado.trim() ? `Peso o tamaño: ${d.pesoAproximado.trim()}.` : '',
    d.riesgos.trim() ? `Riesgos: ${d.riesgos.trim()}.` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

// Ubicación aproximada de la clínica (Nueva Palmira) para estimar la distancia de una visita con GPS.
// Es en línea recta: la API la usa para la cobertura y el costo, y Recepción la puede corregir al coordinar.
const CLINICA = { latitud: -33.8733, longitud: -58.4117 };

export function distanciaEstimadaKm(latitud: number, longitud: number): number {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(latitud - CLINICA.latitud);
  const dLon = rad(longitud - CLINICA.longitud);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(CLINICA.latitud)) * Math.cos(rad(latitud)) * Math.sin(dLon / 2) ** 2;
  return Math.min(500, Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))));
}

// CU-CLI-19, pasos 7 a 10. La clave evita duplicarla si se envía dos veces (RNF-CON-10).
export async function crear(datos: DatosSolicitud, clienteId: number): Promise<Resultado & { id?: number }> {
  if (Object.keys(validar(datos, clienteId)).length > 0 || !datos.modalidad || !datos.nivel) return { exito: false, mensaje: 'Revisá los datos marcados.' };
  const animal = datos.animalId ? obtenerAnimal(datos.animalId, clienteId) : undefined;
  const visita = datos.modalidad === 'Visita';
  const gps = visita && tieneGps(datos);
  const especieId = animal ? undefined : idDeEspecie(datos.especie);
  if (!animal && !especieId) return { exito: false, mensaje: 'Elegí la especie de la lista.' };
  const r = await api.post<SolicitudApi>('api/v1/asistencias', {
    animalId: animal?.id ?? null,
    especieId: especieId ?? null,
    cantidad: animal && !animal.esGrupo ? 1 : cantidadDe(datos.cantidad),
    sintomas: textoSintomas(datos),
    nivel: datos.nivel,
    modalidad: datos.modalidad,
    direccion: visita ? datos.direccion.trim() : '',
    referencias: visita ? datos.referencias.trim() : '',
    distanciaKm: gps ? distanciaEstimadaKm(datos.latitud as number, datos.longitud as number) : 0,
    telefonoContacto: normalizarTelefono(datos.telefonoContacto) ?? datos.telefonoContacto.trim(),
    claveIdempotencia: datos.claveIdempotencia,
    // RNF-LEG-09: la ubicación solo para una visita y con el consentimiento de esta solicitud.
    ubicacionGps: gps,
    latitud: gps ? Number((datos.latitud as number).toFixed(5)) : null,
    longitud: gps ? Number((datos.longitud as number).toFixed(5)) : null,
  });
  if (!r.exito || !r.valor) return { exito: false, mensaje: r.mensaje };
  const s = guardar(r.valor);
  s.claveIdempotencia = datos.claveIdempotencia;
  return { exito: true, mensaje: `Solicitud n.º ${s.id} enviada.`, id: s.id };
}

// Las solicitudes del cliente (RN-18: la API devuelve solo las suyas).
export async function cargarMias(): Promise<string | null> {
  const r = await api.get<SolicitudApi[]>('api/v1/asistencias');
  if (!r.exito || !r.valor) return r.mensaje;
  idsCliente = r.valor.map((d) => guardar(d).id);
  return null;
}

export async function cargarMia(id: number): Promise<string | null> {
  const r = await api.get<SolicitudApi>(`api/v1/asistencias/${id}`);
  if (!r.exito || !r.valor) return r.mensaje;
  guardar(r.valor);
  if (!idsCliente.includes(id)) idsCliente = [id, ...idsCliente];
  return null;
}

// Las activas primero y de la más reciente a la más antigua.
export function deCliente(clienteId: number) {
  return idsCliente
    .map((id) => porId.get(id))
    .filter((s): s is SolicitudAsistencia => !!s && s.clienteId === clienteId)
    .sort((a, b) => Number(estaActiva(b)) - Number(estaActiva(a)) || b.fechaCreacion - a.fechaCreacion);
}

export function obtenerDe(id: number, clienteId: number) {
  const s = porId.get(id);
  return s && s.clienteId === clienteId ? s : undefined;
}

export const reevaluacionesPendientes = (clienteId: number) => deCliente(clienteId).filter(pideReevaluacion);

// Lo que el cliente ve del historial: la API ya quita a quién se ofreció y los rechazos.
export function historialDe(id: number, clienteId: number) {
  if (!obtenerDe(id, clienteId)) return [];
  return (eventosPorSolicitud.get(id) ?? [])
    .map((e) => ({
      id: e.id,
      fecha: e.fecha,
      tipo: e.tipo,
      texto: e.nivelNuevo && e.nivelAnterior ? `De ${e.nivelAnterior} a ${e.nivelNuevo}. ${e.texto}`.trim() : e.texto,
    }))
    .sort((a, b) => b.fecha - a.fecha || b.id - a.id);
}

export const empeoramientoVacio = (): DatosEmpeoramiento => ({ nivel: '', motivo: '', claveIdempotencia: nuevaClave() });

export function validarEmpeoramiento(d: DatosEmpeoramiento): Errores<DatosEmpeoramiento> {
  const e: Errores<DatosEmpeoramiento> = {};
  if (!d.nivel) e.nivel = 'Elegí qué tan grave lo ves ahora.';
  if (!d.motivo.trim()) e.motivo = 'Contá qué cambió.';
  else if (d.motivo.trim().length > LARGOS.motivo) e.motivo = `Puede tener hasta ${LARGOS.motivo} caracteres.`;
  return e;
}

// RN-51: el evento queda siempre y el nivel nuevo es el mayor entre el actual y el informado; solo un veterinario
// lo baja (RN-52). Lo decide la API.
export async function informarEmpeoramiento(id: number, _clienteId: number, datos: DatosEmpeoramiento): Promise<Resultado> {
  if (Object.keys(validarEmpeoramiento(datos)).length > 0 || !datos.nivel) return { exito: false, mensaje: 'Elegí el nivel y contá qué cambió.' };
  const r = await api.post<SolicitudApi>(`api/v1/asistencias/${id}/empeoramiento`, { nivel: datos.nivel, motivo: datos.motivo.trim() });
  if (r.exito) respondidas.add(id);
  return resultado(r, 'Empeoramiento registrado.');
}

// Sección 11: el cliente responde que el estado se mantuvo. Se registra como un aviso con el mismo nivel.
export async function responderSeMantiene(id: number, clienteId: number): Promise<Resultado> {
  const s = obtenerDe(id, clienteId);
  if (!s || !pideReevaluacion(s)) return { exito: false, mensaje: 'Esta solicitud no tiene una reevaluación pendiente.' };
  const r = await api.post<SolicitudApi>(`api/v1/asistencias/${id}/empeoramiento`, {
    nivel: s.nivel,
    motivo: 'Respuesta a la reevaluación de 24 horas: el estado se mantuvo igual.',
  });
  if (!r.exito) return { exito: false, mensaje: r.mensaje };
  respondidas.add(id);
  resultado(r, '');
  return { exito: true, mensaje: 'Gracias. La solicitud sigue con el mismo nivel.' };
}

// Qué significa cada estado para el cliente: nunca se promete profesional ni horario antes de aceptar (RN-53).
export function explicacionEstado(s: SolicitudAsistencia): string {
  switch (s.estado) {
    case 'Pendiente de asignación':
      return paraProximoDia(s)
        ? 'La clínica está cerrada: queda pendiente para el próximo día de atención.'
        : 'Recepción la va a revisar y ofrecer a un veterinario. Todavía no hay un profesional asignado.';
    case 'Ofrecida':
      return 'Se ofreció a un veterinario y estamos esperando que acepte. Todavía no está confirmada.';
    case 'Requiere coordinación de Recepción':
      return 'Recepción tiene que contactarte para coordinar. La visita no está confirmada.';
    case 'Aceptada':
      return s.modalidad === 'Visita' ? `${s.veterinarioNombre} aceptó y se está preparando para salir.` : `${s.veterinarioNombre} aceptó y te va a contactar.`;
    case 'En camino':
      return `${s.veterinarioNombre} está en camino. Mientras dure el traslado podés ver su ubicación.`;
    case 'En el lugar':
      return `${s.veterinarioNombre} llegó.`;
    case 'En atención':
      return `${s.veterinarioNombre} está atendiendo.`;
    case 'Finalizada':
      return s.modalidad === 'Visita' ? 'La asistencia terminó. El cargo queda pendiente en Recepción.' : 'La orientación terminó.';
    default:
      return s.motivoCierre || 'La solicitud se cerró sin atención. Consultá con Recepción.';
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Veterinario (B-015, RF-VET-16 y RF-VET-17), como Asistencias.razor y AsistenciaDetalle.razor de Blazor.
// La API comprueba el rol, que siga ofrecida a quien acepta y que solo quien aceptó la avance o finalice.

export const LARGO_RECHAZO = 200;
export const LARGO_RESULTADO = 1000;

// Las ofrecidas a mí y las que acepté, por prioridad (rojo → verde) y antigüedad.
export async function cargarDeVeterinario(): Promise<string | null> {
  const r = await api.get<SolicitudApi[]>('api/v1/veterinario/asistencias');
  if (!r.exito || !r.valor) return r.mensaje;
  idsVeterinario = r.valor.map((d) => {
    const s = guardar(d);
    // La API solo lista como «Ofrecida» las que están ofrecidas a quien pregunta.
    s.ofrecidaAMi = s.estado === 'Ofrecida';
    return s.id;
  });
  return null;
}

export async function cargarParaVeterinario(id: number): Promise<string | null> {
  const [lista, r] = await Promise.all([cargarDeVeterinario(), api.get<SolicitudApi>(`api/v1/veterinario/asistencias/${id}`)]);
  if (!r.exito || !r.valor) return r.mensaje ?? lista;
  const s = guardar(r.valor);
  s.ofrecidaAMi = s.estado === 'Ofrecida' && idsVeterinario.includes(id);
  return null;
}

export const deVeterinario = (_personalId?: number) =>
  idsVeterinario.map((id) => porId.get(id)).filter((s): s is SolicitudAsistencia => !!s && estaActiva(s));

export const obtenerParaPersonal = (id: number) => porId.get(id);

// Historial completo para el personal, del más reciente al más antiguo (incluye ofertas y rechazos).
export const eventosDe = (id: number) => [...(eventosPorSolicitud.get(id) ?? [])].sort((a, b) => b.fecha - a.fecha || b.id - a.id);

// P-RC-05: una asistencia activa del animal también habilita leer su historia sin motivo (lo valida la API).
export const tieneAsistenciaActiva = (animalId: number) => animalId !== 0 && [...porId.values()].some((s) => s.animalId === animalId && estaActiva(s));

// RF-VET-17: estados del traslado. La orientación no tiene traslado.
export function siguienteEstado(s: SolicitudAsistencia): EstadoAsistencia | null {
  if (s.estado === 'Aceptada') return s.modalidad === 'Visita' ? 'En camino' : 'En atención';
  if (s.estado === 'En camino') return 'En el lugar';
  if (s.estado === 'En el lugar') return 'En atención';
  return null;
}

const enviarVet = async (id: number, accion: string, cuerpo: unknown, textoExito: string) => {
  const r = await api.post<SolicitudApi>(`api/v1/veterinario/asistencias/${id}/${accion}`, cuerpo);
  const res = resultado(r, textoExito);
  const s = porId.get(id);
  if (res.exito && s) s.ofrecidaAMi = s.estado === 'Ofrecida' && accion !== 'rechazo';
  return res;
};

export const aceptar = (id: number) => enviarVet(id, 'aceptacion', undefined, 'Aceptaste la asistencia.');

export function rechazar(id: number, motivo: string): Promise<Resultado> {
  if (!motivo.trim() || motivo.trim().length > LARGO_RECHAZO) return Promise.resolve({ exito: false, mensaje: `Escribí el motivo del rechazo (hasta ${LARGO_RECHAZO} caracteres).` });
  return enviarVet(id, 'rechazo', { motivo: motivo.trim() }, 'Rechazo registrado.');
}

export const avanzar = (id: number) => enviarVet(id, 'avance', undefined, 'Estado actualizado.');

// Termina la asistencia y la API genera el cargo en Recepción (RN-58).
export function finalizar(id: number, texto: string): Promise<Resultado> {
  if (!texto.trim() || texto.trim().length > LARGO_RESULTADO) return Promise.resolve({ exito: false, mensaje: `Escribí el resultado de la atención (hasta ${LARGO_RESULTADO} caracteres).` });
  return enviarVet(id, 'finalizacion', { resultado: texto.trim() }, 'Asistencia finalizada.');
}

// RN-52: un veterinario confirma o cambia el nivel con motivo; puede bajarlo.
export function cambiarNivel(id: number, n: NivelUrgencia | '', motivo: string): Promise<Resultado> {
  if (!n || !motivo.trim() || motivo.trim().length > LARGOS.motivo) return Promise.resolve({ exito: false, mensaje: 'Elegí el nivel y escribí el motivo.' });
  return enviarVet(id, 'nivel', { nivel: n, motivo: motivo.trim() }, 'Nivel actualizado.');
}
