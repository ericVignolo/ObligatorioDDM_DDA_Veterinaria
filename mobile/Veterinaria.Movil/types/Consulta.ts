// Consulta firmada de la historia clínica (B-009, RF-CLI-05). Mismos campos que Models/Consulta.cs de Blazor
// que puede ver el Cliente: sin la huella del contenido firmado, que solo ve el personal.
// El Cliente nunca recibe borradores (A-RC-14): la API devuelve solo consultas firmadas de sus animales (RN-18).
export type Enmienda = {
  id: number;
  motivo: string;
  texto: string;
  autorNombre: string;
  fecha: number;
};

// Adjunto de una consulta (RF-CLI-08, CU-CLI-05). En la sección C la API emite un acceso temporal para verlo.
export type Adjunto = {
  id: number;
  nombre: string;
  tipo: 'imagen' | 'pdf';
  tamanoKb: number;
  // Retirado por la clínica: se lista pero ya no se puede abrir (CU-CLI-05, alternativa).
  retirado: boolean;
};

export type Consulta = {
  id: number;
  animalId: number;
  // Quién la firmó: solo esa persona la enmienda (RN-12). El Cliente no lo recibe; en la demostración sirve al Veterinario.
  autorId?: number;
  autorNombre: string;
  fechaFirma: number;
  motivo: string;
  anamnesis: string;
  examenFisico: string;
  temperaturaC: number | null;
  frecuenciaCardiaca: number | null;
  frecuenciaRespiratoria: number | null;
  pesoKg: number | null;
  alergias: string;
  diagnostico: string;
  tipoDiagnostico: 'Presuntivo' | 'Definitivo';
  tratamiento: string;
  indicaciones: string;
  enmiendas: Enmienda[];
  adjuntos: Adjunto[];
  // Con la API (C-033): las vacunas aplicadas en la consulta, ya descriptas.
  vacunas?: string[];
};

// ---------------------------------------------------------------------------------------------------------------
// Veterinario (B-016, CU-VET-01): lo que completa en la consulta, como ConsultaFormulario.cs de Blazor.
// El borrador se guarda incompleto; motivo y diagnóstico se exigen al firmar (P-RC-06, RN-20).
export type ConsultaFormulario = {
  motivo: string;
  anamnesis: string;
  examenFisico: string;
  temperaturaC: string; // texto del campo; se valida y convierte al guardar
  frecuenciaCardiaca: string;
  frecuenciaRespiratoria: string;
  pesoKg: string;
  alergias: string;
  diagnostico: string;
  tipoDiagnostico: 'Presuntivo' | 'Definitivo';
  tratamiento: string;
  indicaciones: string;
  // RN-17: confirmación explícita para indicar algo registrado como alergia del animal.
  confirmaAlergia: boolean;
};

// La consulta mientras la atiende el veterinario. Al firmarse pasa a la historia (Consulta) y no cambia más (RN-12).
export type ConsultaEnCurso = Omit<Consulta, 'fechaFirma' | 'autorId'> & {
  turnoId: number;
  profesionalId: number;
  autorId: number;
  estado: 'Borrador' | 'Firmada';
  fechaInicio: number;
  fechaFirma: number | null;
  // Concurrencia optimista (RNF-CON-03): guardar con una versión vieja se rechaza.
  version: number;
  alergiaConfirmada: string;
};
