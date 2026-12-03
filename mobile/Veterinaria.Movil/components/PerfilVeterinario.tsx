import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import { textoPantallaBloqueada } from '../services/notificacionService';
import { describirJornada, diasDeMatricula, fichaPrivada, obtenerPorId } from '../services/profesionalService';
import type { Usuario } from '../types/Usuario';
import { diaCorto } from '../utils/fechas';
import { Boton } from './Boton';
import { FilaAcciones } from './FilaAcciones';
import { Insignia } from './Insignia';
import { Tarjeta } from './Tarjeta';
import { Nota, Parrafo, Subtitulo } from './Textos';

// Avisar la renovación de la matrícula con tiempo (RN-13: vencida, no se firma).
const DIAS_AVISO_MATRICULA = 60;

type EstadoPermiso = 'consultando' | 'permitido' | 'sin-pedir' | 'negado' | 'negado-definitivo';

// Perfil del Veterinario (B-017, precisión de RF-VET-16 del 2026-12-03): su ficha en lectura (la cambia el Administrador
// en el escritorio) y el estado de los permisos del teléfono, con qué pasa si no los da (RN-57, RNF-DIS-05).
export function PerfilVeterinario({ usuario }: { usuario: Usuario }) {
  const profesional = usuario.profesionalId === undefined ? undefined : obtenerPorId(usuario.profesionalId);
  const ficha = usuario.profesionalId === undefined ? undefined : fichaPrivada(usuario.profesionalId);
  const dias = usuario.profesionalId === undefined ? -1 : diasDeMatricula(usuario.profesionalId);
  const [ubicacion, setUbicacion] = useState<EstadoPermiso>('consultando');

  const leerPermiso = (p: Location.LocationPermissionResponse) =>
    setUbicacion(p.granted ? 'permitido' : p.status === 'undetermined' ? 'sin-pedir' : p.canAskAgain ? 'negado' : 'negado-definitivo');

  useEffect(() => {
    Location.getForegroundPermissionsAsync()
      .then(leerPermiso)
      .catch(() => setUbicacion('sin-pedir'));
  }, []);

  const pedirUbicacion = async () => {
    try {
      leerPermiso(await Location.requestForegroundPermissionsAsync());
    } catch {
      setUbicacion('negado');
    }
  };

  const dato = (etiqueta: string, valor: string) => (
    <View className="gap-0.5">
      <Text className="font-nunito-semi text-sm text-texto-suave dark:text-texto-suave-oscuro">{etiqueta}</Text>
      <Parrafo>{valor}</Parrafo>
    </View>
  );

  return (
    <>
      <Subtitulo punto="primario">Mi ficha profesional</Subtitulo>
      <Tarjeta>
        {ficha ? (
          <View className="gap-1">
            {dato('Matrícula', ficha.matricula)}
            <View className="flex-row flex-wrap items-center gap-2">
              <Parrafo suave>Vigente hasta el {diaCorto(ficha.vigenteHasta)}</Parrafo>
              {dias < 0 ? (
                <Insignia texto="Vencida: no podés firmar" tipo="peligro" />
              ) : dias <= DIAS_AVISO_MATRICULA ? (
                <Insignia texto={`Vence en ${dias} días`} tipo="aviso" />
              ) : (
                <Insignia texto="Vigente" tipo="exito" />
              )}
            </View>
          </View>
        ) : null}
        {profesional ? (
          <>
            {dato('Especialidad', profesional.especialidad)}
            {dato('Especies que atendés', profesional.especies.join(', '))}
            {dato('Jornada', describirJornada(profesional).join('\n'))}
          </>
        ) : null}
        <Nota>Estos datos los cambia el Administrador desde el escritorio. Si algo no está bien, avisale.</Nota>
      </Tarjeta>

      <Subtitulo punto="info">Permisos del teléfono</Subtitulo>
      <Tarjeta>
        <View className="gap-1">
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            <Text className="font-nunito-negrita text-base text-texto dark:text-texto-oscuro">Ubicación</Text>
            <Insignia
              texto={
                ubicacion === 'permitido' ? 'Permitida' : ubicacion === 'consultando' ? 'Consultando…' : ubicacion === 'sin-pedir' ? 'Sin pedir' : 'Negada'
              }
              tipo={ubicacion === 'permitido' ? 'exito' : ubicacion === 'sin-pedir' || ubicacion === 'consultando' ? 'neutro' : 'aviso'}
            />
          </View>
          <Nota>
            Se usa solo mientras vas en camino a una asistencia aceptada, para que el responsable vea dónde estás (RN-57). Sin permiso, la asistencia
            sigue: el responsable ve el estado y la dirección, y puede llamarte.
          </Nota>
          {ubicacion === 'sin-pedir' || ubicacion === 'negado' ? (
            <FilaAcciones>
              <Boton texto="Permitir ubicación" icono="navigate-outline" variante="secundario" onPress={pedirUbicacion} />
            </FilaAcciones>
          ) : null}
          {ubicacion === 'negado-definitivo' && Platform.OS !== 'web' ? (
            <FilaAcciones>
              <Boton texto="Abrir ajustes" icono="settings-outline" variante="terciario" onPress={() => Linking.openSettings()} />
            </FilaAcciones>
          ) : null}
        </View>

        <View className="gap-1">
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            <Text className="font-nunito-negrita text-base text-texto dark:text-texto-oscuro">Notificaciones</Text>
            <Insignia texto="Con la API" tipo="neutro" />
          </View>
          <Nota>
            Las notificaciones del teléfono llegan cuando la app se conecta a la API de la clínica. Mientras tanto, y también si las negás, todos los avisos
            están en la pestaña Avisos.
          </Nota>
          {/* PM-03: en la pantalla bloqueada solo se ve el tipo. */}
          <Nota>En la pantalla bloqueada solo se ve el tipo, por ejemplo «{textoPantallaBloqueada('Paciente en espera').cuerpo}», sin nombres ni datos clínicos.</Nota>
        </View>
      </Tarjeta>
    </>
  );
}
