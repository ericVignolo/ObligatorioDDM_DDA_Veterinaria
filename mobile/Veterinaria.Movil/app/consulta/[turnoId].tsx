import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { Casilla } from '../../components/Casilla';
import { EstadoCarga } from '../../components/EstadoCarga';
import { FilaAcciones } from '../../components/FilaAcciones';
import { Opcion } from '../../components/Opcion';
import { Pantalla } from '../../components/Pantalla';
import { RegistroClinico } from '../../components/RegistroClinico';
import { Selector } from '../../components/Selector';
import { Tarjeta } from '../../components/Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from '../../components/Textos';
import { Vacio } from '../../components/Vacio';
import { useAviso } from '../../context/AvisoContext';
import { useSesion } from '../../context/SesionContext';
import { useCarga } from '../../hooks/useCarga';
import { turnoGuardado } from '../../services/agendaService';
import {
  aConsulta,
  adjuntosDeConsulta,
  aFormulario,
  cancelarSinAtencion,
  describirVacuna,
  enmendar,
  firmar,
  guardar,
  iniciarORetomar,
  productosPara,
  quitarVacuna,
  registrarVacuna,
  type AdjuntoApi,
  type ConsultaApi,
  type ProductoApi,
} from '../../services/api/atencionApi';
import { LARGOS, MINIMO_JUSTIFICACION, validar } from '../../services/consultaService';
import type { ConsultaFormulario } from '../../types/Consulta';
import { diaCorto, hora } from '../../utils/fechas';
import { desdeApi } from '../../utils/fechasApi';

type Seccion = 'vacuna' | 'firma' | 'cancelar' | 'enmienda';

const normalizar = (t: string) => (t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// RN-17: alergias registradas (más las que se están escribiendo) que aparecen en el tratamiento o las indicaciones.
function alergiasEnTratamiento(registradas: string[], d: ConsultaFormulario): string[] {
  const todas = [...registradas, ...d.alergias.split(',')].map((a) => a.trim()).filter(Boolean);
  const unicas = todas.filter((a, i) => todas.findIndex((b) => normalizar(b) === normalizar(a)) === i);
  const t = normalizar(`${d.tratamiento} ${d.indicaciones}`);
  return unicas.filter((a) => new RegExp(`\\b${escapar(normalizar(a))}\\b`).test(t));
}

// Consulta del Veterinario (B-016, CU-VET-01) con la API (C-033, tramo 6), como AtencionConsulta.razor: borrador que
// se guarda incompleto, vacunas y antiparasitarios, firma con la contraseña (RN-13, RN-17), cancelación sin atención
// (P-RC-04) y, ya firmada, enmiendas (RN-12). Los insumos y los adjuntos se registran en el escritorio.
export default function ConsultaVeterinario() {
  const { usuario } = useSesion();
  const { turnoId } = useLocalSearchParams<{ turnoId: string }>();
  const [consulta, setConsulta] = useState<ConsultaApi | null>(null);
  const [productos, setProductos] = useState<ProductoApi[]>([]);
  const [adjuntos, setAdjuntos] = useState<AdjuntoApi[]>([]);

  // La API devuelve la consulta del turno (la crea si el paciente está En espera). Solo la ve quien la atiende.
  const carga = useCarga(async () => {
    if (usuario?.rol !== 'Veterinario') return null;
    const r = await iniciarORetomar(Number(turnoId));
    if (r.estado === 403 || r.estado === 404 || r.estado === 409) {
      setConsulta(null);
      return null;
    }
    if (!r.exito || !r.valor) return r.mensaje;
    const [p, a] = await Promise.all([productosPara(r.valor.animalId), adjuntosDeConsulta(r.valor.id)]);
    setProductos(p.exito && p.valor ? p.valor : []);
    setAdjuntos(a.exito && a.valor ? a.valor : []);
    setConsulta(r.valor);
    return null;
  }, [turnoId, usuario?.rol]);

  if (!carga.listo) return <EstadoCarga error={carga.error} reintentar={carga.recargar} />;
  return <Contenido key={consulta?.id ?? 0} inicial={consulta} productos={productos} adjuntos={adjuntos} turnoId={Number(turnoId)} />;
}

function Contenido({ inicial, productos, adjuntos, turnoId }: { inicial: ConsultaApi | null; productos: ProductoApi[]; adjuntos: AdjuntoApi[]; turnoId: number }) {
  const router = useRouter();
  const avisar = useAviso();
  const [consulta, setConsulta] = useState<ConsultaApi | null>(inicial);
  const [datos, setDatos] = useState<ConsultaFormulario | null>(() => (inicial ? aFormulario(inicial) : null));
  const [contrasena, setContrasena] = useState('');
  const [producto, setProducto] = useState('');
  const [justificacion, setJustificacion] = useState('');
  const [pideJustificacion, setPideJustificacion] = useState(false);
  const [pideConfirmarAlergia, setPideConfirmarAlergia] = useState(false);
  const [motivoCancelacion, setMotivoCancelacion] = useState('');
  const [enmienda, setEnmienda] = useState({ motivo: '', texto: '', contrasena: '' });
  const [error, setError] = useState<{ seccion: Seccion; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const errorDe = (s: Seccion) =>
    error?.seccion === s ? (
      <View accessibilityRole="alert" className="rounded-boton bg-peligro-suave p-3 dark:bg-peligro-suave-oscuro">
        <Text className="font-nunito text-base text-texto dark:text-texto-oscuro">{error.texto}</Text>
      </View>
    ) : null;

  // Un turno ajeno no se distingue de uno que no existe.
  if (!consulta || !datos) {
    return (
      <Pantalla>
        <Vacio
          icono="document-text-outline"
          titulo="No hay una consulta tuya para este turno"
          texto="Iniciá la atención desde tu agenda cuando el paciente esté En espera."
          accion={{ texto: 'Volver a la agenda', onPress: () => router.navigate('/agenda') }}
        />
      </Pantalla>
    );
  }

  const turno = turnoGuardado(turnoId);
  const inicio = turno?.inicio ?? desdeApi(consulta.fechaInicio) ?? 0;
  const encabezado = (
    <>
      <Titulo>{consulta.animal || 'Paciente'}</Titulo>
      <Nota>
        {consulta.especie} · {consulta.prestacion || 'Servicio'} · {diaCorto(inicio)} a las {hora(inicio)}
      </Nota>
    </>
  );

  // Envía a la API y, si sale bien, toma la consulta que devuelve (con la versión nueva).
  const enviar = async (seccion: Seccion, pedido: () => Promise<{ exito: boolean; valor?: ConsultaApi; mensaje: string; codigo: string }>, exito: string) => {
    if (enviando) return false;
    setEnviando(true);
    const r = await pedido();
    setEnviando(false);
    if (!r.exito) {
      setError({ seccion, texto: r.mensaje });
      if (r.codigo === 'FALTA_JUSTIFICACION') setPideJustificacion(true);
      if (r.codigo === 'CONFIRMAR_ALERGIA') setPideConfirmarAlergia(true);
      return false;
    }
    setError(null);
    if (r.valor) setConsulta(r.valor);
    avisar(exito, 'exito');
    return true;
  };

  // ---------- Firmada: lectura y enmiendas ----------
  if (consulta.estado === 'Firmada') {
    const enmendarAhora = async () => {
      if (await enviar('enmienda', () => enmendar(consulta.id, enmienda.motivo, enmienda.texto, enmienda.contrasena), 'La enmienda quedó firmada.')) {
        setEnmienda({ motivo: '', texto: '', contrasena: '' });
      }
    };
    return (
      <Pantalla>
        {encabezado}
        <RegistroClinico consulta={aConsulta(consulta, adjuntos)} onAbrirAdjunto={() => avisar('Los adjuntos se abren desde el escritorio.', 'info')} />
        <Subtitulo punto="acento">Enmendar</Subtitulo>
        <Tarjeta>
          <Nota>El original no cambia: la enmienda queda fechada y firmada debajo (RN-12).</Nota>
          <Campo etiqueta="Motivo de la enmienda" value={enmienda.motivo} maxLength={LARGOS.motivoEnmienda} onChangeText={(t) => setEnmienda({ ...enmienda, motivo: t })} />
          <Campo
            etiqueta="Corrección o agregado"
            value={enmienda.texto}
            multiline
            maxLength={LARGOS.textoEnmienda}
            onChangeText={(t) => setEnmienda({ ...enmienda, texto: t })}
          />
          <Campo etiqueta="Tu contraseña, para firmar" value={enmienda.contrasena} secureTextEntry autoComplete="current-password" onChangeText={(t) => setEnmienda({ ...enmienda, contrasena: t })} />
          {errorDe('enmienda')}
          <FilaAcciones>
            <Boton texto="Firmar la enmienda" icono="create-outline" variante="acento" cargando={enviando} onPress={() => void enmendarAhora()} />
          </FilaAcciones>
        </Tarjeta>
      </Pantalla>
    );
  }

  // ---------- Borrador de un turno que ya no está En curso (cancelado sin atención) ----------
  if (turno && turno.estado !== 'En curso') {
    return (
      <Pantalla>
        {encabezado}
        <Vacio icono="close-circle-outline" titulo="Consulta cancelada sin atención" texto="El borrador queda guardado como evidencia y no se publica." />
      </Pantalla>
    );
  }

  // ---------- Borrador abierto ----------
  const errores = validar(datos);
  const cambiar = (campo: keyof ConsultaFormulario) => (valor: string) => setDatos({ ...datos, [campo]: valor });
  const alergias = consulta.alergiasRegistradas ?? [];
  const choques = alergiasEnTratamiento(alergias, datos);
  const aplicadas = consulta.vacunas ?? [];
  const disponibles = productos;
  const elegido = disponibles.find((p) => p.nombre === producto);

  const guardarAhora = () => enviar('firma', () => guardar(consulta.id, consulta.version, datos), 'Borrador guardado.');

  const firmarAhora = async () => {
    if (enviando) return;
    setEnviando(true);
    const r = await firmar(consulta.id, consulta.version, datos, contrasena);
    setEnviando(false);
    setContrasena('');
    if (!r.exito || !r.valor) {
      setError({ seccion: 'firma', texto: r.mensaje });
      if (r.codigo === 'CONFIRMAR_ALERGIA') setPideConfirmarAlergia(true);
      return;
    }
    setError(null);
    if (turno) turno.estado = 'Finalizado';
    setConsulta(r.valor.consulta);
    avisar(r.valor.mensaje || 'Consulta firmada.', 'exito');
  };

  const registrarAhora = async () => {
    if (await enviar('vacuna', () => registrarVacuna(consulta.id, elegido?.id ?? 0, justificacion), 'Aplicación registrada.')) {
      setProducto('');
      setJustificacion('');
      setPideJustificacion(false);
    }
  };

  const quitarAhora = (aplicacionId: number) => enviar('vacuna', () => quitarVacuna(consulta.id, aplicacionId), 'Aplicación quitada.');

  const cancelarAhora = async () => {
    if (await enviar('cancelar', () => cancelarSinAtencion(consulta.id, motivoCancelacion), 'El turno quedó cancelado sin atención.')) {
      if (turno) turno.estado = 'Cancelado';
      router.navigate('/agenda');
    }
  };

  const numero = (campo: 'temperaturaC' | 'frecuenciaCardiaca' | 'frecuenciaRespiratoria' | 'pesoKg', etiqueta: string, entero: boolean) => (
    <Campo
      etiqueta={etiqueta}
      opcional
      value={datos[campo]}
      keyboardType={entero ? 'number-pad' : 'decimal-pad'}
      error={errores[campo]}
      onChangeText={cambiar(campo)}
    />
  );

  return (
    <Pantalla>
      {encabezado}
      <Nota>Borrador. Se guarda incompleto; el motivo y el diagnóstico se piden al firmar.</Nota>

      {/* Antecedentes: alergias de la historia (RN-17) y la última vez que tuvo este servicio. */}
      {alergias.length > 0 ? (
        <View accessibilityRole="alert" className="rounded-boton bg-aviso-suave p-3 dark:bg-aviso-suave-oscuro">
          <Text className="font-nunito-semi text-base text-texto dark:text-texto-oscuro">Alergias registradas: {alergias.join(', ')}</Text>
        </View>
      ) : null}
      <FilaAcciones>
        <Boton
          texto="Ver historia clínica"
          icono="folder-open-outline"
          variante="terciario"
          onPress={() => router.push({ pathname: '/paciente/[animalId]', params: { animalId: String(consulta.animalId), nombre: consulta.animal } })}
        />
      </FilaAcciones>

      <Subtitulo punto="primario">Motivo y examen</Subtitulo>
      <Tarjeta>
        <Campo etiqueta="Motivo de la consulta" value={datos.motivo} maxLength={LARGOS.motivo} error={errores.motivo} onChangeText={cambiar('motivo')} />
        <Campo etiqueta="Anamnesis" opcional multiline value={datos.anamnesis} maxLength={LARGOS.anamnesis} error={errores.anamnesis} onChangeText={cambiar('anamnesis')} />
        <Campo
          etiqueta="Examen físico"
          opcional
          multiline
          value={datos.examenFisico}
          maxLength={LARGOS.examenFisico}
          error={errores.examenFisico}
          onChangeText={cambiar('examenFisico')}
        />
      </Tarjeta>

      <Subtitulo punto="info">Signos vitales</Subtitulo>
      <Tarjeta>
        {numero('pesoKg', 'Peso (kg)', false)}
        {numero('temperaturaC', 'Temperatura (°C)', false)}
        {numero('frecuenciaCardiaca', 'Frecuencia cardíaca (lpm)', true)}
        {numero('frecuenciaRespiratoria', 'Frecuencia respiratoria (rpm)', true)}
      </Tarjeta>

      <Subtitulo punto="primario">Diagnóstico y tratamiento</Subtitulo>
      <Tarjeta>
        <Campo
          etiqueta="Alergias"
          opcional
          ayuda="Separalas con coma. Se avisan al indicar un tratamiento."
          value={datos.alergias}
          maxLength={LARGOS.alergias}
          error={errores.alergias}
          onChangeText={cambiar('alergias')}
        />
        <Campo etiqueta="Diagnóstico" multiline value={datos.diagnostico} maxLength={LARGOS.diagnostico} error={errores.diagnostico} onChangeText={cambiar('diagnostico')} />
        <View accessibilityRole="radiogroup" accessibilityLabel="Tipo de diagnóstico" className="gap-2">
          <Opcion titulo="Presuntivo" elegida={datos.tipoDiagnostico === 'Presuntivo'} onPress={() => setDatos({ ...datos, tipoDiagnostico: 'Presuntivo' })} />
          <Opcion titulo="Definitivo" elegida={datos.tipoDiagnostico === 'Definitivo'} onPress={() => setDatos({ ...datos, tipoDiagnostico: 'Definitivo' })} />
        </View>
        <Campo etiqueta="Tratamiento" opcional multiline value={datos.tratamiento} maxLength={LARGOS.tratamiento} error={errores.tratamiento} onChangeText={cambiar('tratamiento')} />
        <Campo
          etiqueta="Indicaciones al responsable"
          opcional
          multiline
          value={datos.indicaciones}
          maxLength={LARGOS.indicaciones}
          error={errores.indicaciones}
          onChangeText={cambiar('indicaciones')}
        />
      </Tarjeta>

      <Subtitulo punto="acento">Vacunas y antiparasitarios</Subtitulo>
      <Tarjeta>
        {aplicadas.length === 0 ? <Parrafo suave>Todavía no registraste ninguna en esta consulta.</Parrafo> : null}
        {aplicadas.map((a) => (
          <View key={a.id} className="flex-row flex-wrap items-center justify-between gap-2">
            <Parrafo>{describirVacuna(a)}</Parrafo>
            <Boton texto="Quitar" variante="terciarioPeligro" onPress={() => void quitarAhora(a.id)} />
          </View>
        ))}
        <Selector
          etiqueta="Producto"
          valor={producto}
          marcador={disponibles.length === 0 ? 'Ninguno indicado para esta especie' : 'Elegí…'}
          opciones={disponibles.map((p) => p.nombre)}
          onCambio={(v) => {
            setProducto(v);
            setJustificacion('');
            setPideJustificacion(false);
          }}
        />
        {elegido && elegido.loteQueSeUsara ? <Nota>Se usará el lote {elegido.loteQueSeUsara} ({elegido.disponible} disponibles).</Nota> : null}
        {pideJustificacion && elegido ? (
          <>
            <Campo
              etiqueta="Justificación de la dosis adelantada"
              ayuda={`Al menos ${MINIMO_JUSTIFICACION} caracteres. Queda en la aplicación.`}
              multiline
              value={justificacion}
              maxLength={LARGOS.justificacion}
              onChangeText={setJustificacion}
            />
          </>
        ) : null}
        {errorDe('vacuna')}
        <FilaAcciones>
          <Boton texto="Registrar aplicación" icono="medkit-outline" variante="secundario" deshabilitado={!elegido} cargando={enviando} onPress={() => void registrarAhora()} />
        </FilaAcciones>
        <Nota>Los insumos del inventario se registran en el escritorio.</Nota>
      </Tarjeta>

      <Subtitulo punto="primario">Guardar y firmar</Subtitulo>
      <Tarjeta>
        {choques.length > 0 || pideConfirmarAlergia ? (
          <Casilla
            etiqueta="Confirmo la indicación pese a la alergia"
            marcada={datos.confirmaAlergia}
            onCambio={(m) => setDatos({ ...datos, confirmaAlergia: m })}
          >
            <Parrafo>
              El tratamiento o las indicaciones incluyen {choques.length > 0 ? choques.join(', ') : 'algo'} registrado como alergia. Lo indico igual (RN-17).
            </Parrafo>
          </Casilla>
        ) : null}
        <Campo
          etiqueta="Tu contraseña, para firmar"
          ayuda="Firmada, la consulta no cambia más: se corrige con enmiendas."
          value={contrasena}
          secureTextEntry
          autoComplete="current-password"
          onChangeText={setContrasena}
        />
        {errorDe('firma')}
        <FilaAcciones>
          <Boton texto="Guardar borrador" icono="save-outline" variante="secundario" cargando={enviando} onPress={() => void guardarAhora()} />
          <Boton texto="Firmar" icono="checkmark-done-outline" cargando={enviando} onPress={() => void firmarAhora()} />
        </FilaAcciones>
      </Tarjeta>

      <Subtitulo punto="suave">Cancelar sin atención</Subtitulo>
      <Tarjeta>
        <Nota>Solo si el paciente no se atendió. El turno queda cancelado y el borrador no se publica (P-RC-04).</Nota>
        <Campo etiqueta="Motivo" value={motivoCancelacion} maxLength={LARGOS.motivoCancelacion} onChangeText={setMotivoCancelacion} />
        {errorDe('cancelar')}
        <FilaAcciones>
          <Boton texto="Cancelar sin atención" icono="close-circle-outline" variante="terciarioPeligro" cargando={enviando} onPress={() => void cancelarAhora()} />
        </FilaAcciones>
      </Tarjeta>
    </Pantalla>
  );
}
