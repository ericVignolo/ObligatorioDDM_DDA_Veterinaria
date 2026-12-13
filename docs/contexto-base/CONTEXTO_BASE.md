# Contexto base — Sistema de gestión veterinaria

Actualizado: 2026-10-29

Este documento consolida el contexto recuperado del proyecto de ChatGPT `ObligatorioDDM_DDA`. Es la referencia operativa para continuar el trabajo en la carpeta local `ObligatorioVeterinaria`.

## 1. Objetivo del proyecto

Construir un sistema de gestión veterinaria con dos clientes que comparten una única API y las mismas reglas de negocio:

- Una interfaz principal para computadora desarrollada con Blazor/C#.
- Una aplicación móvil desarrollada con React Native.
- Una API ASP.NET Core en C# como autoridad del sistema.
- Diseño previo de la experiencia móvil en OpenPencil (antes Figma; DT-DIS-03).

El flujo general mencionado en los planes es:

`agendar → atender → registrar → notificar`

## 2. Estado actual

- No se ha creado todavía la solución .NET, la aplicación React Native ni el archivo de Figma.
- El diseño visual definitivo de cada pantalla espera a que su recorrido tenga comportamiento y decisiones cerradas (DT-ORG-03).
- El documento original `docs/fuentes/Analisis_Clinica_Veterinaria.docx` ya fue revisado e incorporado al contexto.
- La especificación contiene 62 RF, 42 RN y 55 RNF recuperados del documento original, más 12 RF, 17 RN y 10 RNF complementarios incorporados; su texto canónico está en `MATRIZ_REQUISITOS.md`.
- Los requisitos adicionales de privacidad, consentimiento, accesibilidad, terceros, derechos de autor y publicación fueron incorporados desde `Implementacion_Politicas.txt`.
- El plan de implementación visual, las alternativas evaluadas y la decisión inicial de diseño móvil están documentados en `Diseño.md`.
- Se incorporó la primera especificación funcional de alertas y asistencia, con cuatro niveles, prioridad, reevaluación, GPS, asignación, seguimiento, costos y atención de animales de cualquier especie. Permanecen abiertos sus parámetros operativos y las alertas sanitarias. El registro de Cliente quedó especificado el 2026-10-29.
- El 2026-10-02 se confirmó un equipo de dos integrantes, con apoyo de Codex. No hay fecha límite real establecida; las diez semanas del plan original son una referencia histórica, no un plazo comprometido. La dedicación efectiva se estimará por hito.
- El 2026-10-29 Diego cerró las decisiones del primer recorrido (catálogo, registro, reserva y consulta) y definió un plan B de alcance (`../analisis/PLAN_B_ALCANCE.md`). El tablero está en `../analisis/DECISIONES_PARA_DESARROLLO.md`. El frente inmediato es empezar la sección A en `desktop`.
- Repositorio indicado por el usuario: https://github.com/ericVignolo/ObligatorioDDM_DDA_Veterinaria (coincide con el remoto `origin` local). Al compartirlo inicialmente como referencia no se había solicitado publicación.
- El 2026-10-09 Eric delegó en Diego las decisiones aún abiertas del proyecto y pidió subir la documentación al repositorio. Las decisiones ya confirmadas por Eric se conservan; Diego registrará las restantes con fecha, justificación e impacto antes de implementar el módulo afectado. Eric y Codex mantendrán y revisarán la documentación.
- El 2026-10-09 Eric pidió separar una rama `desktop` y trabajar primero en la experiencia de escritorio. La API queda para una etapa posterior de integración; la arquitectura final de una única API no cambia. Hasta entonces, cualquier recorrido interactivo de Blazor será un prototipo con datos de demostración, no una implementación productiva de persistencia, permisos o reglas críticas.
- **DT-ORG-02 — Secuencia de trabajo y ramas** *(ramas reemplazadas por DT-ORG-09 el 2026-11-11)* (Eric, 2026-10-20; flujo cerrado por Diego el 2026-10-29, G-011):** la construcción se organiza en secciones acumulativas: A — escritorio, B — móvil, C — API e integración. Ramas: `desktop-mobile` se crea desde `desktop` cuando A esté aprobada, y `desktop-mobile-api` desde `desktop-mobile` cuando B esté aprobada. Al aprobar cada sección se hace merge a `main` por PR. El trabajo diario va en ramas cortas (`<nombre>/<tarea>`) con PR contra la rama de la sección. `feature/escritorio-api` queda congelada como antecedente y ya está contenida en `desktop`. Al final hay una sola API compartida (ver Principios vigentes). Plan detallado: `../analisis/PLAN_TAREAS_PROYECTO.md`.
- **DT-ORG-03 — Puerta H0 por recorrido (Diego, 2026-10-29):** la puerta H0 ya no exige cerrar todas las decisiones del proyecto antes de escribir código. Cada recorrido puede programarse cuando sus propias decisiones, estados y pseudocódigo están cerrados. El primer recorrido (catálogo → registro → reserva → consulta) ya cumple esa condición. Cobro, internación, vacunas, alertas sanitarias y asistencia cierran sus decisiones antes de su propia implementación. Motivo: la regla anterior frenaba todo el proyecto por decisiones de módulos que se construyen meses después.
- **DT-ORG-04 — Fase de construcción (Eric, 2026-10-31):** el proyecto deja la etapa de especificación y pasa a construcción, sección A. La documentación se actualiza o se crea a medida que se desarrolla. Las decisiones de cobro, internación, avisos de refuerzo, parámetros de asistencia, proveedores, identidad ficticia de la clínica, conservación y microchip están en `../analisis/DECISIONES_ERIC_2026-10-31.md`. Base de datos, versiones de MySQL y Plan B quedan delegados en Diego.
- **DT-ORG-05 — Responsables y merge (Eric, 2026-11-03):** Diego y Eric tienen la misma autoridad sobre el proyecto. Ninguno necesita autorización del otro para tareas normales de desarrollo. Quien hace una tarea la prueba y mezcla su propio PR a la rama de la sección; el otro puede revisarlo después. Modifica la revisión previa obligatoria de DT-ORG-02; el resto de DT-ORG-02 (secciones, ramas encadenadas, ramas cortas con PR) sigue vigente. Reglas completas en `AGENTS.md`, «Responsables y autorizaciones».
- **Integración anticipada a `main` (Eric, 2026-11-03):** `desktop` se mezcló a `main` antes de aprobar la sección A, para que GitHub muestre el código real (C#/Blazor) en la rama principal. `main` se seguirá actualizando desde `desktop` en hitos estables; la aprobación formal de la sección A y la creación de `desktop-mobile` no cambian (DT-ORG-02). Se borraron las ramas ya integradas y `feature/escritorio-api`, cuyo contenido está en `desktop`.
- **DT-ORG-06 — Una rama por sesión (Eric, 2026-11-04):** en lugar de una rama por tarea, cada sesión de trabajo usa una rama `<nombre>/sesion-AAAA-MM-DD` desde la rama de la sección y un solo PR al final. Motivo: menos pasos en GitHub Desktop, manteniendo `desktop` protegida del código sin probar. `main` se actualiza desde `desktop` en cada hito estable.
- **DT-ORG-07 — Fecha de entrega (Eric, 2026-11-09; cambió el 2026-11-16):** el obligatorio se entrega el **domingo 13 de diciembre de 2026** (antes, jueves 4 de diciembre; desde el 16/11 quedan 27 días). La medición del Plan B de abajo se hizo con la fecha anterior y no se recalcula: Eric y Diego deciden si la vuelven a medir. Tiempo disponible para el disparador del Plan B: 36 días desde la creación del proyecto Blazor (29/10) o 34 desde la fase de construcción (31/10). El primer recorrido (catálogo → registro → reserva) se cerró el 05/11: 7 días (19 %) o 5 días (15 %). La aplicación de R1 y R2 la decide Diego, responsable del Plan B. Diego se encarga además de crear la base de datos.
- **DT-ORG-08 — Sección C en paralelo (Diego, 2026-11-10):** con la entrega fijada (DT-ORG-07), la API y la base empiezan ya en `api/`, en paralelo con el resto de la sección A, sin esperar a que se aprueben A y B. El código de la API vive en `api/` de la rama `desarrollo` (antes `desktop`, DT-ORG-09); los clientes siguen con datos de demostración hasta conectarse. La secuencia de ramas de DT-ORG-02 (`desktop-mobile`, `desktop-mobile-api`) fue reemplazada por DT-ORG-09.
- **DT-API-01 — Un solo proyecto de API (Diego, 2026-11-10):** la API es un único proyecto `api/Veterinaria.Api` con carpetas `Models/`, `Data/` (`AppDbContext`), `Controllers/`, `Services/`, `Repositories/` y `DTOs/`, siguiendo el estilo del profesor. Reemplaza la propuesta de cinco proyectos (Api, Application, Domain, Infrastructure, Contracts). Las capas se mantienen como carpetas: Controller → Service → Repository → `AppDbContext`. Los modelos se copian en el proyecto Blazor (sin un proyecto de contratos compartido).
- **DT-ORG-09 — Rama `desarrollo` integrada (Eric, 2026-11-11):** reemplaza las ramas encadenadas de DT-ORG-02. `desktop` se renombra `desarrollo` y es la única rama de trabajo: ahí conviven escritorio (`desktop/`), API (`api/`) y móvil (`mobile/`), cada uno en su carpeta y ejecutable por separado. No se crean `desktop-mobile` ni `desktop-mobile-api`. Se mantiene: una rama corta por sesión con un PR contra `desarrollo` (DT-ORG-06), `main` solo para versiones estables y la regla de quién prueba y mezcla (DT-ORG-05). Para versionar cada aplicación por separado se usan etiquetas (`desktop-vX.Y`, `api-vX.Y`, `mobile-vX.Y`). Las secciones A, B y C siguen siendo el orden de trabajo y de aprobación, pero ya no son ramas. Motivo: las tres aplicaciones comparten documentación, cerebro y contrato de la API; con ramas separadas cada cambio del contrato había que copiarlo a mano entre ramas.
- **DT-ALC-01 — Sin venta de productos ni comercio electrónico (Eric, 2026-11-11, decisión de alcance):** el sistema no vende productos al público ni tiene tienda, carrito o envíos. El inventario es **solo de material de trabajo** de la clínica (vacunas, antiparasitarios, jeringas, gasas, guantes y demás insumos): se compra, se controla y se consume en la atención. El comercio electrónico se podría agregar en una versión con más tiempo, pero se consideró innecesario para un sistema de gestión veterinaria y se prioriza terminar lo que usan profesionales y clientes. Consecuencias: RN-29 y RN-30 dejan de mencionar la venta (`MATRIZ_REQUISITOS.md`), A-023 cobra solo prestaciones y no hay movimiento de stock «Venta». No había RNF propios de la venta que eliminar. El cobro de prestaciones (y la decisión pendiente sobre pago en línea con Mercado Pago, RF-CLI-12) no cambia con esta decisión.
- **DT-ALC-02 — Cobro solo presencial, sin pasarela de pago (Eric, 2026-11-16, decisión de alcance):** con el tiempo que queda hasta la entrega (DT-ORG-07) no se integra Mercado Pago ni ninguna pasarela. El cliente paga **en Recepción** (efectivo, débito, crédito o transferencia) y Recepción registra el cobro y emite el comprobante interno (RF-REC-05). Reemplaza el «pagar en línea o en Recepción» y el acuerdo pendiente con el profesor de `DECISIONES_ERIC_2026-10-31.md`. RF-CLI-12 queda reducido a **consultar** cargos, saldo y comprobantes; no incluye abonar en línea. Un cobro puede ser parcial; solo el Administrador anula un comprobante, con nota de crédito y motivo (RN-34). Detalle en `../analisis/ESPECIFICACION_COBRO.md`.
- **DT-DIS-01 — Sistema de diseño: Opción A (Eric, 2026-11-23; decisión que estaba delegada en Diego):** VITALIA usa la **Opción A** de `design/vitalia/` en escritorio y móvil. La Opción B queda descartada. Impacto: la app móvil ya la tiene activa (`OPCION_ACTIVA = 'a'` en `mobile/Veterinaria.Movil/tema/paleta.js`); A-032 aplica los tokens, componentes y fuentes de la Opción A a Blazor. Mientras tanto, Blazor sigue con Bootstrap.
- **DT-DIS-02 — Diseño definitivo: «diseño E» (Eric, 2026-12-03; reemplaza a DT-DIS-01):** VITALIA usa en escritorio y móvil la **paleta de la Opción C** («bosque y arena», con el modo oscuro afinado el 2026-12-03) y los **componentes de la mezcla E**: botones de A (secundario neutro arena, terciario solo texto), espacio y tarjetas de C (margen 24 px, separación 20 px, relleno 20 px), títulos de sección con punto de color y acciones de tarjeta en fila. La fuente es el código de la app móvil (`tema/paleta.js`, `components/`) y la bitácora `docs/sesiones/2026-12-03_movil-diseno-e.md`. Impacto: se cierra B-003; A-032 aplica el diseño E a Blazor en lugar de la Opción A; B-002 se cierra con capturas de la app y pantallas en Figma de los recorridos principales. La Opción A queda guardada (`OPCION_ACTIVA = 'a'`).
- **DT-DIS-03 — Herramienta de diseño: OpenPencil, no Figma (Eric, 2026-12-03; reemplaza a RT-06):** el diseño de VITALIA se prepara en OpenPencil (`design/vitalia/`, CLI `op`) y se documenta con capturas de la app real (`design/vitalia/capturas/`, generadas con `mobile/Veterinaria.Movil/scripts/capturarPantallas.mjs`). Figma nunca se usó en el proyecto. Impacto: se cierra B-002 con las capturas; `Diseño.md` conserva la dirección visual, pero sus secciones sobre el archivo de Figma quedan sin efecto. Si el docente exige Figma, se reabre.
- **D-CAT-05 — Profesionales de los servicios solo por coordinación (Eric, 2026-11-23; decisión que estaba delegada en Diego):** «Revisión de ovinos y bovinos» la atiende el Dr. Martín Silveira (grandes animales) y «Rehabilitación equina» la Dra. Valentina Acosta (equinos). Impacto: aplicado en los datos de demostración de Blazor (`ProfesionalService`) y de la app móvil (`data/profesionales.ts`). En la API, aplicado con la migración `Archivos` (Diego, 2026-12-07).
- **DT-BD-01 — Decisión técnica (Eric, 2026-10-09):** **MySQL** es el motor de la base de datos. Solo la API se conecta a ella.
- **DT-BD-02 — Versión, proveedor y concurrencia (Diego, 2026-10-29; cierra P-RC-08):**
    - MySQL 8.4 LTS con **EF Core 10** y el proveedor de Oracle **`MySql.EntityFrameworkCore` 10.0.7** (`UseMySQL`), el mismo que usa el profesor (**Diego, 2026-11-10**). Reemplaza a Pomelo 9 + EF Core 9, que quedó sin soporte el 2026-11-10. Se descartaron `Microting.EntityFrameworkCore.MySql` (lo mantiene un grupo chico) y seguir con Pomelo (sin soporte).
    - La base se crea con migraciones (`Add-Migration` / `Update-Database`) y semilla `HasData`, como en el curso. Las fechas sin hora se guardan con columna `DATE` y las horas como `TIME` (`TimeSpan`), para no depender de cómo trate el proveedor a `DateOnly`/`TimeOnly`.
    - **Esquema completo (Diego, 2026-11-19):** 51 tablas en dos migraciones, `Inicial` (identidad, animales, catálogo y agenda) y `ModulosClinicos` (consulta, vacunas, inventario, cobro, internación, asistencia y comunicaciones). El personal es una `Cuenta` con rol, no una tabla aparte. Restricciones en la base: `CHECK` de stock no negativo (RN-26) y de pago positivo, índices únicos de cargo por consulta (RN-32) y de comprobantes y notas de crédito (RN-34). Detalle en `api/README.md`.
    - **Migración `Sesiones` (Diego, 2026-11-19):** tabla `SesionesRefresco` (52 en total) y bloqueo por intentos en `Cuentas`.
    - **Migración `Archivos` (Diego, 2026-12-07):** (1) la foto del animal (`FotosAnimal`, una por animal) y los adjuntos de consulta (`AdjuntosConsulta`) se guardan **en la base**, como `LONGBLOB` en tablas aparte, para que una sola copia de seguridad de MySQL cubra todo y las consultas comunes no carguen los bytes (54 tablas en total); (2) el documento de la cuenta es **opcional y único** por tipo y número: sin documento queda `NULL` (MySQL admite varios `NULL` en un índice único) y al eliminar una cuenta el documento pasa a `NULL`, así la persona puede volver a registrarse; (3) semilla de D-CAT-05.
- **DT-SEG-01 — Autenticación de la API (Diego, 2026-11-19):** token de acceso JWT de 15 minutos y token de refresco de 7 días, rotativo y revocable por sesión (RNF-SEG-03), con el paquete `Microsoft.AspNetCore.Authentication.JwtBearer` 10.0.0 (instalación autorizada por Diego). El mismo ingreso sirve para clientes y personal, y los roles viajan en el token. Bloqueo progresivo por cuenta y límite de pedidos por origen (RNF-SEG-09). Mientras no haya servidor de correo, los códigos no se envían y en Development vuelven en la respuesta; el código nunca se guarda en claro (D-REG-02). El segundo factor del Administrador (RNF-SEG-04) se resolvió en DT-SEG-02.
- **DT-SEG-02 — Verificación en dos pasos (Diego, 2026-11-22):**
    - **Mecanismo:** app autenticadora (TOTP, RFC 6238), hecho con lo que trae .NET y sin paquetes. El secreto se guarda cifrado con la protección de datos de ASP.NET Core y un código ya usado no vale otra vez.
    - **Quién:** es opcional para todos los roles y obligatoria para el Administrador. Sin los dos pasos activos, el Administrador solo usa su cuenta y la activación (`Seguridad:ExigirSegundoFactorAdministrador`).
    - **Otras decisiones de la misma sesión:**
        - correo real por SMTP con `System.Net.Mail`, activo solo si se configura la sección `Correo`;
        - tareas automáticas con un `BackgroundService`;
        - avisos en tiempo real con SignalR (`/hubs/avisos`), con solo ids y estados.
- **DT-SEG-03 — Seguridad de la auditoría del 26/11 para la entrega (Diego, 2026-12-07):**
    - **Implementado:**
        - **C-02:** fuera de Development, la API no arranca con la clave JWT de demostración. La clave propia va en la variable de entorno `Jwt__Clave`.
        - **C-03:** sin servidor de correo, el mensaje queda **«Simulado»** y no «Enviado». El correo real queda en modo desarrollo por decisión de Diego; se activa completando la sección `Correo`.
        - **X-01:** la política por defecto exige sesión iniciada. Solo son públicos, con `[AllowAnonymous]`: catálogo, profesionales, especies, clínica, registro y recuperación, ingreso, renovación y cierre de sesión, políticas de privacidad y la descarga con enlace firmado. Una prueba compara esa lista.
        - **A-05:** la renovación revoca el token de refresco con `UPDATE … WHERE RevocadaEn IS NULL`. Si dos pedidos llegan juntos con el mismo token, uno solo gana y el otro no crea sesión.
        - **A-04:** documento único (ver DT-BD-02, migración `Archivos`).
        - La API se conecta con el usuario de MySQL `vitalia_api`, con permisos mínimos (`api/README.md`).
    - **Decisiones explícitas, sin cambio de código:**
        - **C-01:** el personal de la semilla (`admin@vitalia.uy` y el resto, contraseña `Vitalia2026!`) es de **demostración**. Si el sistema se expusiera, el administrador inicial se crearía con un proceso aparte, se le obligaría a cambiar la contraseña y la semilla de personal quedaría solo para Development.
        - **A-06:** PBKDF2-SHA256 con 100 000 iteraciones y sal por contraseña se mantiene para la entrega. Subir las iteraciones exige cambiarlas a la vez en la API y en Blazor (comparten el formato `sal.derivado`), versionando el esquema para no invalidar las cuentas existentes.
        - **X-02:** las llaves de la protección de datos (cifran el secreto del 2FA y firman los enlaces de adjuntos) usan el almacenamiento por defecto de la máquina. Antes de cualquier despliegue hay que persistirlas (`PersistKeysTo…`, por ejemplo en MySQL); si no, al redesplegar los secretos del 2FA no se pueden descifrar.
    - MySQL no tiene restricciones de exclusión de intervalos. RN-01, RN-02 y RN-07 se garantizan así: en una transacción breve, la API bloquea con `SELECT … FOR UPDATE` la fila del profesional, la del animal y la de cada recurso del turno, siempre en ese orden y por identificador ascendente para evitar interbloqueos; después verifica que no haya turnos activos con `inicio < finNuevo AND fin > inicioNuevo` e inserta. Índices compuestos `(profesional_id, inicio, fin)`, `(animal_id, inicio, fin)` y `(recurso_id, inicio, fin)` en la tabla de asignaciones. Se descartan los turnos en bloques fijos con índice único porque las duraciones son variables (RN-03).
    - Aislamiento READ COMMITTED. Bloquear la fila «padre» (profesional, animal, recurso) en vez de un rango de turnos evita depender de los gap locks, que READ COMMITTED no usa.
    - Ante interbloqueo (error 1213) o espera de bloqueo agotada (1205), hasta 3 reintentos con espera de 50, 100 y 200 ms; después, error comprensible y horarios actualizados (RNF-CON-02, RNF-CON-06).
    - **Aplicación de RNF-CON-08 en MySQL:** el texto canónico viene de SQL Server («read committed con versionado de filas»). En InnoDB, READ COMMITTED ya hace lecturas consistentes con versiones de filas (MVCC) sin bloquear lectores, así que el RNF se cumple usando READ COMMITTED como nivel por defecto y elevándolo solo cuando una operación lo justifique. La redacción de la matriz no se cambia.

## 3. Reglas técnicas obligatorias

| ID | Regla |
|---|---|
| RT-01 | Existirá una única API que centralizará acceso a datos, autenticación, autorización y reglas de negocio. |
| RT-02 | La interfaz principal para computadora será desarrollada completamente con Blazor/C#. |
| RT-03 | Blazor no accederá directamente a la base de datos; consumirá la API. |
| RT-04 | La aplicación móvil será desarrollada con React Native. |
| RT-05 | React Native consumirá la misma API utilizada por Blazor. |
| RT-06 | ~~El diseño de la aplicación móvil se realizará previamente en Figma.~~ Reemplazado por DT-DIS-03 (2026-12-03): el diseño se prepara en OpenPencil. |
| RT-07 | Las interfaces deberán ser responsivas y contemplar, como mínimo, móvil y computadora según corresponda. |
| RT-08 | Las reglas críticas se implementarán en backend/API y, cuando corresponda, con restricciones o transacciones de base de datos; nunca dependerán únicamente de Blazor o React Native. |
| RT-09 | El contrato de la API deberá estar documentado y versionado para que ambos clientes evolucionen sin duplicar lógica. |
| RT-10 | Los cambios de arquitectura, tecnologías o reglas obligatorias deberán reflejarse en el plan y la documentación antes de considerarse oficiales. |

### 3.1 Principios vigentes

Este es el **único lugar** donde se escriben estas advertencias; los demás documentos lo enlazan en vez de repetirlo.

- **Autoridad única:** la API aplica datos, autenticación, autorización y reglas. Blazor y React Native nunca acceden a MySQL.
- **Prototipos de A y B:** usan datos de demostración y adaptadores temporales con la misma forma que el contrato de la API. Sirven para validar navegación, presentación y estados; no prueban persistencia, seguridad, transacciones ni reglas críticas, y no se cuentan como RF cumplidos.
- **Estados de un requisito:** «documentado» o «decidido» no es «implementado». Un RF está implementado cuando funciona en su canal y la API aplica sus reglas, y verificado cuando además tiene pruebas y evidencia.
- **Canon:** la redacción de RF, RN y RNF de `MATRIZ_REQUISITOS.md` no se modifica en otros documentos; ubicar un requisito en un hito o en el plan B no lo elimina.

Principios derivados:

- Ocultar una función en la interfaz no constituye seguridad; la autorización se verifica en el servidor.
- Ambos clientes pueden avanzar en paralelo cuando los endpoints y DTO de un módulo estén estables.
- OpenPencil (antes Figma) es una herramienta de diseño, no una pieza de ejecución del sistema.
- Las tecnologías acordadas no deben mezclarse con las reglas de negocio: cada decisión debe clasificarse correctamente.

## 4. Arquitectura objetivo

```text
Blazor/C# ───────┐
                 ├── REST/HTTPS ── API ASP.NET Core ── Dominio/Servicios ── Datos ── BD
React Native ────┘
      ▲
      └── diseño en OpenPencil (DT-DIS-03)
```

Estructura .NET (DT-API-01, 2026-11-10):

```text
api/Veterinaria.Api        (DT-API-01: un proyecto, capas como carpetas)
desktop/Veterinaria.Blazor
tests/                     (pendiente)
```

Los DTO de la API viven en `api/Veterinaria.Api/DTOs/` y se copian en `Models` de Blazor, como en el curso. React Native no dependerá del código C#.

### Organización física del repositorio y ramas (actualizado 2026-10-09)

Se conserva la arquitectura de una única API y dos clientes. La solución .NET podrá estar en la raíz del repositorio y agrupar proyectos ubicados en carpetas distintas:

```text
ObligatorioVeterinaria/
├── api/          API ASP.NET Core (Veterinaria.Api) y base MySQL
├── desktop/      interfaz Blazor/C# para computadora
├── mobile/       aplicación React Native (cuando se inicie el frente móvil)
├── tests/        pruebas de la API, el dominio y la integración
└── docs/         análisis, decisiones, diseño y evidencia
```

Ramas: ver DT-ORG-09; secuencia de secciones: DT-ORG-02. Concurrencia y motor: ver DT-BD-02. Límites de los prototipos: ver 3.1.

## 5. Roles identificados

- Cliente/responsable.
- Veterinario.
- Recepcionista.
- Administrador.
- Visitante no autenticado.

Cliente y Veterinario son los roles móviles principales mencionados. Recepcionista y Administrador aparecen en el plan de identidad, seguridad y Blazor.

## 6. Regla de acceso público y autenticación

- Un visitante puede navegar, conocer la aplicación y explorar los servicios sin iniciar sesión.
- Las acciones que operan sobre información personal o reservan servicios son protegidas.
- Ejemplos confirmados de acciones protegidas: gestionar/agendar para un animal, reservar servicios y crear o seguir una solicitud de asistencia.
- Si un visitante intenta una acción protegida, el sistema debe llevarlo a iniciar sesión o registrarse.
- Tras autenticarse, el flujo debe permitirle continuar la acción que estaba realizando, evitando perder su intención.
- El registro deberá contemplar los consentimientos y alertas que el usuario suministrará, incluyendo privacidad y aceptaciones obligatorias.
- Las aceptaciones se separarán por finalidad y versión; las preferencias opcionales no estarán premarcadas y podrán revocarse cuando corresponda.
- Las políticas legales serán públicas y versionadas. La API conservará la autoridad y trazabilidad de las decisiones del usuario.

## 7. Módulos y funcionalidades identificados

### Base e identidad

- Registro, inicio de sesión, recuperación de cuenta, sesión persistente y cierre de sesión.
- Usuarios, roles, permisos, autorización de endpoints, auditoría y baja lógica.
- Clientes/responsables, veterinarios y datos maestros.

### Datos maestros

- Especies y razas.
- Servicios y tipos de cita.
- Recursos físicos.
- Otras tablas maestras que surjan del documento funcional.

### Gestión de mascotas

- Registro y listado de mascotas.
- Detalle de mascota.
- Historia clínica.
- Carnet sanitario y vacunas.
- Adjuntos/archivos.
- Estado o información de internación.

En la documentación histórica, “mascota” identifica al paciente asociado a un responsable. El alcance vigente no se limita a animales domésticos: incluye animales de granja, producción, equinos, aves, reptiles y demás especies configuradas, así como solicitudes que involucren grupos de animales.

### Agenda

- Próximos turnos e historial.
- Agendar, confirmar y cancelar turnos según las reglas de negocio.
- Agenda diaria/semanal del veterinario.
- Disponibilidad de veterinarios y recursos.
- Respuesta comprensible ante colisiones, seguida de una actualización de horarios; no exponer un error técnico al usuario.

### Atención clínica

- Consulta de pacientes asignados.
- Registro de atención y consultas.
- Historia clínica.
- Vacunación.
- Consultas firmadas e inmutables según RN-12, RN-13, RN-14 y RN-20; correcciones mediante enmiendas.

### Internación

- Consulta y gestión de internaciones según rol.

### Inventario

- Gestión de inventario de **material de trabajo** (insumos, vacunas y antiparasitarios); sin venta al público ni comercio electrónico (DT-ALC-01).
- Stock no negativo, FEFO, vencimientos, mínimos y movimientos trazables según RN-26 a RN-31.

### Comunicaciones

- Notificaciones dentro del flujo principal.
- Notificaciones push como capacidad móvil prevista.

### Alertas y asistencia veterinaria

- Solicitud de visita al lugar u orientación para trasladar uno o varios animales a la clínica.
- Clasificación preliminar combinada en cuatro niveles: rojo, naranja, amarillo y verde.
- Prioridad `rojo → naranja → amarillo → verde`; al día siguiente, naranja precede a amarillo.
- Aviso de empeoramiento iniciado por el cliente en cualquier momento y reevaluación solicitada a las 24 horas si continúa pendiente.
- Gestión ordinaria por Recepción y circuito inmediato de profesionales elegibles o de guardia para nivel rojo.
- Ubicación GPS consentida o dirección manual, estados, notificaciones, mapa y tiempo estimado después de la aceptación profesional.
- Costo informado sin bloquear una solicitud roja por deuda previa o falla de pago.
- Especificación detallada y pseudocódigo en `../analisis/ESPECIFICACION_ALERTAS_ASISTENCIA.md`.

### Facturación y administración

- Cargos, tarifas históricas y comprobantes según RN-32 a RN-36. Se distingue el cargo generado al cerrar la atención del cobro posterior. El caso de uso de cobro (presencial, DT-ALC-02) está en `../analisis/ESPECIFICACION_COBRO.md`.
- Administración e indicadores en Blazor.

### Capacidades móviles adicionales

- Cámara/fotos y QR como capacidades previstas.
- Funcionamiento offline figura como `Could`; no es obligatorio ni parte del camino crítico inicial.

## 8. Mapa funcional móvil provisional

```text
APP MÓVIL
│
├── Área pública
│   ├── Inicio
│   ├── Servicios
│   └── Acceso
│       ├── Iniciar sesión
│       ├── Registrarse
│       └── Recuperar contraseña
│
├── Cliente
│   ├── Inicio
│   ├── Asistencia
│   │   ├── Nueva solicitud
│   │   ├── Solicitudes activas
│   │   ├── Estado, notificaciones y mapa
│   │   └── Informar empeoramiento
│   ├── Mis mascotas
│   │   ├── Detalle
│   │   ├── Historia clínica
│   │   ├── Carnet sanitario
│   │   └── Internación
│   ├── Turnos
│   │   ├── Próximos
│   │   ├── Historial
│   │   └── Agendar turno
│   ├── Notificaciones
│   └── Perfil
│
└── Veterinario
    ├── Inicio
    ├── Solicitudes de asistencia
    │   ├── Alertas rojas elegibles
    │   ├── Aceptar o rechazar
    │   └── Traslado y estados
    ├── Mi agenda
    ├── Paciente
    ├── Historia clínica
    ├── Registrar atención
    ├── Internaciones
    └── Perfil
```

Este mapa es provisional. Debe validarse contra los nuevos requisitos antes de convertirse en diseño.

Flujo de agenda propuesto:

`Cliente → Mis mascotas → Mascota → Agendar turno → Tipo de consulta → Veterinario → Horarios disponibles → Confirmación`

Comportamiento propuesto al confirmar un turno:

1. Validar que exista un horario seleccionado.
2. Solicitar confirmación de la reserva.
3. Enviar la solicitud de creación a la API.
4. Si se acepta, mostrar confirmación y actualizar próximos turnos.
5. Si el horario dejó de estar disponible, informar claramente y actualizar la disponibilidad.
6. Si ocurre otro error, mostrar un mensaje adecuado sin detalles técnicos.

## 9. Especificación funcional y reglas recuperadas

La especificación canónica se encuentra en `MATRIZ_REQUISITOS.md` e incluye:

- 74 requerimientos funcionales: 10 de Visitante, 25 de Cliente, 17 de Veterinario, 9 de Recepcionista y 13 de Administrador.
- 59 reglas de negocio clasificadas como bloqueantes o de advertencia.
- 65 requerimientos no funcionales de seguridad, concurrencia, base de datos, rendimiento, disponibilidad, usabilidad, mantenibilidad y legalidad.
- Los complementos abarcan privacidad, consentimiento, seguimiento, accesibilidad, licencias, revisión normativa y alertas de asistencia.

Al implementar o diseñar un flujo, se deben conservar sus identificadores y rastrear cada pantalla, endpoint, validación y prueba a los RF, RN y RNF afectados.

## 10. Requerimientos no funcionales mencionados

- Interfaz utilizable desde 360 px de ancho.
- Objetivo de accesibilidad WCAG 2.1 AA.
- API documentada y versionada con Swagger/OpenAPI.
- Manejo global de errores y logging.
- Configuración por ambientes.
- Concurrencia, transacciones e idempotencia.
- Auditoría.
- Paginación y manejo de archivos.
- Pruebas unitarias, de integración API/BD, autorización, concurrencia, aceptación y end-to-end.

Esta lista es solo un resumen. La redacción verificable completa está en `MATRIZ_REQUISITOS.md`.

## 11. Plan de construcción por secciones A, B y C

La secuencia de ramas del 2026-10-20 sustituye el orden de implementación de los planes A/B anteriores, sin cambiar la arquitectura final:

1. **Sección A — escritorio:** primero Blazor con inicio, catálogo de servicios, información pública y, después, identidad/perfiles y los recorridos de Cliente, Recepción, Veterinario y Administración. Los adaptadores usan datos sintéticos; no prueban persistencia ni reglas de servidor.
2. **Sección B — móvil:** diseñar en OpenPencil (DT-DIS-03) y construir React Native con experiencias Cliente/Veterinario sobre las decisiones y contratos funcionales documentados. Hasta C, cualquier respuesta de datos permanece demostrativa.
3. **Sección C — API e integración:** implementar la API ASP.NET Core, capas de dominio/aplicación/infraestructura/contratos, persistencia MySQL, autenticación/autorización, reglas críticas y conexión de ambos clientes a la misma API.

Cada recorrido se programa cuando cerró su puerta H0 (DT-ORG-03). El inventario completo de tareas está en `../analisis/PLAN_TAREAS_PROYECTO.md`; H0–H5 sigue siendo la planificación funcional de `../analisis/ALCANCE_ENTREGA.md`. La decisión visual inicial móvil de `Diseño.md` se aplica después de validar mapa, flujos, estados, pseudocódigo y requisitos.

## 12. Método para incorporar nuevos requisitos

Cada elemento nuevo debe registrarse sin mezclar categorías:

- Decisión técnica (DT/RT).
- Requerimiento funcional (RF).
- Regla de negocio (RN).
- Requerimiento no funcional (RNF).
- Requisito de diseño/UX.
- Requisito de pseudocódigo/comportamiento.
- Consentimiento, política, confirmación o alerta.

Si una regla cambia, registrar qué reemplaza, la fecha y el impacto sobre API, Blazor, React Native, Figma, pruebas y documentación.

## 13. Pendientes inmediatos

El orden funcional sigue siendo H0–H5 de `../analisis/ALCANCE_ENTREGA.md` (no renumera la columna Fase de la matriz). El orden de construcción es A/B/C de `../analisis/PLAN_TAREAS_PROYECTO.md`.

1. Empezar la sección A en `desktop`: esqueleto Blazor y catálogo público con datos de demostración (A-001 a A-003).
2. Seguir con registro y reserva demostrativos (A-006 a A-015), usando las decisiones cerradas el 2026-10-29.
3. Internación especificada (`../analisis/ESPECIFICACION_INTERNACION.md`) e implementada en escritorio (A-024, probada). «Cobrar consulta» ya está especificado e implementado en escritorio (A-023, probado).
4. Cerrar alertas sanitarias y parámetros de asistencia antes de sus pantallas (A-021, A-026).
5. Registrar la fecha de entrega cuando exista y aplicar el disparador del plan B.
6. Mantener la trazabilidad RF → caso de uso → endpoint → pantalla → prueba y actualizar UML para el stack vigente.

## 13.1 Artefactos funcionales derivados

Se incorporaron como borradores para validación los primeros artefactos funcionales de Visitante y Cliente:

- `docs/analisis/HISTORIAS_USUARIO_VISITANTE_CLIENTE.md`: backlog con 35 historias, criterios de aceptación y trazabilidad.
- `docs/analisis/CASOS_DE_USO_VISITANTE_CLIENTE.md`: catálogo de 25 casos de uso y especificación detallada de 11 recorridos esenciales.
- `docs/analisis/ESPECIFICACION_ADMINISTRACION.md`: reglas de configuración del Administrador (servicios y tarifas, usuarios, horarios, boxes y parámetros) (A-027).
- `docs/analisis/ESPECIFICACION_COMUNICACIONES.md`: comunicaciones al cliente (bandeja de salida simulada, preferencias, reintentos, reenvío) y derechos del titular (exportar y eliminar datos, conservación) (A-028).
- `docs/analisis/ESPECIFICACION_CONSENTIMIENTO.md`: caso de uso «Firmar consentimiento informado» (mecanismo de P-RC-06, versiones, rechazo y bloqueo RN-10) (A-025).
- `docs/analisis/ESPECIFICACION_INTERNACION.md`: caso de uso «Internar animal» (admisión, ingreso clínico, box exclusivo, novedades, rectificación y alta), estados, permisos y pruebas (A-024).
- `docs/analisis/ESPECIFICACION_COBRO.md`: caso de uso «Cobrar consulta» (cobro presencial, cargo, comprobante y nota de crédito), estados, reglas y pruebas (A-023).
- `docs/analisis/ESPECIFICACION_ALERTAS_ASISTENCIA.md`: clasificación, estados, flujos, pseudocódigo, privacidad, excepciones y pruebas del nuevo módulo.
- `docs/analisis/ALCANCE_ENTREGA.md`: tabla operativa de entrega base y extensiones, asignación de los 74 RF a hitos, límites y evidencia esperada.
- `docs/analisis/FLUJO_RESERVA_CONSULTA.md`: detalle conectado de CU-CLI-02 y CU-VET-01 (Realizar consulta), estados, permisos, datos, pseudocódigo y criterios de aceptación.
- `docs/analisis/HISTORIAS_USUARIO_ATENCION.md`: historias derivadas del recorrido de atención, sin agregar RF a la matriz.
- `docs/analisis/ESPECIFICACION_CATALOGO_SERVICIOS_API.md`: propuesta acotada del primer contrato público API → Blazor para RF-VIS-01, con decisiones D-CAT-01 a 04 cerradas y pruebas.
- `docs/analisis/DECISIONES_PARA_DESARROLLO.md`: tablero de decisiones: dónde está cada una y su estado.
- `docs/analisis/ESPECIFICACION_REGISTRO_CLIENTE.md`: flujo, ficha de datos, decisiones cerradas, pseudocódigo y pruebas del registro con reanudación de intención protegida.
- `docs/analisis/RECORRIDO_API_RESERVA_CONSULTA.md`: mapa propuesto de operaciones API desde reservar turno hasta firmar consulta y dejar cargo/correo pendientes.
- `docs/analisis/PLAN_B_ALCANCE.md`: núcleo que no se recorta, recortes ordenados y su disparador.
- `docs/diagramas/INICIO_ESCRITORIO.md`: primer flujo de catálogo/acceso/reserva y árbol binario de decisiones para el siguiente paso, con límites claros de la simulación sin API.

Estos documentos no sustituyen la matriz canónica. Los del primer recorrido (catálogo, registro, reserva y consulta) tienen sus decisiones cerradas; asistencia, alertas sanitarias y los casos resumidos siguen como borrador.

La tabla de alcance del 2026-10-02 fija una base operativa para planificar por hitos; no declara aprobados por el profesor los detalles nuevos ni terminada la Fase 1. Conserva todos los RF Must y las RN/RNF aplicables. Postergar una obligación vigente requiere una revisión explícita de contexto y matriz; la devolución docente aporta criterios, no elimina requisitos automáticamente.

## 14. Fuentes de esta recuperación

- Proyecto ChatGPT: `ObligatorioDDM_DDA` (`g-p-6aacb1aef7648191ac475284acde7878`).
- Documento fuente: `docs/fuentes/Analisis_Clinica_Veterinaria.docx`, versión 1.0, setiembre de 2026.
- Conversación `Plan de implementación` (`6aaea422-6950-83e9-a374-6fe1378cc2df`).
- Conversación `Plan De Implementación apps` (`6aaea922-3358-83e9-a374-6fe1378cc2df`).
- Conversación `Conectar carpeta al proyecto` (`6ab19df0-9a98-83e9-bfb9-045c5ae7a916`).

El historial se registra en `HISTORIAL_RECUPERADO.md`; la matriz canónica está en `MATRIZ_REQUISITOS.md` y el alcance, pruebas, UML y riesgos en `ANALISIS_COMPLEMENTARIO.md`.
