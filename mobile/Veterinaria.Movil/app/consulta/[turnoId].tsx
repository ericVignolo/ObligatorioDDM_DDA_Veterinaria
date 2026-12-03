import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { Casilla } from '../../components/Casilla';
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
import { obtenerParaVeterinario, ultimoDelMismoServicio } from '../../services/agendaService';
import { obtenerParaPersonal as obtenerAnimal } from '../../services/animalService';
import {
  LARGOS,
  MINIMO_JUSTIFICACION,
  adelantoDe,
  alergiasDe,
  alergiasEnTratamiento,
  cancelarSinAtencion,
  enmendar,
  firmadaDeTurno,
  firmar,
  guardar,
  obtenerPorTurno,
  paraEditar,
  productosPara,
  puedeEditar,
  quitarVacuna,
  registrarVacuna,
  validar,
} from '../../services/consultaService';
import { obtenerPorId as obtenerPrestacion } from '../../services/prestacionService';
import { deConsulta } from '../../services/vacunaService';
import type { ConsultaFormulario } from '../../types/Consulta';
import { diaCorto, hora } from '../../utils/fechas';

type Seccion = 'vacuna' | 'firma' | 'cancelar' | 'enmienda';

// Consulta del Veterinario (B-016, CU-VET-01), como AtencionConsulta.razor: borrador que se guarda incompleto,
// vacunas y antiparasitarios, firma con la contraseña (RN-13, RN-17), cancelación sin atención (P-RC-04)
// y, ya firmada, enmiendas (RN-12). Los insumos de inventario se siguen registrando en el escritorio.
export default function ConsultaVeterinario() {
  const router = useRouter();
  const avisar = useAviso();
  const { usuario } = useSesion();
  const { turnoId } = useLocalSearchParams<{ turnoId: string }>();
  const profesionalId = usuario?.rol === 'Veterinario' ? usuario.profesionalId : undefined;
  const turno = profesionalId === undefined ? undefined : obtenerParaVeterinario(Number(turnoId), profesionalId);
  const consulta = turno ? obtenerPorTurno(turno.id) : undefined;

  const [datos, setDatos] = useState<ConsultaFormulario | null>(() => (consulta ? paraEditar(consulta) : null));
  const [version, setVersion] = useState(consulta?.version ?? 0);
  const [contrasena, setContrasena] = useState('');
  const [producto, setProducto] = useState('');
  const [justificacion, setJustificacion] = useState('');
  const [motivoCancelacion, setMotivoCancelacion] = useState('');
  const [enmienda, setEnmienda] = useState({ motivo: '', texto: '', contrasena: '' });
  const [error, setError] = useState<{ seccion: Seccion; texto: string } | null>(null);
  const [, setCambio] = useState(0);
  const refrescar = () => setCambio((v) => v + 1);
  const errorDe = (s: Seccion) =>
    error?.seccion === s ? (
      <View accessibilityRole="alert" className="rounded-boton bg-peligro-suave p-3 dark:bg-peligro-suave-oscuro">
        <Text className="font-nunito text-base text-texto dark:text-texto-oscuro">{error.texto}</Text>
      </View>
    ) : null;

  // Solo quien la atiende ve su consulta; un turno ajeno no se distingue de uno que no existe.
  if (!turno || !consulta || !datos || consulta.autorId !== usuario?.id) {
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

  const animal = obtenerAnimal(consulta.animalId);
  const servicio = obtenerPrestacion(turno.prestacionId)?.nombre ?? 'Servicio';
  const encabezado = (
    <>
      <Titulo>{animal?.nombre ?? 'Paciente'}</Titulo>
      <Nota>
        {animal?.especie} · {servicio} · {diaCorto(turno.inicio)} a las {hora(turno.inicio)}
      </Nota>
    </>
  );

  // ---------- Firmada: lectura y enmiendas ----------
  const firmada = firmadaDeTurno(turno.id);
  if (firmada) {
    const enmendarAhora = () => {
      const r = enmendar(firmada.id, enmienda.motivo, enmienda.texto, enmienda.contrasena, usuario);
      if (!r.exito) return setError({ seccion: 'enmienda', texto: r.mensaje });
      setError(null);
      setEnmienda({ motivo: '', texto: '', contrasena: '' });
      avisar(r.mensaje, 'exito');
    };
    return (
      <Pantalla>
        {encabezado}
        <RegistroClinico consulta={firmada} onAbrirAdjunto={() => undefined} />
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
            <Boton texto="Firmar la enmienda" icono="create-outline" variante="acento" onPress={enmendarAhora} />
          </FilaAcciones>
        </Tarjeta>
      </Pantalla>
    );
  }

  // ---------- Borrador de un turno que ya no está En consulta (cancelado sin atención) ----------
  if (!puedeEditar(consulta, usuario)) {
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
  const alergias = alergiasDe(consulta.animalId);
  const choques = alergiasEnTratamiento(consulta.animalId, datos);
  const ultimo = ultimoDelMismoServicio(turno.animalId, turno.prestacionId, turno.id);
  const aplicadas = deConsulta(consulta.id);
  const disponibles = productosPara(consulta.id);
  const elegido = disponibles.find((p) => p.nombre === producto);
  const adelanto = elegido ? adelantoDe(consulta.id, elegido.id) : undefined;

  const guardarAhora = () => {
    const r = guardar(consulta.id, version, datos, usuario);
    if (!r.exito) return setError({ seccion: 'firma', texto: r.mensaje });
    setError(null);
    setVersion(consulta.version);
    avisar(r.mensaje, 'exito');
  };

  const firmarAhora = () => {
    const r = firmar(consulta.id, version, datos, contrasena, usuario);
    setContrasena('');
    if (!r.exito) return setError({ seccion: 'firma', texto: r.mensaje });
    setError(null);
    avisar(r.mensaje, 'exito');
    refrescar();
  };

  const registrarAhora = () => {
    const r = registrarVacuna(consulta.id, elegido?.id ?? 0, justificacion, usuario);
    if (!r.exito) return setError({ seccion: 'vacuna', texto: r.mensaje });
    setError(null);
    setProducto('');
    setJustificacion('');
    avisar(r.mensaje, 'exito');
  };

  const cancelarAhora = () => {
    const r = cancelarSinAtencion(consulta.id, motivoCancelacion, usuario);
    if (!r.exito) return setError({ seccion: 'cancelar', texto: r.mensaje });
    avisar(r.mensaje, 'info');
    router.navigate('/agenda');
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
      {ultimo ? <Nota>Ya tuvo este servicio el {diaCorto(ultimo.inicio)}.</Nota> : null}
      <FilaAcciones>
        <Boton
          texto="Ver historia clínica"
          icono="folder-open-outline"
          variante="terciario"
          onPress={() => router.push({ pathname: '/paciente/[animalId]', params: { animalId: String(consulta.animalId) } })}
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
            <Parrafo>
              {a.producto} · lote {a.lote} · refuerzo {diaCorto(a.fechaRefuerzo)}
            </Parrafo>
            <Boton
              texto="Quitar"
              variante="terciarioPeligro"
              onPress={() => {
                const r = quitarVacuna(a, usuario);
                avisar(r.mensaje, r.exito ? 'info' : 'error');
                refrescar();
              }}
            />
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
          }}
        />
        {adelanto && elegido ? (
          <>
            <View accessibilityRole="alert" className="rounded-boton bg-aviso-suave p-3 dark:bg-aviso-suave-oscuro">
              <Text className="font-nunito text-base text-texto dark:text-texto-oscuro">
                Se aplicó el {diaCorto(adelanto.fechaAplicacion)}: el intervalo mínimo es de {elegido.intervaloMinimoDias} días (RN-16).
              </Text>
            </View>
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
          <Boton texto="Registrar aplicación" icono="medkit-outline" variante="secundario" deshabilitado={!elegido} onPress={registrarAhora} />
        </FilaAcciones>
        <Nota>Los insumos del inventario se registran en el escritorio.</Nota>
      </Tarjeta>

      <Subtitulo punto="primario">Guardar y firmar</Subtitulo>
      <Tarjeta>
        {choques.length > 0 ? (
          <Casilla
            etiqueta="Confirmo la indicación pese a la alergia"
            marcada={datos.confirmaAlergia}
            onCambio={(m) => setDatos({ ...datos, confirmaAlergia: m })}
          >
            <Parrafo>El tratamiento o las indicaciones incluyen {choques.join(', ')}, registrado como alergia. Lo indico igual (RN-17).</Parrafo>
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
          <Boton texto="Guardar borrador" icono="save-outline" variante="secundario" onPress={guardarAhora} />
          <Boton texto="Firmar" icono="checkmark-done-outline" onPress={firmarAhora} />
        </FilaAcciones>
      </Tarjeta>

      <Subtitulo punto="suave">Cancelar sin atención</Subtitulo>
      <Tarjeta>
        <Nota>Solo si el paciente no se atendió. El turno queda cancelado y el borrador no se publica (P-RC-04).</Nota>
        <Campo etiqueta="Motivo" value={motivoCancelacion} maxLength={LARGOS.motivoCancelacion} onChangeText={setMotivoCancelacion} />
        {errorDe('cancelar')}
        <FilaAcciones>
          <Boton texto="Cancelar sin atención" icono="close-circle-outline" variante="terciarioPeligro" onPress={cancelarAhora} />
        </FilaAcciones>
      </Tarjeta>
    </Pantalla>
  );
}
