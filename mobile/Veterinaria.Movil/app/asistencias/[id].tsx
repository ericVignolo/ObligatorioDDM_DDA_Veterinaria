import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { FilaAcciones } from '../../components/FilaAcciones';
import { Insignia } from '../../components/Insignia';
import { NivelAsistencia } from '../../components/NivelAsistencia';
import { Opcion } from '../../components/Opcion';
import { Pantalla } from '../../components/Pantalla';
import { Tarjeta } from '../../components/Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from '../../components/Textos';
import { Vacio } from '../../components/Vacio';
import { useAviso } from '../../context/AvisoContext';
import { useSesion } from '../../context/SesionContext';
import { cuentasDemo } from '../../data/cuentasDemo';
import { obtenerParaPersonal as obtenerAnimal } from '../../services/animalService';
import {
  aceptar,
  avanzar,
  cambiarNivel,
  compartiendoUbicacion,
  estaActiva,
  eventosDe,
  finalizar,
  LARGO_RECHAZO,
  LARGO_RESULTADO,
  LARGOS,
  NIVELES,
  obtenerParaPersonal,
  pideReevaluacion,
  rechazar,
  siguienteEstado,
  simularOferta,
} from '../../services/asistenciaService';
import { llamar } from '../../services/clinicaService';
import { obtenerPorId as obtenerCuenta } from '../../services/cuentaService';
import { formatearPrecio } from '../../services/prestacionService';
import type { NivelUrgencia } from '../../types/Asistencia';
import type { Resultado } from '../../types/Cuenta';
import { diaCorto, hora } from '../../utils/fechas';

// Detalle de una asistencia para el Veterinario (B-015, RF-VET-16, RF-VET-17), como AsistenciaDetalle.razor:
// aceptar o rechazar con motivo, estados del traslado, finalizar con el resultado, confirmar o cambiar el nivel
// con motivo (RN-52) e historial completo. La estimación de llegada existe recién al aceptar (RN-53).
type Formulario = '' | 'rechazo' | 'resultado' | 'nivel';

export default function AsistenciaVeterinario() {
  const router = useRouter();
  const avisar = useAviso();
  const { usuario } = useSesion();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [, setVersion] = useState(0);
  const [rechazando, setRechazando] = useState(false);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [resultado, setResultado] = useState('');
  const [cambiandoNivel, setCambiandoNivel] = useState(false);
  const [nivel, setNivel] = useState<NivelUrgencia | ''>('');
  const [motivoNivel, setMotivoNivel] = useState('');
  // El error se muestra solo en el formulario que lo produjo.
  const [error, setErrorEn] = useState<{ campo: Formulario; texto: string }>({ campo: '', texto: '' });
  const setError = (texto: string, campo: Formulario = error.campo) => setErrorEn({ campo, texto });
  const errorDe = (campo: Formulario) => (error.campo === campo ? error.texto : '');
  const refrescar = () => setVersion((v) => v + 1);

  useFocusEffect(useCallback(() => refrescar(), []));

  const miId = usuario?.rol === 'Veterinario' ? usuario.id : null;
  const solicitud = miId === null ? undefined : obtenerParaPersonal(Number(id));

  if (miId === null || !solicitud) {
    return (
      <Pantalla>
        <Vacio icono="navigate-outline" titulo="Solicitud no disponible" texto="No encontramos esa solicitud." accion={{ texto: 'Volver a Asistencias', onPress: () => router.navigate('/asistencias') }} />
      </Pantalla>
    );
  }

  const activa = estaActiva(solicitud);
  const ofrecidaAMi = solicitud.estado === 'Ofrecida' && solicitud.ofrecidaA.includes(miId);
  const esMia = solicitud.veterinarioId === miId;
  const siguiente = esMia ? siguienteEstado(solicitud) : null;
  const animal = solicitud.animalId ? obtenerAnimal(solicitud.animalId) : undefined;
  const cliente = obtenerCuenta(solicitud.clienteId);
  const nombreDe = (personalId: number) => cuentasDemo.find((u) => u.id === personalId)?.nombre ?? `veterinario ${personalId}`;
  const dato = (etiqueta: string, valor: string) =>
    valor.trim() ? (
      <View className="gap-0.5">
        <Text className="font-nunito-semi text-sm text-texto-suave dark:text-texto-suave-oscuro">{etiqueta}</Text>
        <Parrafo>{valor}</Parrafo>
      </View>
    ) : null;

  // Muestra el resultado de una operación y, si salió bien, limpia el formulario que la pidió.
  const mostrar = (r: Resultado, campo: Formulario = '', limpiar?: () => void) => {
    avisar(r.mensaje, r.exito ? 'exito' : 'error');
    if (r.exito) {
      setError('');
      limpiar?.();
    } else {
      setError(r.mensaje, campo);
    }
    refrescar();
  };

  const confirmarRechazo = () => {
    if (!motivoRechazo.trim()) return setError('Escribí el motivo del rechazo.', 'rechazo');
    mostrar(rechazar(solicitud.id, motivoRechazo, usuario), 'rechazo', () => {
      setRechazando(false);
      setMotivoRechazo('');
    });
  };

  const guardarNivel = () => {
    if (!nivel || !motivoNivel.trim()) return setError('Elegí el nivel y escribí el motivo.', 'nivel');
    mostrar(cambiarNivel(solicitud.id, nivel, motivoNivel, usuario), 'nivel', () => {
      setCambiandoNivel(false);
      setNivel('');
      setMotivoNivel('');
    });
  };

  return (
    <Pantalla>
      <Titulo>Asistencia n.º {solicitud.id}</Titulo>

      <Tarjeta>
        <NivelAsistencia nivel={solicitud.nivel} />
        <Insignia texto={ofrecidaAMi ? 'Te la ofrecieron' : solicitud.estado} tipo={ofrecidaAMi ? 'aviso' : esMia && activa ? 'exito' : activa ? 'info' : 'neutro'} />
        {solicitud.estado === 'Requiere coordinación de Recepción' ? (
          <View accessibilityRole="alert" className="rounded-boton bg-peligro-suave p-3 dark:bg-peligro-suave-oscuro">
            <Text className="font-nunito text-base text-texto dark:text-texto-oscuro">
              <Text className="font-nunito-negrita">Requiere coordinación de Recepción: </Text>
              {solicitud.motivoCoordinacion}
            </Text>
          </View>
        ) : null}
        {pideReevaluacion(solicitud) ? <Nota>Pasaron 24 horas sin aceptar: se le preguntó al cliente si el estado se mantuvo o empeoró (RN-50).</Nota> : null}
        {esMia && solicitud.etaMinutos !== null && activa ? <Nota>Llegada estimada: {solicitud.etaMinutos} min (estimación, RN-53).</Nota> : null}
        {esMia && compartiendoUbicacion(solicitud) ? <Nota>Mientras estás En camino, el cliente ve tu ubicación hasta la llegada (RN-57).</Nota> : null}

        {/* Ofrecida a mí: aceptar o rechazar con motivo. */}
        {ofrecidaAMi && !rechazando ? (
          <FilaAcciones>
            <Boton texto="Rechazar" variante="terciarioPeligro" onPress={() => setRechazando(true)} />
            <Boton texto="Aceptar" icono="checkmark-outline" onPress={() => mostrar(aceptar(solicitud.id, usuario))} />
          </FilaAcciones>
        ) : null}
        {ofrecidaAMi && rechazando ? (
          <View className="gap-2 rounded-boton bg-superficie-2 p-3 dark:bg-superficie-2-oscuro">
            <Parrafo>¿Rechazar esta solicitud? Si nadie más la tiene, vuelve a Recepción.</Parrafo>
            <Campo
              etiqueta="Motivo del rechazo"
              value={motivoRechazo}
              onChangeText={(v) => {
                setMotivoRechazo(v);
                setError('');
              }}
              error={errorDe('rechazo')}
              maxLength={LARGO_RECHAZO}
            />
            <FilaAcciones>
              <Boton texto="No, volver" variante="terciario" onPress={() => setRechazando(false)} />
              <Boton texto="Sí, rechazar" variante="peligro" onPress={confirmarRechazo} />
            </FilaAcciones>
          </View>
        ) : null}

        {/* Aceptada por mí: estados del traslado y cierre con el resultado. */}
        {esMia && siguiente ? <Boton texto={`Pasar a «${siguiente}»`} icono="arrow-forward-outline" onPress={() => mostrar(avanzar(solicitud.id, usuario))} /> : null}
        {esMia && solicitud.estado === 'En atención' ? (
          <>
            <Campo
              etiqueta="Resultado de la atención"
              value={resultado}
              onChangeText={(v) => {
                setResultado(v);
                setError('');
              }}
              error={errorDe('resultado')}
              multiline
              maxLength={LARGO_RESULTADO}
            />
            <Boton
              texto="Finalizar asistencia"
              icono="checkmark-done-outline"
              onPress={() => (resultado.trim() ? mostrar(finalizar(solicitud.id, resultado, usuario), 'resultado', () => setResultado('')) : setError('Escribí el resultado de la atención.', 'resultado'))}
            />
          </>
        ) : null}
      </Tarjeta>

      {/* RN-52: cualquier veterinario confirma o cambia la clasificación, con motivo; puede bajarla. */}
      {activa ? (
        <Tarjeta>
          {!cambiandoNivel ? (
            <>
              <Subtitulo>Clasificación</Subtitulo>
              <Parrafo>Confirmá el nivel o cambialo, con motivo. Solo un veterinario puede bajarlo.</Parrafo>
              <FilaAcciones>
                <Boton texto="Confirmar o cambiar el nivel" icono="swap-vertical-outline" variante="secundario" onPress={() => setCambiandoNivel(true)} />
              </FilaAcciones>
            </>
          ) : (
            <>
              <Subtitulo>Confirmar o cambiar el nivel</Subtitulo>
              <View accessibilityRole="radiogroup" className="gap-2">
                {NIVELES.map((n) => (
                  <Opcion
                    key={n.nombre}
                    titulo={`${n.simbolo} ${n.nombre}${n.nombre === solicitud.nivel ? ' (actual)' : ''}`}
                    detalle={n.descripcion}
                    elegida={nivel === n.nombre}
                    onPress={() => {
                      setNivel(n.nombre);
                      setError('');
                    }}
                  />
                ))}
              </View>
              <Campo
                etiqueta="Motivo"
                value={motivoNivel}
                onChangeText={(v) => {
                  setMotivoNivel(v);
                  setError('');
                }}
                error={errorDe('nivel')}
                maxLength={LARGOS.motivo}
              />
              <FilaAcciones>
                <Boton texto="Cancelar" variante="terciario" onPress={() => setCambiandoNivel(false)} />
                <Boton texto="Guardar" icono="save-outline" onPress={guardarNivel} />
              </FilaAcciones>
            </>
          )}
        </Tarjeta>
      ) : null}

      {/* SOLO DEMOSTRACIÓN: en la versión final Recepción ofrece la solicitud desde el escritorio. */}
      {solicitud.estado === 'Pendiente de asignación' || solicitud.estado === 'Requiere coordinación de Recepción' ? (
        <Tarjeta>
          <Insignia texto="Demostración" tipo="aviso" />
          <Nota>Simula que Recepción te ofrece esta solicitud, para poder aceptarla o rechazarla.</Nota>
          <Boton texto="Ofrecérmela" icono="hand-right-outline" variante="secundario" onPress={() => mostrar(simularOferta(solicitud.id, usuario))} />
        </Tarjeta>
      ) : null}

      <Subtitulo punto="primario">Solicitud</Subtitulo>
      <Tarjeta>
        {dato('Cliente', `${cliente ? `${cliente.nombre} ${cliente.apellido}` : 'Cliente'} · ${solicitud.telefonoContacto}`)}
        <FilaAcciones>
          <Boton texto="Llamar al cliente" icono="call-outline" variante="secundario" onPress={() => llamar(solicitud.telefonoContacto)} />
        </FilaAcciones>
        {dato('Animal', `${animal?.nombre ?? 'Sin registrar'} · ${solicitud.especie}${solicitud.cantidad > 1 ? ` · ${solicitud.cantidad} afectados` : ''}`)}
        {dato('Síntomas', solicitud.sintomas)}
        {dato('Desde cuándo', solicitud.inicioSintomas)}
        {dato('Peso o tamaño', solicitud.pesoAproximado)}
        {dato('Riesgos', solicitud.riesgos)}
        {dato('Nivel que indicó el cliente', solicitud.nivelCliente)}
        {dato('Modalidad', solicitud.modalidad)}
        {solicitud.modalidad === 'Visita'
          ? dato('Destino', [solicitud.direccion, solicitud.referencias, solicitud.distanciaKm > 0 ? `${solicitud.distanciaKm} km` : ''].filter(Boolean).join(' · '))
          : null}
        {/* RNF-LEG-09: la ubicación consentida solo la ve quien aceptó, y se descarta al cerrar. */}
        {solicitud.ubicacionGps
          ? dato(
              'Ubicación del celular',
              solicitud.latitud === null || solicitud.longitud === null
                ? 'Ya descartada'
                : esMia
                  ? `${solicitud.latitud.toFixed(5)}, ${solicitud.longitud.toFixed(5)} (compartida para esta asistencia)`
                  : 'Compartida: la ve quien acepte',
            )
          : null}
        {dato('Costo informado', solicitud.modalidad === 'Visita' ? formatearPrecio(solicitud.costo) : 'Sin costo')}
        {dato('Recibida', `${diaCorto(solicitud.fechaCreacion)} a las ${hora(solicitud.fechaCreacion)} · ${solicitud.canal === 'App' ? 'por la app' : 'por teléfono'}`)}
        {animal ? (
          <FilaAcciones>
            <Boton
              texto="Ver historia clínica"
              icono="folder-open-outline"
              variante="terciario"
              onPress={() => router.push({ pathname: '/paciente/[animalId]', params: { animalId: String(animal.id) } })}
            />
          </FilaAcciones>
        ) : null}
      </Tarjeta>

      <Subtitulo punto="info">Asignación</Subtitulo>
      <Tarjeta>
        {solicitud.veterinarioId !== 0 ? (
          <Parrafo>
            Aceptó {esMia ? 'vos' : solicitud.veterinarioNombre}
            {solicitud.fechaAceptacion !== null ? ` el ${diaCorto(solicitud.fechaAceptacion)} a las ${hora(solicitud.fechaAceptacion)}` : ''}.
          </Parrafo>
        ) : solicitud.estado === 'Ofrecida' ? (
          <Parrafo>Ofrecida a: {solicitud.ofrecidaA.map(nombreDe).join(', ')}. Sin estimación de llegada hasta que alguien acepte.</Parrafo>
        ) : (
          <Parrafo>Sin veterinario todavía.</Parrafo>
        )}
        {dato('Resultado', solicitud.resultado)}
        {dato('Cierre', solicitud.motivoCierre)}
      </Tarjeta>

      <Subtitulo punto="suave">Historial</Subtitulo>
      <Tarjeta>
        {eventosDe(solicitud.id).map((e) => (
          <View key={e.id} className="gap-0.5 border-l-2 border-borde pl-3 dark:border-borde-oscuro">
            <Text className="font-nunito-semi text-sm text-texto dark:text-texto-oscuro">
              {e.tipo}
              {e.nivelNuevo ? ` (${e.nivelAnterior} → ${e.nivelNuevo})` : ''} · {diaCorto(e.fecha)} {hora(e.fecha)}
            </Text>
            <Text className="font-nunito text-sm text-texto-suave dark:text-texto-suave-oscuro">
              {e.autor}
              {e.texto ? `: ${e.texto}` : ''}
            </Text>
          </View>
        ))}
      </Tarjeta>
    </Pantalla>
  );
}
