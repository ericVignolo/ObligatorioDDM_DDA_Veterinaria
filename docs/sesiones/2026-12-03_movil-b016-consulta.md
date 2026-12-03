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

## Parte 2: B-016, consulta del Veterinario en el móvil

**Alcance (decisión de Eric):** consulta más vacunas. Los insumos de inventario se siguen registrando en escritorio. El mapa móvil no incluye la internación para el Veterinario.

### Qué se hizo
Las reglas son las mismas que `ConsultaService` y `VacunaService` de Blazor.
- `services/consultaService.ts` (nuevo):
  - `iniciar`: el turno tiene que ser propio y estar En espera; RN-10 exige el consentimiento firmado. Si la consulta ya existe, la retoma.
  - `guardar`: el borrador se guarda incompleto. Valida largos y rangos de signos vitales y usa una versión para no pisar cambios (RNF-CON-03).
  - `firmar`: pide la contraseña y la matrícula vigente (RN-13), el motivo y el diagnóstico, y la confirmación de alergia (RN-17). Valida todo antes de cambiar nada. Después finaliza el turno y pasa la consulta a la historia, donde la ven el Veterinario y el Cliente.
  - `cancelarSinAtencion` (P-RC-04): pide un motivo y se rechaza si hay vacunas registradas.
  - `enmendar` (RN-12): solo el autor, con contraseña.
  - `registrarVacuna` y `quitarVacuna`: rechaza un producto que no corresponde a la especie o que ya se registró. RN-16 pide una justificación de al menos 10 caracteres si la dosis se adelanta.
- `app/consulta/[turnoId].tsx` (nuevo):
  - secciones: Motivo y examen, Signos vitales, Diagnóstico y tratamiento, Vacunas y antiparasitarios, Guardar y firmar, Cancelar sin atención;
  - firmada, muestra el registro y el formulario de enmienda.
- Detalle de turno: «Iniciar atención», «Continuar consulta» y «Ver consulta» abren la consulta. Ya no aparece el aviso «llega en B-016».
- Agenda: aviso de consultas abiertas (P-RC-04), como en escritorio.
- Datos:
  - el catálogo sanitario suma `intervaloMinimoDias` (los mismos valores que Blazor);
  - las consultas de demostración tienen `autorId`;
  - el carné cuenta solo aplicaciones anteriores al sistema o de consultas firmadas, igual que Blazor.

### Pruebas
- `tsc --noEmit` sin errores y `expo export --platform web` correcto.
- El móvil no tiene ejecutor de pruebas (agregarlo es instalar dependencias). Las mismas reglas ya están cubiertas en xUnit del lado de Blazor.

### Cómo probarlo (Expo)
1. Ingresar como `ferreira@vitalia.uy` / `Vitalia2026!`. En la Agenda, tocar un turno Confirmado de hoy, «Marcar la llegada» y después «Iniciar atención».
2. Escribir una temperatura de 50 y ver el error; «Guardar borrador» lo rechaza.
3. Con Mishi: elegir la vacuna triple felina, que se aplicó hace 200 días. Pide justificación (RN-16); registrarla con una justificación.
4. Escribir «penicilina» en Alergias y en Tratamiento. Firmar pide la confirmación.
5. Firmar con una contraseña incorrecta y después con la correcta. El turno queda Finalizado y la consulta aparece en la historia; también la ve Ana desde su cuenta. La vacuna aparece en el carné.
6. «Ver consulta» → enmendar con la contraseña. La enmienda aparece debajo y el original no cambia.
7. Iniciar otro turno, registrar una vacuna e intentar «Cancelar sin atención»: se rechaza hasta quitarla.

## Falta
- Escritorio y móvil todavía no consumen la API (sección C). El endpoint de servicios anteriores queda listo para el `XxxApiService`.
- Consulta móvil sin adjuntos ni insumos (escritorio).
- El cargo y el resumen al cliente al firmar en el móvil los genera la API en la sección C; en la demostración del móvil no se crean.
- Diego: confirmar el criterio de P-RC-05 (escritorio mira solo el turno; el móvil también la internación y la asistencia) y los endpoints nuevos.
- B-017: avisos del Veterinario.
