# Sesión 2026-12-11 — Horario semanal e indicadores con la API (Diego, con Claude)

Rama `diego/sesion-2026-12-11-jornadas-indicadores` (sale del #59 y trae el último commit de `main`). PR #60, en borrador. **Mezclar antes el #58 y el #59.**

## Qué se hizo

Diego preguntó si convenía dejar en memoria lo que habíamos decidido el 2026-12-08. Como respuesta, se conectó todo antes de la entrega del 13/12:

- **Horario semanal (RF-ADM-04, Must).** Antes el Administrador lo veía, pero no lo podía cambiar.
  - API: `GET` y `PUT /api/v1/admin/profesionales/{id}/jornada`. El `PUT` reemplaza las franjas de la semana, de jornada y de descanso.
  - Valida el formato de las horas y que el fin sea posterior al inicio.
  - No acepta jornadas superpuestas en el mismo día, y cada descanso tiene que caer dentro de una jornada.
  - No guarda si algún turno activo, de ahora en adelante, queda fuera del horario nuevo o dentro de un descanso: devuelve 409 `TURNOS_FUERA_DE_JORNADA`, con la cantidad de turnos y la fecha del primero.
  - Queda en la auditoría como «Horario cambiado».
  - Blazor: `/panel/admin/horarios` muestra el horario que devuelve la API y lo edita por filas (día, tipo, desde, hasta). La fila nueva copia la anterior y pasa al día siguiente.
- **Indicadores (RF-ADM-07).** Antes salían de los datos de ejemplo en memoria.
  - API: `GET /api/v1/admin/indicadores?dia=&desde=&hasta=`, solo para el Administrador. Usa `IndicadoresService` e `IndicadoresRepository`, de solo lectura.
  - **Ocupación del día:** minutos de turnos activos o atendidos sobre los minutos de la jornada menos los descansos. En un feriado o una ausencia, los minutos de atención son 0.
  - **Ingresos por servicio:** lo cobrado en el período, sin los comprobantes anulados con nota de crédito.
  - **Ausencias del período:** porcentaje de ausentes sobre atendidos más ausentes.
  - **Rotación de stock:** consumo en consultas de los últimos 30 días y días de cobertura.
  - Si «desde» es posterior a «hasta», o el período pasa de un año, devuelve 400 `PERIODO_INVALIDO`.
  - Blazor: `/panel/admin/indicadores` le pide los datos a la API.
- **Arreglo:** `AdminHorarios` y `AdminPersonal` usaban la lista de profesionales en memoria; ahora la leen de la API.

## Archivos tocados

- API:
  - `DTOs/AdminDtos.cs` (`FranjaDto`, `JornadaReadDto`, `JornadaUpdateDto`) y `DTOs/IndicadoresDtos.cs`.
  - `IAdministracionRepository`/`AdministracionRepository` (`ObtenerProfesionalConFranjasAsync`, `ObtenerTurnosActivosDesdeAsync`) y `IAdministracionService`/`AdministracionService` (`JornadaAsync`, `GuardarJornadaAsync`).
  - `AdministracionController`, más `IIndicadoresRepository`, `IndicadoresRepository`, `IIndicadoresService`, `IndicadoresService`, `IndicadoresController` y `Program.cs`.
- Blazor: `Models/AdministracionApi.cs` (`FranjaApi`, `JornadaApi`, `FranjaEdicion`), `Models/Indicadores.cs` (`IndicadoresApi`), `AdministracionApiService`, `AdminHorarios.razor`, `AdminPersonal.razor` y `AdminIndicadores.razor`.
- Pruebas: `ApiAdministracionTests` (3 nuevas), `ApiIndicadoresTests` (7) y `BlazorApiTests` (3).

## Decisiones

- El horario se guarda entero, la semana completa, en una sola operación. Así no hay estados intermedios en los que la agenda quede inconsistente.
- La regla de los turnos activos es la misma que en las ausencias: primero se reprograman, después se cambia el horario.
- La ocupación cuenta los turnos finalizados, para que los días pasados muestren lo que se atendió.

## Cómo probarlo

1. En GitHub Desktop traé la rama `diego/sesion-2026-12-11-jornadas-indicadores` y arrancá la API y Blazor con F5.
2. Entrá con `admin@vitalia.uy` / `Vitalia2026!`.
3. Andá a `/panel/admin/horarios`.
   - Tocá **Editar horario** en un profesional que no tenga turnos reservados.
   - Agregá un **Descanso** el lunes de 11:00 a 11:30 y tocá **Guardar horario**. Tiene que aparecer en verde «Horario de … guardado».
   - En la tarjeta aparece «Lunes: 11:00 a 11:30 (descanso)».
4. Errores esperados:
   - Un descanso fuera de la jornada: «hay un descanso que no cae dentro de la jornada».
   - Dos jornadas que se pisan el mismo día: «hay franjas que se superponen».
   - Correr la jornada de un profesional que tiene un turno reservado, de modo que el turno quede afuera: «Hay 1 turno(s) activo(s) que quedarían fuera del horario nuevo…».
5. Como cliente, en **Reservar**, el lunes ya no se ofrece el horario de 11:00 de ese profesional.
6. En `/panel/admin/auditoria` aparece «Horario cambiado».
7. Andá a `/panel/admin/indicadores`: muestra la ocupación de hoy y los ingresos y ausencias de los últimos 30 días, con datos de la base.
   - Cobrá algo en Recepción y tocá **Actualizar**: el ingreso aparece en «Ingresos por servicio».
   - Poné «Período desde» posterior a «Hasta» y tocá **Actualizar**: sale un error en rojo.

## Qué falta

- El cliente **Mi cuenta** del móvil, en modo lectura, y la asistencia del móvil siguen en memoria.
- C-034 (sacar los botones de datos de ejemplo) y C-035 a C-041.
- Mezclar el #58, el #59 y el #60, en ese orden, después de probar con F5.
