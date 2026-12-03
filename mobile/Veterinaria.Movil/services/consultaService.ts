import { consultasDemo } from '../data/consultasDemo';
import type { Consulta, ConsultaEnCurso, ConsultaFormulario } from '../types/Consulta';
import type { Resultado } from '../types/Cuenta';
import type { Usuario } from '../types/Usuario';
import type { AplicacionSanitaria } from '../types/Vacuna';
import { diaCorto } from '../utils/fechas';
import { cancelarSinAtencion as cancelarTurno, finalizarTurno, iniciarAtencion, obtenerParaVeterinario } from './agendaService';
import { obtenerParaPersonal as obtenerAnimal } from './animalService';
import { estadoDe as estadoConsentimiento, requiere } from './consentimientoService';
import { validarCredenciales } from './cuentaService';
import { matriculaVigente } from './profesionalService';
import { agregarAplicacion, aplica, deConsulta, dosisAdelantada, productos, quitarAplicacion } from './vacunaService';

// Consulta del Veterinario en la app (B-016, CU-VET-01, RF-VET-02 a RF-VET-05), con las mismas reglas que
// ConsultaService y VacunaService de Blazor: iniciar, borrador, firma con contraseña, cancelación sin atención,
// vacunas y enmiendas. En la sección C cada operación es un endpoint de la API, que valida todo de nuevo.

export const LARGOS = {
  motivo: 200,
  anamnesis: 2000,
  examenFisico: 2000,
  alergias: 500,
  diagnostico: 1000,
  tratamiento: 2000,
  indicaciones: 2000,
  motivoCancelacion: 200,
  motivoEnmienda: 200,
  textoEnmienda: 2000,
  justificacion: 300,
} as const;

// RN-16: largo mínimo de la justificación de una dosis adelantada.
export const MINIMO_JUSTIFICACION = 10;

const consultas: ConsultaEnCurso[] = [];
// Los números siguen a los de la historia de demostración, para que la consulta firmada conserve su número.
let ultimoId = Math.max(0, ...consultasDemo.map((c) => c.id)) + 100;
let ultimaEnmiendaId = Math.max(0, ...consultasDemo.flatMap((c) => c.enmiendas.map((e) => e.id)));

const esVeterinario = (u: Usuario | null): u is Usuario & { profesionalId: number } => u?.rol === 'Veterinario' && u.profesionalId !== undefined;

export const obtenerPorTurno = (turnoId: number) => consultas.find((c) => c.turnoId === turnoId);

// Solo el autor edita su borrador, y solo mientras el turno sigue En consulta (A-021).
export function puedeEditar(c: ConsultaEnCurso, u: Usuario | null): boolean {
  return c.estado === 'Borrador' && esVeterinario(u) && u.id === c.autorId && obtenerParaVeterinario(c.turnoId, u.profesionalId)?.estado === 'En curso';
}

// Borradores sin cerrar del veterinario, para resolverlos antes de terminar el día (P-RC-04).
export const abiertasDe = (u: Usuario | null) => consultas.filter((c) => puedeEditar(c, u));

export const formularioVacio = (): ConsultaFormulario => ({
  motivo: '',
  anamnesis: '',
  examenFisico: '',
  temperaturaC: '',
  frecuenciaCardiaca: '',
  frecuenciaRespiratoria: '',
  pesoKg: '',
  alergias: '',
  diagnostico: '',
  tipoDiagnostico: 'Presuntivo',
  tratamiento: '',
  indicaciones: '',
  confirmaAlergia: false,
});

const texto = (n: number | null) => (n === null ? '' : n.toLocaleString('es-UY', { maximumFractionDigits: 2, useGrouping: false }));

export function paraEditar(c: ConsultaEnCurso): ConsultaFormulario {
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
    tipoDiagnostico: c.tipoDiagnostico,
    tratamiento: c.tratamiento,
    indicaciones: c.indicaciones,
    confirmaAlergia: false,
  };
}

// ---------- Validación de los campos (como los atributos de ConsultaFormulario.cs) ----------

type Errores = Partial<Record<keyof ConsultaFormulario, string>>;

// Acepta coma o punto decimal (es-UY escribe con coma). Vacío = sin dato.
function numero(valor: string): number | null | undefined {
  const t = valor.trim().replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

const RANGOS = {
  temperaturaC: { min: 30, max: 45, entero: false, mensaje: 'La temperatura debe estar entre 30 y 45 °C.' },
  frecuenciaCardiaca: { min: 1, max: 400, entero: true, mensaje: 'La frecuencia cardíaca debe estar entre 1 y 400 lpm.' },
  frecuenciaRespiratoria: { min: 1, max: 200, entero: true, mensaje: 'La frecuencia respiratoria debe estar entre 1 y 200 rpm.' },
  pesoKg: { min: 0.01, max: 2000, entero: false, mensaje: 'El peso debe estar entre 0,01 y 2000 kg.' },
} as const;

export function validar(d: ConsultaFormulario): Errores {
  const errores: Errores = {};
  const largo = (campo: keyof typeof LARGOS & keyof ConsultaFormulario, nombre: string) => {
    if (String(d[campo]).trim().length > LARGOS[campo]) errores[campo] = `${nombre} puede tener hasta ${LARGOS[campo]} caracteres.`;
  };
  largo('motivo', 'El motivo');
  largo('anamnesis', 'La anamnesis');
  largo('examenFisico', 'El examen físico');
  largo('alergias', 'Las alergias');
  largo('diagnostico', 'El diagnóstico');
  largo('tratamiento', 'El tratamiento');
  largo('indicaciones', 'Las indicaciones');
  for (const campo of Object.keys(RANGOS) as (keyof typeof RANGOS)[]) {
    const r = RANGOS[campo];
    const n = numero(d[campo]);
    if (n === null) continue;
    if (n === undefined || n < r.min || n > r.max || (r.entero && !Number.isInteger(n))) errores[campo] = r.mensaje;
  }
  return errores;
}

function copiar(d: ConsultaFormulario, c: ConsultaEnCurso) {
  c.motivo = d.motivo.trim();
  c.anamnesis = d.anamnesis.trim();
  c.examenFisico = d.examenFisico.trim();
  c.temperaturaC = numero(d.temperaturaC) ?? null;
  c.frecuenciaCardiaca = numero(d.frecuenciaCardiaca) ?? null;
  c.frecuenciaRespiratoria = numero(d.frecuenciaRespiratoria) ?? null;
  c.pesoKg = numero(d.pesoKg) ?? null;
  c.alergias = d.alergias.trim();
  c.diagnostico = d.diagnostico.trim();
  c.tipoDiagnostico = d.tipoDiagnostico;
  c.tratamiento = d.tratamiento.trim();
  c.indicaciones = d.indicaciones.trim();
}

// ---------- RN-17: alergias registradas ----------

const SIN_ALERGIA = ['ninguna', 'ninguno', 'no', 'sin alergias', 'sin alergias conocidas', 'no conocidas', 'niega', 'nada'];
const normalizar = (t: string) => (t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Alergias de las consultas firmadas del animal más lo que se está escribiendo, sin repetir.
export function alergiasDe(animalId: number, enCurso = ''): string[] {
  const vistas = new Set<string>();
  return consultasDemo
    .filter((c) => c.animalId === animalId)
    .map((c) => c.alergias)
    .concat(enCurso)
    .flatMap((t) => (t ?? '').split(/[,;/\n]| y /i))
    .map((a) => a.trim().replace(/\.+$/, ''))
    .filter((a) => {
      const clave = normalizar(a);
      if (a.length < 3 || SIN_ALERGIA.includes(clave) || vistas.has(clave)) return false;
      vistas.add(clave);
      return true;
    });
}

// Alergias que aparecen como palabra completa en el tratamiento o las indicaciones.
export function alergiasEnTratamiento(animalId: number, d: ConsultaFormulario): string[] {
  const t = normalizar(`${d.tratamiento} ${d.indicaciones}`);
  return alergiasDe(animalId, d.alergias).filter((a) => new RegExp(`\\b${escapar(normalizar(a))}\\b`).test(t));
}

// ---------- Ciclo de la consulta ----------

// CU-VET-01, paso 3: crea la única consulta del turno o retoma la que ya existe (A-RC-01).
export function iniciar(turnoId: number, u: Usuario | null): Resultado {
  const turno = esVeterinario(u) ? obtenerParaVeterinario(turnoId, u.profesionalId) : undefined;
  if (!turno || !esVeterinario(u)) return { exito: false, mensaje: 'Este turno no está asignado a vos.' };
  if (obtenerPorTurno(turnoId)) return { exito: true, mensaje: 'Retomaste la consulta de este turno.' };
  if (turno.estado !== 'En espera') return { exito: false, mensaje: 'Solo se inicia la atención de un paciente En espera (Recepción registra la llegada).' };
  // RN-10: una cirugía no pasa a En curso sin el consentimiento informado firmado.
  if (requiere(turno) && estadoConsentimiento(turno) !== 'Firmado') {
    return { exito: false, mensaje: 'Este procedimiento necesita el consentimiento informado firmado por el responsable (RN-10). Todavía no está firmado.' };
  }

  iniciarAtencion(turnoId);
  consultas.push({
    id: ++ultimoId,
    turnoId,
    animalId: turno.animalId,
    profesionalId: turno.profesionalId,
    autorId: u.id,
    autorNombre: u.nombre,
    estado: 'Borrador',
    fechaInicio: Date.now(),
    fechaFirma: null,
    version: 1,
    alergiaConfirmada: '',
    motivo: '',
    anamnesis: '',
    examenFisico: '',
    temperaturaC: null,
    frecuenciaCardiaca: null,
    frecuenciaRespiratoria: null,
    pesoKg: null,
    alergias: '',
    diagnostico: '',
    tipoDiagnostico: 'Presuntivo',
    tratamiento: '',
    indicaciones: '',
    enmiendas: [],
    adjuntos: [],
  });
  return { exito: true, mensaje: 'Atención iniciada: el turno está En consulta.' };
}

function validarEdicion(c: ConsultaEnCurso | undefined, version: number, u: Usuario | null): Resultado | null {
  if (!c || !puedeEditar(c, u)) return { exito: false, mensaje: 'Esta consulta ya no se puede editar.' };
  // RNF-CON-03: otra pantalla la cambió mientras tanto.
  if (c.version !== version) return { exito: false, mensaje: 'La consulta cambió desde que la abriste. Volvé a abrirla para no pisar esos cambios.' };
  return null;
}

// Guarda avances sin firmar, sin cargos y sin avisar al cliente (HU-VET-02).
export function guardar(consultaId: number, version: number, d: ConsultaFormulario, u: Usuario | null): Resultado {
  const c = consultas.find((x) => x.id === consultaId);
  const error = validarEdicion(c, version, u);
  if (error) return error;
  if (Object.keys(validar(d)).length > 0) return { exito: false, mensaje: 'Corregí los campos marcados (rangos de signos vitales o largos).' };
  copiar(d, c!);
  c!.version++;
  const ahora = new Date();
  return { exito: true, mensaje: `Borrador guardado a las ${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}.` };
}

// CU-VET-01, pasos 9 a 11: valida todo antes de cambiar nada; si algo falla, el borrador queda como estaba.
export function firmar(consultaId: number, version: number, d: ConsultaFormulario, contrasena: string, u: Usuario | null): Resultado {
  const c = consultas.find((x) => x.id === consultaId);
  const error = validarEdicion(c, version, u);
  if (error) return error;
  if (Object.keys(validar(d)).length > 0) return { exito: false, mensaje: 'Corregí los campos marcados antes de firmar. La consulta sigue en borrador.' };
  if (validarCredenciales(u!.correo, contrasena).tipo !== 'ok') return { exito: false, mensaje: 'La contraseña no es correcta. La consulta sigue en borrador.' };
  if (!matriculaVigente(c!.profesionalId)) return { exito: false, mensaje: 'Tu matrícula no está vigente: no podés firmar (RN-13).' };
  if (!d.motivo.trim() || !d.diagnostico.trim()) return { exito: false, mensaje: 'Para firmar completá el motivo y al menos un diagnóstico presuntivo o definitivo.' };

  const choques = alergiasEnTratamiento(c!.animalId, d);
  if (choques.length > 0 && !d.confirmaAlergia) {
    return {
      exito: false,
      mensaje: `El tratamiento o las indicaciones incluyen ${choques.join(', ')}, registrado como alergia de este animal. Si lo indicás igual, marcá la confirmación (RN-17). La consulta sigue en borrador.`,
    };
  }

  // Desde acá no puede fallar: se aplican todos los cambios juntos (RNF-CON-03).
  const consulta = c!;
  copiar(d, consulta);
  consulta.alergiaConfirmada = choques.join(', ');
  consulta.version++;
  consulta.estado = 'Firmada';
  consulta.fechaFirma = Date.now();
  finalizarTurno(consulta.turnoId);
  // Pasa a la historia: la ven el Veterinario y el Cliente (RN-18), y cuentan sus vacunas en el carné.
  consultasDemo.push(aHistoria(consulta));

  const alergia = choques.length > 0 ? ` Quedó asentado que se indicó ${choques.join(', ')} pese a la alergia registrada.` : '';
  return { exito: true, mensaje: `Consulta firmada y turno finalizado. El cargo y el resumen al cliente los genera la clínica al firmar.${alergia}` };
}

function aHistoria(c: ConsultaEnCurso): Consulta {
  return {
    id: c.id,
    animalId: c.animalId,
    autorId: c.autorId,
    autorNombre: c.autorNombre,
    fechaFirma: c.fechaFirma ?? Date.now(),
    motivo: c.motivo,
    anamnesis: c.anamnesis,
    examenFisico: c.examenFisico,
    temperaturaC: c.temperaturaC,
    frecuenciaCardiaca: c.frecuenciaCardiaca,
    frecuenciaRespiratoria: c.frecuenciaRespiratoria,
    pesoKg: c.pesoKg,
    alergias: c.alergias,
    diagnostico: c.diagnostico,
    tipoDiagnostico: c.tipoDiagnostico,
    tratamiento: c.tratamiento,
    indicaciones: c.indicaciones,
    enmiendas: c.enmiendas,
    adjuntos: [],
  };
}

// La consulta firmada de un turno, tal como quedó en la historia.
export const firmadaDeTurno = (turnoId: number) => {
  const c = obtenerPorTurno(turnoId);
  return c?.estado === 'Firmada' ? consultasDemo.find((h) => h.id === c.id) : undefined;
};

// P-RC-04: sin atención ni vacunas registradas, el autor cancela con motivo. El borrador se conserva y no se publica.
export function cancelarSinAtencion(consultaId: number, motivo: string, u: Usuario | null): Resultado {
  const c = consultas.find((x) => x.id === consultaId);
  if (!c || !puedeEditar(c, u)) return { exito: false, mensaje: 'No podés cancelar esta consulta.' };
  if (!motivo.trim()) return { exito: false, mensaje: 'Escribí el motivo de la cancelación.' };
  if (motivo.trim().length > LARGOS.motivoCancelacion) return { exito: false, mensaje: `El motivo puede tener hasta ${LARGOS.motivoCancelacion} caracteres.` };
  if (deConsulta(c.id).length > 0) return { exito: false, mensaje: 'Registraste vacunas en esta consulta: si no se aplicaron, quitalas antes de cancelar sin atención.' };
  if (!cancelarTurno(c.turnoId, motivo)) return { exito: false, mensaje: 'El turno ya no está En consulta.' };
  return { exito: true, mensaje: 'Turno cancelado sin atención. El borrador queda guardado y no se publica.' };
}

// A-020, RN-12: la enmienda es un registro nuevo firmado con la contraseña; el original no cambia.
export function enmendar(consultaId: number, motivo: string, textoEnmienda: string, contrasena: string, u: Usuario | null): Resultado {
  const c = consultasDemo.find((x) => x.id === consultaId);
  if (!c) return { exito: false, mensaje: 'Solo se enmienda una consulta firmada.' };
  if (!esVeterinario(u) || u.id !== c.autorId) return { exito: false, mensaje: 'Solo el veterinario que firmó la consulta puede enmendarla.' };
  if (!motivo.trim() || !textoEnmienda.trim()) return { exito: false, mensaje: 'Completá el motivo y el texto de la enmienda.' };
  if (motivo.trim().length > LARGOS.motivoEnmienda || textoEnmienda.trim().length > LARGOS.textoEnmienda) {
    return { exito: false, mensaje: `El motivo puede tener hasta ${LARGOS.motivoEnmienda} caracteres y el texto hasta ${LARGOS.textoEnmienda}.` };
  }
  if (validarCredenciales(u.correo, contrasena).tipo !== 'ok') return { exito: false, mensaje: 'La contraseña no es correcta.' };
  if (!matriculaVigente(u.profesionalId)) return { exito: false, mensaje: 'Tu matrícula no está vigente: no podés firmar (RN-13).' };

  c.enmiendas.push({ id: ++ultimaEnmiendaId, motivo: motivo.trim(), texto: textoEnmienda.trim(), autorNombre: u.nombre, fecha: Date.now() });
  return { exito: true, mensaje: 'Enmienda firmada. El registro original quedó intacto.' };
}

// ---------- Vacunas y antiparasitarios (RF-VET-04) ----------

// Productos indicados para la especie del animal de la consulta.
export function productosPara(consultaId: number) {
  const c = consultas.find((x) => x.id === consultaId);
  const especie = c ? obtenerAnimal(c.animalId)?.especie ?? '' : '';
  return productos().filter((p) => p.especies.includes(especie));
}

export const adelantoDe = (consultaId: number, productoId: number) => {
  const c = consultas.find((x) => x.id === consultaId);
  return c ? dosisAdelantada(c.animalId, productoId) : undefined;
};

// Valida todo antes de guardar; si algo falla, no se registra nada.
export function registrarVacuna(consultaId: number, productoId: number, justificacion: string, u: Usuario | null): Resultado {
  const c = consultas.find((x) => x.id === consultaId);
  if (!c || !puedeEditar(c, u)) return { exito: false, mensaje: 'Esta consulta ya no se puede editar.' };
  const producto = productos().find((p) => p.id === productoId);
  if (!producto) return { exito: false, mensaje: 'Elegí un producto.' };
  const animal = obtenerAnimal(c.animalId);
  if (!animal) return { exito: false, mensaje: 'No se encontró el animal de la consulta.' };
  if (!aplica(producto.id, animal.especie)) return { exito: false, mensaje: `No aplicable: ${producto.nombre} no está indicado para la especie ${animal.especie.toLowerCase()}.` };
  if (deConsulta(c.id).some((a) => a.productoId === producto.id)) return { exito: false, mensaje: `Ya registraste ${producto.nombre} en esta consulta.` };

  // RN-16: adelantar la dosis exige una justificación escrita, que queda en la aplicación.
  const anterior = dosisAdelantada(animal.id, producto.id);
  const motivo = justificacion.trim();
  if (anterior && motivo.length < MINIMO_JUSTIFICACION) {
    return {
      exito: false,
      mensaje: `Se está adelantando la dosis: ${producto.nombre} se aplicó el ${diaCorto(anterior.fechaAplicacion)} y el intervalo mínimo es de ${producto.intervaloMinimoDias} días. Escribí la justificación (al menos ${MINIMO_JUSTIFICACION} caracteres) para registrarla igual (RN-16).`,
    };
  }
  if (motivo.length > LARGOS.justificacion) return { exito: false, mensaje: `La justificación puede tener hasta ${LARGOS.justificacion} caracteres.` };

  const aplicacion = agregarAplicacion(animal.id, c.id, producto.id, u!.nombre, anterior ? motivo : '');
  if (!aplicacion) return { exito: false, mensaje: 'No se pudo registrar la aplicación.' };
  return {
    exito: true,
    mensaje: `${producto.nombre} registrada con el lote ${aplicacion.lote}. Refuerzo calculado: ${diaCorto(aplicacion.fechaRefuerzo)}.${anterior ? ' Quedó registrada como dosis adelantada, con su justificación.' : ''}`,
  };
}

// Mientras la consulta es un borrador abierto se puede deshacer una aplicación; firmada, no (RN-12).
export function quitarVacuna(aplicacion: AplicacionSanitaria, u: Usuario | null): Resultado {
  const c = consultas.find((x) => x.id === aplicacion.consultaId);
  if (!c || !puedeEditar(c, u)) return { exito: false, mensaje: 'Esta aplicación ya no se puede quitar.' };
  quitarAplicacion(aplicacion.id);
  return { exito: true, mensaje: `${aplicacion.producto} quitada de la consulta.` };
}
