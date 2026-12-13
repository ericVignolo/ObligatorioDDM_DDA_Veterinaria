import type { Animal, DatosAnimal } from '../types/Animal';
import type { Errores, Resultado } from '../types/Cuenta';
import { desdeApi } from '../utils/fechasApi';
import { api, url } from './api/apiCliente';

// «Mis animales» con la API (C-033, tramo 4): GET/POST/PUT /api/v1/animales y la foto en /animales/{id}/foto.
// La API valida la responsabilidad (RN-18) y el microchip único (RN-41). Lo leído queda guardado acá
// (también los animales que el personal ve en su agenda) y las pantallas lo consultan como antes.
const animales: Animal[] = [];

type AnimalApi = {
  id: number;
  nombre: string;
  especieId: number;
  especie: string;
  raza: string;
  sexo: string;
  fechaNacimiento: string | null;
  microchip: string;
  caravana: string;
  esGrupo: boolean;
  cantidadGrupo: number | null;
  senasParticulares: string;
  antecedentes: string;
  fechaAlta: string;
  tieneFoto: boolean;
};

const idsEspecie = new Map<string, number>();

// Dirección de la foto en la API; «v» cambia cuando se sube otra, para que no se vea la anterior guardada.
const fotoDe = (id: number, version = Date.now()) => url(`api/v1/animales/${id}/foto?v=${version}`);
export const esFotoDeLaApi = (uri: string) => uri.startsWith(url('api/v1/'));

export function aAnimal(a: AnimalApi, responsableId: number): Animal {
  return {
    id: a.id,
    responsableId,
    nombre: a.nombre,
    especie: a.especie,
    raza: a.raza ?? '',
    sexo: a.sexo,
    fechaNacimiento: a.fechaNacimiento ? a.fechaNacimiento.slice(0, 10) : null,
    microchip: a.microchip ?? '',
    caravana: a.caravana ?? '',
    esGrupo: a.esGrupo,
    cantidadGrupo: a.cantidadGrupo,
    senasParticulares: a.senasParticulares ?? '',
    antecedentes: a.antecedentes ?? '',
    foto: a.tieneFoto ? fotoDe(a.id, desdeApi(a.fechaAlta) ?? 0) : '',
    fechaAlta: desdeApi(a.fechaAlta) ?? 0,
  };
}

// Guarda (o reemplaza) un animal leído de la API, conservando la foto ya mostrada si no cambió.
export function recordar(animal: Animal): void {
  const i = animales.findIndex((a) => a.id === animal.id);
  if (i >= 0) {
    const anterior = animales[i];
    animales[i] = { ...animal, foto: animal.foto && anterior.foto ? anterior.foto : animal.foto };
  } else {
    animales.push(animal);
  }
}

// Id de una especie por su nombre (después de cargarEspecies); undefined si no está.
export const idDeEspecie = (nombre: string) => idsEspecie.get(nombre);

// Lista de especies de la API (para el formulario y su id).
export async function cargarEspecies(): Promise<string | null> {
  if (idsEspecie.size > 0) return null;
  const r = await api.get<{ id: number; nombre: string }[]>('api/v1/especies');
  if (!r.exito || !r.valor) return r.mensaje;
  idsEspecie.clear();
  r.valor.forEach((e) => idsEspecie.set(e.nombre, e.id));
  especies.splice(0, especies.length, ...r.valor.map((e) => e.nombre));
  return null;
}

// Los animales del Cliente. null si salió bien; si no, el mensaje de la API.
export async function cargarMisAnimales(cuentaId: number): Promise<string | null> {
  const [r] = await Promise.all([api.get<{ items: AnimalApi[] }>('api/v1/animales?page=1&pageSize=50'), cargarEspecies()]);
  if (!r.exito || !r.valor) return r.mensaje;
  const ids = new Set(r.valor.items.map((a) => a.id));
  // Los que ya no son suyos se olvidan (RN-18).
  for (let i = animales.length - 1; i >= 0; i--) {
    if (animales[i].responsableId === cuentaId && !ids.has(animales[i].id)) animales.splice(i, 1);
  }
  r.valor.items.forEach((a) => recordar(aAnimal(a, cuentaId)));
  return null;
}

export async function cargarAnimal(id: number, cuentaId: number): Promise<string | null> {
  const r = await api.get<AnimalApi>(`api/v1/animales/${id}`);
  if (r.estado === 404) {
    const i = animales.findIndex((a) => a.id === id);
    if (i >= 0) animales.splice(i, 1);
    return null; // la pantalla muestra «Animal no disponible» (RN-18)
  }
  if (!r.exito || !r.valor) return r.mensaje;
  recordar(aAnimal(r.valor, cuentaId));
  return null;
}

export const especies = ['Perro', 'Gato', 'Caballo', 'Oveja', 'Vaca', 'Cerdo', 'Cabra', 'Ave', 'Conejo', 'Reptil', 'Otra'];
export const sexos = ['Macho', 'Hembra', 'Sin determinar'];

export const datosVacios = (): DatosAnimal => ({
  nombre: '',
  especie: '',
  raza: '',
  sexo: '',
  fechaNacimiento: '',
  microchip: '',
  caravana: '',
  esGrupo: false,
  cantidadGrupo: '',
  senasParticulares: '',
  antecedentes: '',
  foto: '',
});

// RN-18: solo los animales del responsable, por nombre.
export function obtenerDe(cuentaId: number): Animal[] {
  return animales.filter((a) => a.responsableId === cuentaId).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

// Devuelve undefined si no existe o si no es de ese responsable, sin distinguir los casos (RN-18).
export function obtenerPorId(id: number, cuentaId: number): Animal | undefined {
  return animales.find((a) => a.id === id && a.responsableId === cuentaId);
}

// Para el personal de la clínica (B-015): cualquier animal, sin el filtro de responsable. Quien lo usa ya comprobó el rol.
// En la sección C lo autoriza la API (P-RC-05).
export function obtenerParaPersonal(id: number): Animal | undefined {
  return animales.find((a) => a.id === id);
}

// Convierte DD/MM/AAAA en AAAA-MM-DD. Devuelve null si la fecha no existe (por ejemplo, 31/02).
export function leerFecha(texto: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto.trim());
  if (!m) return null;
  const [dia, mes, anio] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const fecha = new Date(anio, mes - 1, dia);
  if (fecha.getFullYear() !== anio || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) return null;
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

// AAAA-MM-DD → DD/MM/AAAA.
export function mostrarFecha(iso: string | null): string {
  if (!iso) return '';
  const [anio, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${anio}`;
}

// Mismas reglas que AnimalFormulario de Blazor (A-013, CU-CLI-01).
export function validar(datos: DatosAnimal): Errores<DatosAnimal> {
  const e: Errores<DatosAnimal> = {};
  const nombre = datos.nombre.trim();
  if (!nombre) e.nombre = 'Ingresá el nombre.';
  else if (nombre.length > 60) e.nombre = 'El nombre puede tener hasta 60 caracteres.';
  if (!datos.especie) e.especie = 'Elegí la especie.';
  if (datos.raza.trim().length > 60) e.raza = 'La raza puede tener hasta 60 caracteres.';
  if (!datos.sexo) e.sexo = 'Elegí el sexo.';

  if (datos.esGrupo) {
    const cantidad = datos.cantidadGrupo.trim();
    if (!cantidad) e.cantidadGrupo = 'Indicá cuántos animales tiene el grupo.';
    else if (!/^\d+$/.test(cantidad) || Number(cantidad) < 2 || Number(cantidad) > 10000)
      e.cantidadGrupo = 'Un grupo tiene entre 2 y 10.000 animales.';
  } else {
    if (datos.fechaNacimiento.trim()) {
      const iso = leerFecha(datos.fechaNacimiento);
      const hoy = new Date();
      const hoyIso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
      if (!iso) e.fechaNacimiento = 'La fecha no es válida. Escribila como DD/MM/AAAA.';
      else if (iso > hoyIso) e.fechaNacimiento = 'La fecha de nacimiento no puede ser futura.';
    }
    // Microchip: 15 dígitos (ISO 11784/11785), opcional.
    if (datos.microchip.trim() && !/^\d{15}$/.test(datos.microchip.trim())) e.microchip = 'El microchip tiene 15 números.';
  }

  if (datos.caravana.trim() && !/^[A-Za-z0-9-]{1,20}$/.test(datos.caravana.trim()))
    e.caravana = 'La caravana puede tener hasta 20 letras, números o guiones.';
  if (datos.senasParticulares.trim().length > 300) e.senasParticulares = 'Las señas particulares pueden tener hasta 300 caracteres.';
  if (datos.antecedentes.trim().length > 500) e.antecedentes = 'Los antecedentes pueden tener hasta 500 caracteres.';
  return e;
}

const cuerpo = (d: DatosAnimal) => ({
  nombre: d.nombre.trim(),
  especieId: idsEspecie.get(d.especie) ?? 0,
  raza: d.raza.trim(),
  sexo: d.sexo,
  fechaNacimiento: d.esGrupo ? null : leerFecha(d.fechaNacimiento),
  microchip: d.esGrupo ? '' : d.microchip.trim(),
  caravana: d.caravana.trim(),
  esGrupo: d.esGrupo,
  cantidadGrupo: d.esGrupo ? Number(d.cantidadGrupo.trim()) : null,
  senasParticulares: d.senasParticulares.trim(),
  antecedentes: d.antecedentes.trim(),
});

const tipoImagen = (uri: string) => (/\.png($|\?)/i.test(uri) ? 'image/png' : /\.webp($|\?)/i.test(uri) ? 'image/webp' : 'image/jpeg');

// Sube la foto elegida en el celular (multipart, campo «archivo»). Devuelve un texto para sumar al mensaje si falló.
async function guardarFoto(id: number, foto: string, anterior: string): Promise<string> {
  if (foto === anterior) return '';
  if (!foto) {
    const r = await api.delete(`api/v1/animales/${id}/foto`);
    return r.exito ? '' : ` La foto no se pudo quitar: ${r.mensaje}`;
  }
  if (esFotoDeLaApi(foto)) return '';
  const tipo = tipoImagen(foto);
  const r = await api.archivo('PUT', `api/v1/animales/${id}/foto`, foto, `foto.${tipo.split('/')[1].replace('jpeg', 'jpg')}`, tipo);
  return r.exito ? '' : ` La foto no se guardó: ${r.mensaje}`;
}

export async function crear(datos: DatosAnimal, cuentaId: number): Promise<Resultado & { id?: number }> {
  const errorEspecies = await cargarEspecies();
  if (errorEspecies) return { exito: false, mensaje: errorEspecies };
  const r = await api.post<AnimalApi>('api/v1/animales', cuerpo(datos));
  if (!r.exito || !r.valor) return { exito: false, mensaje: r.mensaje };
  const extra = await guardarFoto(r.valor.id, datos.foto, '');
  const animal = aAnimal({ ...r.valor, tieneFoto: datos.foto !== '' && extra === '' }, cuentaId);
  if (animal.foto) animal.foto = fotoDe(animal.id);
  recordar(animal);
  return { exito: true, mensaje: `${animal.nombre} quedó registrado.${extra}`, id: animal.id };
}

export async function editar(id: number, datos: DatosAnimal, cuentaId: number): Promise<Resultado> {
  const anterior = obtenerPorId(id, cuentaId);
  const errorEspecies = await cargarEspecies();
  if (errorEspecies) return { exito: false, mensaje: errorEspecies };
  const r = await api.put<AnimalApi>(`api/v1/animales/${id}`, cuerpo(datos));
  if (!r.exito || !r.valor) return { exito: false, mensaje: r.mensaje };
  const extra = await guardarFoto(id, datos.foto, anterior?.foto ?? '');
  const animal = aAnimal(r.valor, cuentaId);
  // Foto: la nueva (con versión nueva), la que ya estaba, o ninguna.
  animal.foto = !datos.foto ? (extra ? (anterior?.foto ?? '') : '') : esFotoDeLaApi(datos.foto) ? datos.foto : extra ? (anterior?.foto ?? '') : fotoDe(id);
  const i = animales.findIndex((a) => a.id === id);
  if (i >= 0) animales[i] = animal;
  else animales.push(animal);
  return { exito: true, mensaje: `Los cambios quedaron guardados.${extra}` };
}

// Prepara el formulario de edición con los datos actuales.
export function paraEditar(animal: Animal): DatosAnimal {
  return {
    nombre: animal.nombre,
    especie: animal.especie,
    raza: animal.raza,
    sexo: animal.sexo,
    fechaNacimiento: mostrarFecha(animal.fechaNacimiento),
    microchip: animal.microchip,
    caravana: animal.caravana,
    esGrupo: animal.esGrupo,
    cantidadGrupo: animal.cantidadGrupo ? String(animal.cantidadGrupo) : '',
    senasParticulares: animal.senasParticulares,
    antecedentes: animal.antecedentes,
    foto: animal.foto,
  };
}

// A-013: ejemplos sintéticos de caballo y oveja para probar la app sin escribir todo a mano (se guardan en la API).
export async function cargarEjemplos(cuentaId: number): Promise<Resultado> {
  const r1 = await crear(
    { ...datosVacios(), nombre: 'Lucero', especie: 'Caballo', raza: 'Criollo', sexo: 'Macho', fechaNacimiento: '12/09/2018', senasParticulares: 'Tordillo, estrella blanca en la frente.', antecedentes: 'Rehabilitación de tendón en 2025.' },
    cuentaId,
  );
  if (!r1.exito) return r1;
  return crear(
    { ...datosVacios(), nombre: 'Majada del potrero norte', especie: 'Oveja', raza: 'Corriedale', sexo: 'Hembra', caravana: 'UY-OV-2041', esGrupo: true, cantidadGrupo: '40', senasParticulares: 'Señal en oreja izquierda.' },
    cuentaId,
  );
}
