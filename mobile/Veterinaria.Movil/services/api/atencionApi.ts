import type { Adjunto, Consulta, ConsultaFormulario } from '../../types/Consulta';
import { desdeApi, diaApi } from '../../utils/fechasApi';
import type { TurnoApi } from '../agendaService';
import { api, url, type RespuestaApi } from './apiCliente';

// Atención clínica con la API (C-033, tramo 6), como AtencionApiService de Blazor: agenda del veterinario,
// consulta (guardar, firmar, cancelar sin atención, vacunas y enmiendas), historia del veterinario y del cliente,
// adjuntos con enlace temporal y consentimiento informado. La API decide todo (RN-10, RN-12 a RN-17, RN-20, RN-40).
// Los adjuntos se suben desde el escritorio (VET-03, decisión de Diego): el móvil solo los muestra.

export type AplicacionApi = {
  id: number;
  producto: string;
  tipo: string;
  laboratorio: string;
  lote: string;
  fechaAplicacion: string;
  fechaRefuerzo: string;
  adelantada: boolean;
};

export type ConsultaApi = {
  id: number;
  turnoId: number | null;
  animalId: number;
  animal: string;
  especie: string;
  prestacion: string;
  profesional: string;
  estado: string; // «Borrador» o «Firmada»
  version: number;
  fechaInicio: string;
  fechaFirma: string | null;
  motivo: string;
  anamnesis: string;
  examenFisico: string;
  temperaturaC: number | null;
  frecuenciaCardiaca: number | null;
  frecuenciaRespiratoria: number | null;
  pesoKg: number | null;
  alergias: string;
  diagnostico: string;
  tipoDiagnostico: string;
  tratamiento: string;
  indicaciones: string;
  alergiaConfirmada: string;
  alergiasRegistradas: string[];
  vacunas: AplicacionApi[];
  enmiendas: { id: number; fecha: string; autor: string; motivo: string; texto: string }[];
};

export type HistoriaApi = {
  animalId: number;
  animal: string;
  especie: string;
  alergias: string[];
  consultas: ConsultaApi[];
  vacunas: AplicacionApi[];
};

export type AdjuntoApi = { id: number; consultaId: number; nombreArchivo: string; tipoContenido: string; tamano: number; fechaSubida: string };

export type ProductoApi = {
  id: number;
  nombre: string;
  tipo: string;
  laboratorio: string;
  intervaloRefuerzoDias: number;
  disponible: number;
  loteQueSeUsara: string;
};

export type ConsentimientoApi = {
  turnoId: number;
  animal: string;
  prestacion: string;
  inicio: string;
  estado: string; // «No requiere», «Pendiente», «Firmado», «Rechazado» o «Versión nueva»
  documentoId: number | null;
  version: string;
  titulo: string;
  texto: string;
  mensaje: string;
};

// ---------- Conversión ----------

const fechaCorta = (iso: string) => desdeApi(iso) ?? 0;

export function describirVacuna(a: AplicacionApi): string {
  const refuerzo = new Date(fechaCorta(a.fechaRefuerzo));
  return `${a.producto} · ${a.laboratorio} · lote ${a.lote} · refuerzo ${refuerzo.getDate()}/${String(refuerzo.getMonth() + 1).padStart(2, '0')}/${refuerzo.getFullYear()}`;
}

export function aAdjunto(a: AdjuntoApi): Adjunto {
  return {
    id: a.id,
    nombre: a.nombreArchivo,
    tipo: a.tipoContenido === 'application/pdf' ? 'pdf' : 'imagen',
    tamanoKb: Math.max(1, Math.round(a.tamano / 1024)),
    retirado: false,
  };
}

export function aConsulta(c: ConsultaApi, adjuntos: AdjuntoApi[] = []): Consulta {
  return {
    id: c.id,
    animalId: c.animalId,
    autorNombre: c.profesional,
    fechaFirma: desdeApi(c.fechaFirma) ?? desdeApi(c.fechaInicio) ?? 0,
    motivo: c.motivo,
    anamnesis: c.anamnesis,
    examenFisico: c.examenFisico,
    temperaturaC: c.temperaturaC,
    frecuenciaCardiaca: c.frecuenciaCardiaca,
    frecuenciaRespiratoria: c.frecuenciaRespiratoria,
    pesoKg: c.pesoKg,
    alergias: c.alergias,
    diagnostico: c.diagnostico,
    tipoDiagnostico: c.tipoDiagnostico === 'Definitivo' ? 'Definitivo' : 'Presuntivo',
    tratamiento: c.tratamiento,
    indicaciones: c.indicaciones,
    enmiendas: (c.enmiendas ?? []).map((e) => ({ id: e.id, motivo: e.motivo, texto: e.texto, autorNombre: e.autor, fecha: desdeApi(e.fecha) ?? 0 })),
    adjuntos: adjuntos.filter((a) => a.consultaId === c.id).map(aAdjunto),
    vacunas: (c.vacunas ?? []).map(describirVacuna),
  };
}

const texto = (n: number | null) => (n === null || n === undefined ? '' : String(n).replace('.', ','));

export function aFormulario(c: ConsultaApi): ConsultaFormulario {
  return {
    motivo: c.motivo,
    anamnesis: c.anamnesis,
    examenFisico: c.examenFisico,
    temperaturaC: texto(c.temperaturaC),
    frecuenciaCardiaca: texto(c.frecuenciaCardiaca),
    frecuenciaRespiratoria: texto(c.frecuenciaRespiratoria),
    pesoKg: texto(c.pesoKg),
    alergias: c.alergias,
    diagnostico: c.diagnostico,
    tipoDiagnostico: c.tipoDiagnostico === 'Definitivo' ? 'Definitivo' : 'Presuntivo',
    tratamiento: c.tratamiento,
    indicaciones: c.indicaciones,
    confirmaAlergia: false,
  };
}

// «38,5» → 38.5; vacío → null (los rangos los valida la API).
const numero = (t: string) => {
  const v = t.trim().replace(',', '.');
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

function cuerpo(version: number, f: ConsultaFormulario) {
  return {
    version,
    motivo: f.motivo.trim(),
    anamnesis: f.anamnesis.trim(),
    examenFisico: f.examenFisico.trim(),
    temperaturaC: numero(f.temperaturaC),
    frecuenciaCardiaca: numero(f.frecuenciaCardiaca),
    frecuenciaRespiratoria: numero(f.frecuenciaRespiratoria),
    pesoKg: numero(f.pesoKg),
    alergias: f.alergias.trim(),
    diagnostico: f.diagnostico.trim(),
    tipoDiagnostico: f.tipoDiagnostico,
    tratamiento: f.tratamiento.trim(),
    indicaciones: f.indicaciones.trim(),
  };
}

// ---------- Veterinario ----------

export const agendaDelDia = (dia: Date) => api.get<TurnoApi[]>(`api/v1/veterinario/agenda?fecha=${diaApi(dia.getTime())}`);

export const consultasAbiertas = () => api.get<ConsultaApi[]>('api/v1/veterinario/consultas/abiertas');

// Inicia la atención (En espera → En curso) o devuelve la consulta que el turno ya tiene (también firmada).
export const iniciarORetomar = (turnoId: number) => api.post<ConsultaApi>(`api/v1/veterinario/turnos/${turnoId}/consulta`);

export const guardar = (consultaId: number, version: number, f: ConsultaFormulario) =>
  api.put<ConsultaApi>(`api/v1/veterinario/consultas/${consultaId}`, cuerpo(version, f));

export const firmar = (consultaId: number, version: number, f: ConsultaFormulario, contrasena: string) =>
  api.post<{ consulta: ConsultaApi; mensaje: string }>(`api/v1/veterinario/consultas/${consultaId}/firma`, {
    ...cuerpo(version, f),
    contrasena,
    confirmaAlergia: f.confirmaAlergia,
  });

export const cancelarSinAtencion = (consultaId: number, motivo: string) =>
  api.post<ConsultaApi>(`api/v1/veterinario/consultas/${consultaId}/cancelacion`, { motivo: motivo.trim() });

export const enmendar = (consultaId: number, motivo: string, textoEnmienda: string, contrasena: string) =>
  api.post<ConsultaApi>(`api/v1/veterinario/consultas/${consultaId}/enmiendas`, { motivo: motivo.trim(), texto: textoEnmienda.trim(), contrasena });

export const productosPara = (animalId: number) => api.get<ProductoApi[]>(`api/v1/veterinario/productos-sanitarios?animalId=${animalId}`);

export const registrarVacuna = (consultaId: number, productoId: number, justificacion: string) =>
  api.post<ConsultaApi>(`api/v1/veterinario/consultas/${consultaId}/vacunas`, { productoSanitarioId: productoId, justificacion: justificacion.trim() });

export const quitarVacuna = (consultaId: number, aplicacionId: number) =>
  api.delete<ConsultaApi>(`api/v1/veterinario/consultas/${consultaId}/vacunas/${aplicacionId}`);

export const adjuntosDeConsulta = (consultaId: number) => api.get<AdjuntoApi[]>(`api/v1/veterinario/consultas/${consultaId}/adjuntos`);

// Sin turno ni internación activos la API pide un motivo (P-RC-05); la lectura queda registrada (RN-40).
export const historiaVeterinario = (animalId: number, motivo: string) =>
  api.get<HistoriaApi>(`api/v1/veterinario/animales/${animalId}/historia?motivo=${encodeURIComponent(motivo.trim())}`);

export type ServicioAnterior = { turnoId: number; fecha: number; prestacionId: number; prestacion: string; profesional: string };

export async function serviciosAnteriores(animalId: number, prestacionId = 0): Promise<RespuestaApi<{ servicios: ServicioAnterior[]; ultimo: ServicioAnterior | null }>> {
  type S = { turnoId: number; fecha: string; prestacionId: number; prestacion: string; profesional: string };
  const r = await api.get<{ servicios: S[]; ultimoDelMismoServicio: S | null }>(
    `api/v1/veterinario/animales/${animalId}/servicios-anteriores${prestacionId ? `?prestacionId=${prestacionId}` : ''}`,
  );
  const a = (s: S): ServicioAnterior => ({ ...s, fecha: desdeApi(s.fecha) ?? 0 });
  return {
    ...r,
    valor: r.valor ? { servicios: r.valor.servicios.map(a), ultimo: r.valor.ultimoDelMismoServicio ? a(r.valor.ultimoDelMismoServicio) : null } : undefined,
  };
}

// ---------- Cliente ----------

// Solo consultas firmadas de sus animales (RN-12, RN-18).
export const historiaCliente = (animalId: number) => api.get<HistoriaApi>(`api/v1/animales/${animalId}/historia`);

export const adjuntosCliente = (animalId: number) => api.get<AdjuntoApi[]>(`api/v1/animales/${animalId}/adjuntos`);

// Enlace firmado de 5 minutos (RNF-SEG-07). Devuelve la dirección completa, que se abre sin token.
export async function enlaceAdjunto(animalId: number, adjuntoId: number): Promise<RespuestaApi<{ url: string; vence: number }>> {
  const r = await api.post<{ url: string; vence: string }>(`api/v1/animales/${animalId}/adjuntos/${adjuntoId}/enlace`);
  return { ...r, valor: r.valor ? { url: url(r.valor.url), vence: desdeApi(r.valor.vence) ?? Date.now() } : undefined };
}

// Consentimiento informado (A-025, RF-CLI-11, RN-10).
export const consentimientosPendientes = () => api.get<ConsentimientoApi[]>('api/v1/turnos/consentimientos-pendientes');
export const consentimiento = (turnoId: number) => api.get<ConsentimientoApi>(`api/v1/turnos/${turnoId}/consentimiento`);
export const responderConsentimiento = (turnoId: number, acepta: boolean, nombreCompleto: string) =>
  api.post<ConsentimientoApi>(`api/v1/turnos/${turnoId}/consentimiento`, { acepta, nombreCompleto: nombreCompleto.trim() });
