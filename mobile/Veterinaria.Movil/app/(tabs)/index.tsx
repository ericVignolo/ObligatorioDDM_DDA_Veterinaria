import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Boton } from '../../components/Boton';
import { Fila } from '../../components/Fila';
import { Pantalla } from '../../components/Pantalla';
import { TarjetaPrestacion } from '../../components/TarjetaPrestacion';
import { Tarjeta } from '../../components/Tarjeta';
import { Nota, Parrafo, Subtitulo, Titulo } from '../../components/Textos';
import { useSesion } from '../../context/SesionContext';
import { llamar, obtenerClinica } from '../../services/clinicaService';
import { obtenerPublicas } from '../../services/prestacionService';
import { alertasDe, cargarAlertas } from '../../services/vacunaService';
import { useCatalogo } from '../../hooks/useCatalogo';
import { Esqueleto } from '../../components/Esqueleto';

// Inicio del Visitante y del Cliente (RF-VIS-01, RF-VIS-06). El Veterinario empieza en su agenda.
export default function Inicio() {
  const router = useRouter();
  const { usuario } = useSesion();
  const catalogo = useCatalogo();
  const clinica = obtenerClinica();
  const [, setAlertasLeidas] = useState(0);

  // C-033: las alertas sanitarias del cliente salen de la API.
  useFocusEffect(
    useCallback(() => {
      if (usuario?.rol === 'Cliente') void cargarAlertas().then(() => setAlertasLeidas((n) => n + 1));
    }, [usuario?.rol]),
  );

  if (usuario?.rol === 'Veterinario') return <Redirect href="/agenda" />;

  const destacados = obtenerPublicas().filter((p) => p.reservableEnLinea).slice(0, 3);
  const reservar = (id: number) =>
    usuario ? router.push({ pathname: '/servicios/[id]', params: { id: String(id) } }) : router.push({ pathname: '/ingresar', params: { servicio: String(id) } });

  return (
    <Pantalla>
      <View className="gap-1">
        <Titulo>{usuario ? `Hola, ${usuario.nombre.split(' ')[0]}` : `Bienvenido a ${clinica.nombre}`}</Titulo>
        <Parrafo suave>{usuario ? '¿Qué necesitás hoy?' : clinica.lema}</Parrafo>
      </View>

      {/* HU-VIS-06: la guardia siempre a un toque, sin sesión. */}
      <View className="gap-2 rounded-tarjeta bg-peligro-suave p-4 dark:bg-peligro-suave-oscuro">
        <Subtitulo>¿Es una urgencia?</Subtitulo>
        <Parrafo>Si tu animal está en peligro, llamá a la guardia: {clinica.telefonoGuardia}</Parrafo>
        <Boton texto="Llamar a la guardia" icono="call-outline" variante="peligro" onPress={() => llamar(clinica.telefonoGuardia)} />
        <Boton texto="Cómo saber si es urgente" variante="secundario" onPress={() => router.push('/urgencias?desde=inicio')} />
      </View>

      {usuario?.rol === 'Cliente' ? (
        <Tarjeta>
          <Fila icono="medkit-outline" texto="Pedir asistencia" detalle="Visita u orientación para tus animales" onPress={() => router.push('/asistencia/nueva')} />
          <Fila icono="list-outline" texto="Mis solicitudes" detalle="Nivel y estado" onPress={() => router.push('/asistencia')} />
        </Tarjeta>
      ) : null}

      {usuario?.rol === 'Cliente' && alertasDe(usuario.id).length > 0 ? (
        <Tarjeta onPress={() => router.push('/avisos')} etiqueta={`Alertas sanitarias: ${alertasDe(usuario.id).length}. Ver avisos`}>
          <Subtitulo>Alertas sanitarias ({alertasDe(usuario.id).length})</Subtitulo>
          <Parrafo>Hay refuerzos de vacunas o antiparasitarios vencidos o próximos. Tocá para verlos.</Parrafo>
        </Tarjeta>
      ) : null}

      {usuario ? (
        <Tarjeta>
          <Fila icono="paw-outline" texto="Mis animales" detalle="Fichas, historia y carnet" onPress={() => router.push('/animales')} />
          <Fila icono="calendar-outline" texto="Mis turnos" detalle="Próximos e historial" onPress={() => router.push('/turnos')} />
          <Fila icono="list-outline" texto="Servicios" detalle="Precios y reserva" onPress={() => router.push('/servicios')} />
        </Tarjeta>
      ) : (
        <Parrafo>{clinica.presentacion}</Parrafo>
      )}

      <Subtitulo punto="primario">Servicios destacados</Subtitulo>
      {!catalogo.listo && !catalogo.error ? <Esqueleto lineas={2} /> : null}
      {catalogo.error ? <Nota>{catalogo.error}</Nota> : null}
      {destacados.map((p) => (
        <TarjetaPrestacion
          key={p.id}
          prestacion={p}
          onVerDetalle={(id) => router.push({ pathname: '/servicios/[id]', params: { id: String(id) } })}
          onReservar={reservar}
        />
      ))}
      <Boton texto="Ver todos los servicios" variante="secundario" onPress={() => router.push('/servicios')} />

      <Tarjeta>
        <Fila icono="people-outline" texto="Profesionales" detalle="Especialidades y horarios" onPress={() => router.push('/profesionales')} />
        <Fila icono="business-outline" texto="La clínica" detalle={`${clinica.direccion}, ${clinica.ciudad}`} onPress={() => router.push('/clinica')} />
      </Tarjeta>

      <View className="gap-1">
        <Nota>{clinica.horario}</Nota>
        <View className="flex-row gap-4">
          <Fila icono="document-text-outline" texto="Privacidad" onPress={() => router.push({ pathname: '/legales/[codigo]', params: { codigo: 'privacidad' } })} />
          <Fila icono="document-text-outline" texto="Términos" onPress={() => router.push({ pathname: '/legales/[codigo]', params: { codigo: 'terminos' } })} />
        </View>
      </View>
    </Pantalla>
  );
}
