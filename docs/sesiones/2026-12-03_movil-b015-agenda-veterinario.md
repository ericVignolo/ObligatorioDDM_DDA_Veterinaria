# Sesión 2026-12-03 (2) — Móvil: agenda y asistencias del Veterinario (B-015)

Rama: `eric/sesion-2026-12-03-movil-b015`, desde `eric/sesion-2026-12-03-movil-diseno-e` (commit `368dab4`).

## Antes de la tarea
- Se cerró el diseño E en Turnos, Animales, Avisos y carné (ver `2026-12-03_movil-diseno-e.md`).
- Git estaba trabado por dos bloqueos viejos (`.git/HEAD.lock` y `.git/objects/maintenance.lock`, de 40 minutos antes, sin ningún proceso de git activo; GitHub Desktop abierto). Eric autorizó borrarlos.

## Qué se hizo
Mismo comportamiento que `AgendaVeterinario.razor`, `Asistencias.razor`, `AsistenciaDetalle.razor` y `HistoriaClinica.razor` de Blazor, con datos de demostración.

- **Agenda** (`app/(tabs)/agenda.tsx`, RF-VET-01): solo los turnos del profesional que ingresó, con día elegible (flechas y «Volver a hoy»), aviso de pacientes en espera, atajo a las asistencias ofrecidas y secciones «Por atender» y «Terminados y cancelados».
- **Detalle de turno** (`app/agenda/[turnoId].tsx`): estado del turno y del consentimiento, servicio, paciente (señas y antecedentes), responsable con «Llamar» y «Ver historia clínica».
  - «Iniciar atención» aparece cuando el paciente está En espera. Se deshabilita si falta el consentimiento de una cirugía (RN-10).
  - La consulta llega en B-016: por ahora el botón avisa que se registra en el escritorio.
  - Demostración: «Marcar la llegada» hace lo que hace Recepción (Confirmado de hoy → En espera).
- **Historia del paciente** (`app/paciente/[animalId].tsx`, P-RC-05, RN-40): con turno, internación o asistencia activos se lee directamente; si no, pide el motivo del acceso (hasta 200 caracteres). Toda lectura queda registrada. Solo lectura; los adjuntos avisan que necesitan el acceso temporal de la API.
- **Asistencias** (`app/(tabs)/asistencias.tsx`, RF-VET-16): «Para vos» (ofrecidas a mí y aceptadas por mí) y «Cola de la clínica» por prioridad, solo para leer. Se actualiza cada 30 segundos y marca reevaluación pedida y próximo día de atención.
- **Detalle de asistencia** (`app/asistencias/[id].tsx`, RF-VET-17):
  - aceptar, o rechazar con motivo (hasta 200 caracteres) y confirmación;
  - pasar a En camino, En el lugar y En atención (la orientación no tiene traslado);
  - finalizar con el resultado (hasta 1000 caracteres);
  - confirmar o cambiar el nivel con motivo (RN-52);
  - datos de la solicitud con «Llamar al cliente», asignación e historial completo con autor.
  - Las coordenadas del celular solo las ve el veterinario que aceptó.
  - Demostración: «Ofrecérmela» hace lo que hace Recepción, solo si el veterinario atiende esa especie (RN-54).
- **Servicios**: solo se agregaron funciones, sin cambiar las existentes.
  - `asistenciaService`: `cola`, `deVeterinario`, `obtenerParaPersonal`, `eventosDe`, `tieneAsistenciaActiva`, `siguienteEstado`, `aceptar`, `rechazar`, `avanzar`, `finalizar`, `cambiarNivel` y `simularOferta`. Mismos textos y reglas que `AsistenciaService.cs`.
  - `agendaService`: `turnosDelDia`, `obtenerParaVeterinario`, `tieneTurnoActivo` y `simularLlegada`.
  - `animalService`: `obtenerParaPersonal`.
  - `historiaService`: `necesitaMotivo`, `registrarLectura` e `historiaParaVeterinario`.
  - `SolicitudAsistencia` suma `resultado`.

## Decisiones tomadas en la implementación (confirmar con Diego)
- **P-RC-05:** el móvil habilita la lectura sin motivo también con una internación o una asistencia activas, como dice P-RC-05. El escritorio (`ConsultaService.NecesitaMotivo`) hoy mira solo el turno activo.
- Finalizar una asistencia informa el cargo, pero en la demostración del móvil no se guarda: lo genera `CobroService` en el escritorio y la API en la sección C.
- El rojo de la demostración se escala a Recepción a los 10 minutos de abrir la app. Por eso existe «Ofrecérmela».

## Cómo probarlo
1. `cd mobile/Veterinaria.Movil` y `npx expo start -c`; abrir con Expo Go, modo claro y oscuro.
2. Ingresar como **Dra. Lucía Ferreira** (`ferreira@vitalia.uy`, `Vitalia2026!`). Un día de semana, la agenda de hoy muestra Toby y Mishi.
3. Abrir el turno de las 09:00 → «Marcar la llegada» → En espera → «Iniciar atención» (aviso de B-016). El de la castración (12:00) queda deshabilitado sin consentimiento.
4. «Ver historia clínica» desde un turno: entra directo. Para ver el **pedido de motivo** hace falta un animal sin nada activo, porque en la demostración los cuatro animales tienen turno, internación o asistencia:
   - con Ana, registrar un perro nuevo y pedir «Orientación y traslado» para él;
   - con Ferreira, «Ofrecérmela», aceptar, pasar a En atención y finalizar;
   - en esa asistencia cerrada, «Ver historia clínica» pide el motivo.
   - La sesión vive en memoria: no cierres la app entre cuentas, solo cerrá sesión.
5. **Asistencias** → la de Toby (perro, amarillo) → «Ofrecérmela» → «Aceptar» → «Pasar a…» hasta En atención → escribir el resultado → «Finalizar asistencia».
6. Otra solicitud: «Ofrecérmela» → «Rechazar» vacío (error) y con motivo → vuelve a «Pendiente de asignación».
7. «Confirmar o cambiar el nivel»: sin motivo (error); bajar de Amarillo a Verde con motivo; ver el evento en el historial.
8. Con la cuenta de Ana, en «Mis solicitudes», el seguimiento muestra lo que hizo el veterinario.

## Verificación
`tsc --noEmit` sin errores y `npx expo export --platform web` generó el paquete. No se probó en pantalla. No hay pruebas xUnit porque no se tocó el backend.

## Falta
- Probar en Expo Go y ajustar.
- B-016: consulta móvil (borrador, firma, enmiendas) para que «Iniciar atención» funcione.
- B-017: Avisos y Perfil del Veterinario.
- Alinear P-RC-05 en el escritorio si Diego confirma el criterio del móvil.
