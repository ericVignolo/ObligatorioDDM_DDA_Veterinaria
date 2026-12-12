# Guía de prueba: Blazor conectado a la API

Para probar con F5 antes de la entrega (13/12/2026). Los pasos van en orden, porque cada uno deja los datos que usa el siguiente. Si un paso falla, anotá el número y el mensaje exacto, y seguí con el bloque siguiente.

Ya probado (07/12): catálogo, registro, animales con foto, reserva y agenda de Recepción.

## 0. Preparación

1. En **GitHub Desktop**, elegí la rama `diego/sesion-2026-12-11-jornadas-indicadores` y tocá **Fetch origin** y después **Pull**. Esta rama trae todo lo del #58 y el #59.
2. Fijate que el servicio de **MySQL** esté encendido.
3. En Visual Studio, arrancá **Veterinaria.Api** y **Veterinaria.Blazor** juntos con F5 (como lo hiciste el 07/12).
4. Tené a mano el **celular**, con **Google Authenticator** o **Microsoft Authenticator** instalado (son gratis).
5. Todo el personal usa la contraseña `Vitalia2026!`: `admin@`, `recepcion@`, `ferreira@`, `silveira@` y `acosta@vitalia.uy`. Como cliente, usá el que registraste el 07/12, con su perro.
6. Para cambiar de usuario, tocá **Salir** arriba a la derecha.

## 1. Administrador: verificación en dos pasos (obligatoria)

1. Entrá en `/ingresar` con `admin@vitalia.uy`. Te lleva solo a **Verificación en dos pasos**.
2. Tocá **Empezar**. Aparece una clave en grupos de 4 letras.
3. En la app del celular: **+** → **Ingresar una clave de configuración** → nombre `VITALIA` → la clave → tipo «basada en el tiempo».
4. Escribí el código de 6 cifras de la app y tocá **Activar**. Tiene que salir en verde «Verificación en dos pasos activada».
5. Tocá **Ingresar**: correo y contraseña → te pide el código → el código actual de la app → entra al **Panel de Administrador**.
- Si dice que el código no coincide, poné la hora del celular en automático y probá con el código siguiente.
- De ahora en más, cada vez que entres como admin te pide el código de la app.

## 2. Administrador: horario (prepara el resto de la prueba)

Ferreira atiende de lunes a viernes de 9 a 14. Para poder atender hoy o mañana, le agregamos una franja.

1. Andá a `/panel/admin/horarios` y tocá **Editar horario** en «Dra. Lucía Ferreira».
2. Tocá **Agregar franja** y dejá la fila nueva así:
   - si probás **hoy viernes**: Viernes · Jornada · 18:00 a 23:00;
   - si probás **el sábado**: Sábado · Jornada · 09:00 a 13:00.
3. Tocá **Guardar horario**. Tiene que salir en verde «Horario de Dra. Lucía Ferreira guardado», y la tarjeta muestra la franja nueva.
4. Probá los errores (después tocá **Cancelar** para no guardarlos):
   - Agregá Martes · Descanso · 15:00 a 15:30 → **Guardar** → «hay un descanso que no cae dentro de la jornada».
   - Agregá Lunes · Jornada · 13:00 a 15:00 → **Guardar** → «hay franjas que se superponen».

## 3. Recepción: sobreturno y llegada

1. Entrá con `recepcion@vitalia.uy` y andá a `/panel/agenda`.
2. En **Dar un turno en el mostrador**, elegí:
   - Cliente: el tuyo; Animal: tu perro; Servicio: «Consulta clínica general»; Profesional: Ferreira; Día: hoy.
   - Marcá **Sobreturno**, poné una hora dentro de la franja nueva (por ejemplo, 10 minutos después de ahora) y escribí un motivo.
3. Tocá **Registrar sobreturno**. El turno aparece en la agenda con la etiqueta «Sobreturno».
4. En ese turno tocá **Llegó**. Pasa a «En espera».

## 4. Veterinario: consulta

1. Entrá con `ferreira@vitalia.uy` y andá a `/panel/mi-agenda`.
2. En el turno en espera tocá **Iniciar atención**.
3. Completá los campos con «*», como el motivo y el diagnóstico, y si querés el peso y la temperatura. Tocá **Guardar borrador**.
4. Tocá **Revisar y firmar** y después **Firmar consulta**. Queda firmada y ya no se puede editar.
5. Tocá **Historia** (o **Ver en la historia**): aparece la consulta firmada.

## 5. Recepción: cobro y comprobante

1. Como `recepcion@vitalia.uy`, andá a `/panel/cobros`.
2. En **Cargos** aparece la consulta. Tocá **Cobrar**, elegí el medio (efectivo) y tocá **Registrar cobro y emitir comprobante**.
3. En **Comprobantes** tocá **Ver** → **Enviar al cliente**. Tiene que confirmar el envío.

## 6. Cliente: lo que ve

1. Entrá con tu cliente y andá a **Mis animales** → tu perro → **Historia**: está la consulta firmada.
2. En `/cuenta` (Mi cuenta) aparecen el cargo y el pago. En las comunicaciones están el resumen y el comprobante.
3. En Mi cuenta, cambiá el **teléfono** y tocá **Guardar**. Recargá la página con F5: el cambio sigue ahí.
4. Cambiá la **contraseña**: te cierra la sesión. Volvé a entrar con la nueva.

## 7. Castración: seña y consentimiento

1. Como cliente, andá a **Reservar** → «Castración» → tu perro → Ferreira → un día y horario libres (por ejemplo, el lunes) → confirmá.
2. En `/turnos` el turno queda **«Pendiente de seña»**, con el botón **Leer y firmar el consentimiento**.
3. Tocá **Leer y firmar el consentimiento** → **Firmar consentimiento**.
4. Como `recepcion@`, andá a `/panel/cobros` → la seña → **Cobrar**. El turno pasa a **Confirmado**.

## 8. Internación

1. Como `recepcion@`, andá a `/panel/internacion` → **Nueva admisión**: tu perro, motivo y teléfono → **Admitir**.
2. Como `ferreira@`, en la misma pantalla abrí la internación → **Ingreso clínico**: elegí un box y el plan terapéutico → **Internar**.
3. Agregá una novedad con **Visible para el responsable** marcado → **Registrar**.
4. Como cliente, en la ficha de tu perro se ve la internación con esa novedad.
5. Como `ferreira@` → **Alta**: evolución final e indicaciones → **Dar el alta**. Pasa a **Altas recientes**.

## 9. Asistencia a domicilio

1. Como `recepcion@`, andá a `/panel/asistencia`. Arriba dice «Cobertura 30 km…».
2. En **Registrar solicitud por teléfono** elegí cliente, animal, gravedad **Amarillo** y modalidad **Visita**, con 10 km y los síntomas.
   - El costo estimado tiene que decir **$ 1.900** (1.500 + 10 × 40).
   - Tocá **Registrar solicitud**.
   - Después de las 19 h (o el sábado después de las 13), la solicitud dice que queda para el próximo día de atención. Es correcto: lo que no es rojo fuera de hora se atiende al día siguiente. Igual se puede ofrecer.
3. Abrí la solicitud → **Ofrecer a un veterinario elegible** → Ferreira → **Ofrecer**. Ferreira tiene que estar dentro de su horario.
4. Como `ferreira@`, en `/panel/asistencia` («Para vos»): abrila → **Aceptar** → **Pasar a «…»** (en camino, en el lugar) → **Finalizar asistencia** con el resultado.
5. Como `recepcion@`, la solicitud cerrada aparece en **Cerradas recientes**.

## 10. Comunicaciones

1. Como `recepcion@`, andá a `/panel/comunicaciones`: en la bandeja de salida están los envíos de los pasos anteriores.
2. Procesá la cola y mandá un **aviso** con título y texto.
3. Como cliente, en Mi cuenta → comunicaciones aparece el aviso. Marcalo como leído y cambiá una preferencia.

## 11. Administrador: el resto de las pantallas

Entrá con `admin@` y el código de la app.

1. **Cobros** (`/panel/cobros`): en el comprobante del paso 5 → **Anular** → motivo → **Emitir nota de crédito**. Aparece en **Notas de crédito**.
2. **Servicios** (`/panel/admin/servicios`):
   - Castración → **Precio** → `5000` desde mañana → **Programar precio**.
   - **Nuevo servicio** «Control geriátrico», $ 1500, 30 min → **Guardar**.
3. **Usuarios** (`/panel/admin/personal`):
   - Creá `prueba@vitalia.uy` con apellido, contraseña `Prueba2026!` y rol Recepción.
   - Después **Bloquear**: pasa a «Bloqueada».
4. **Horarios** (`/panel/admin/horarios`): una ausencia de Acosta para un sábado → **Agregar** → **Quitar**. Un feriado futuro → **Agregar feriado** → **Quitar**.
5. **Parámetros** (`/panel/admin/parametros`):
   - Porcentaje de seña en `40` → **Guardar** (verde). Con `5` → error.
   - Tarifa base de asistencia en `2000` → **Guardar**. Volvé a ponerla en `1500`.
6. **Inventario** (`/panel/inventario`):
   - **Compra**: un artículo, un lote y un vencimiento futuro, cantidad 10 → «Lote … ingresado».
   - **Ajuste** de −1000 → error de stock.
   - Como `ferreira@`, la misma pantalla muestra solo los insumos disponibles.
7. **Indicadores** (`/panel/admin/indicadores`): la ocupación de hoy refleja el sobreturno del paso 3, y los ingresos, el cobro del paso 5. Poné «desde» después de «hasta» → error.
8. **Auditoría** (`/panel/admin/auditoria`): aparecen «Horario cambiado», el cambio de parámetros, la nota de crédito, etc.
9. **Derechos**:
   - Como cliente, en Mi cuenta → «Mis datos personales» → **Preparar mis datos** → **Descargar archivo**. Pedí la eliminación.
   - Como admin, en `/panel/admin/derechos`, escribí un motivo y tocá **Rechazar**. **No toques «Aprobar y anonimizar»**: borra los datos del cliente.

## 12. Dejar todo como estaba

1. Como admin, en `/panel/admin/horarios` → Ferreira → **Editar horario**: quitá la franja que agregaste en el paso 2 → **Guardar horario**. Si dice que hay turnos que quedarían afuera, cancelá o reprogramá esos turnos primero.
2. Volvé a poner el porcentaje de seña en `30`.

## Si algo falla

- «No pudimos conectar con el servidor»: la API no está corriendo. Arrancala con F5.
- Un error en rojo con un mensaje en español: es una regla de la API. Fijate si es lo esperado según esta guía.
- Una pantalla en blanco o el mensaje «An unhandled error has occurred»: anotá el número de paso y copiá lo que dice la ventana de salida de Visual Studio.
