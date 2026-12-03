# Sesión 2026-12-03 (3) — Servicios anteriores del animal y consulta móvil (B-016)

Rama: `eric/sesion-2026-12-03-movil-b016`, desde `eric/sesion-2026-12-03-movil-b015`.

## Parte 1: servicios anteriores del animal (Veterinario y Recepción)

Pedido de Eric: al mirar un turno activo, saber si el animal ya tuvo ese servicio. Escritorio mostraba solo las últimas 3 consultas firmadas (fecha y diagnóstico), sin el servicio de cada una. Tampoco avisaba si el servicio se repetía.

**Clasificación:** requerimiento funcional. Precisa RF-VET-01 («detalle de cada paciente antes de atenderlo») y RF-REC-01, anotados con fecha en `MATRIZ_REQUISITOS.md`. Lo ven el Veterinario y Recepción (decisión de Eric). Son datos de agenda (fecha, servicio y profesional de los turnos Finalizados), no clínicos: no piden el motivo de P-RC-05.

### Qué se hizo
- **API** (autoridad de datos):
  - `GET /api/v1/recepcion/animales/{id}/servicios-anteriores?prestacionId=` (Recepción y Administrador) y `GET /api/v1/veterinario/animales/{id}/servicios-anteriores?prestacionId=` (Veterinario).
  - Devuelven hasta 20 servicios, del más reciente al más antiguo, y la última vez que el animal tuvo ese servicio, buscada en todos. Si el animal no existe, `404 ANIMAL_NO_ENCONTRADO`.
  - Archivos: `TurnoService.ServiciosAnterioresAsync`, `ITurnoRepository.ObtenerAnimalAsync` y `ObtenerFinalizadosDeAnimalAsync`, DTOs en `TurnoDtos.cs`. Documentado en `api/README.md`.
- **Escritorio** (sección A, en memoria):
  - `AgendaService.ServiciosAnteriores` y `UltimoDelMismoServicio`.
  - Componente nuevo `Components/ServiciosAnteriores.razor`. Muestra el aviso «Ya tuvo "Vacunación" el … (hace …) con …» y la lista; tiene un modo compacto para las filas de agenda.
  - Dónde aparece:
    - **Atención de la consulta**, en el recuadro Antecedentes, aunque falte el motivo de acceso: no es clínico.
    - **Historia clínica**, debajo del carné.
    - **Mi agenda** y **Agenda de Recepción**: la línea «Ya tuvo este servicio el …».
    - **Dar un turno en el mostrador**: al elegir el animal y el servicio, antes de registrar.
  - Demostración: tres turnos Finalizados pasados, que se cargan al final para no cambiar los números de los turnos de hoy:
    - Mishi, vacunación hace 330 días; hoy tiene vacunación, así que aparece el aviso;
    - Toby, vacunación hace 60 días;
    - Canela, consulta hace 30 días.
- **Móvil** (Veterinario, B-015):
  - en el detalle de turno, el aviso y la lista (hasta 5);
  - en la Agenda, la línea compacta;
  - en la demostración, la misma vacunación de Mishi hace 330 días.

### Pruebas
- API (`ApiTurnosTests`): 5 pruebas nuevas, que cubren el filtrado por estado y animal, el orden, la última vez, el tope de 20 con la búsqueda en todos, el 404 y los roles.
- Escritorio (`AgendaTests`): 3 pruebas nuevas, que cubren el filtrado y el orden, la exclusión del turno mirado y la demostración de Mishi.
- Probador de caja negra: `CajaNegra/ServiciosAnterioresCajaNegraTests.cs`, 29 pruebas escritas solo con la especificación:
  - 13 de escritorio;
  - 11 de la API;
  - 5 de permisos de los endpoints.
  - Ninguna contradice la implementación.
- Suite completa: 1215 de 1215. Escritorio compila sin advertencias nuevas; `tsc --noEmit` del móvil sin errores.

### Cómo probarlo (F5)
1. Recepción → Agenda: la fila de Mishi (vacunación de hoy) dice «Ya tuvo este servicio el …».
2. Recepción → «Dar un turno en el mostrador» → Ana → Mishi → Vacunación: aparece el aviso y la lista.
3. Ferreira → Mi agenda: la misma línea en Mishi. Llegada, «Iniciar atención» y, en Antecedentes, «Servicios anteriores».
4. Historia clínica de Toby: «Servicios anteriores» debajo del carné.
5. Móvil, como Ferreira: Agenda → turno de Mishi.

## Falta
- Escritorio y móvil todavía no consumen la API (sección C): el endpoint queda listo para el `XxxApiService`.
- B-016: consulta móvil (borrador, firma, enmiendas).
