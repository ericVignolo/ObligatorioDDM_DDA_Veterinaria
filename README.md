# VITALIA — Sistema de gestión veterinaria

Obligatorio de **DDM / DDA** del Instituto Tecnológico CTC Colonia (Uruguay), carrera Analista Programador.

Sistema integral para **VITALIA**, una clínica veterinaria **ficticia** que atiende animales de compañía y de campo (perros, gatos, caballos, ovinos y bovinos). El recorrido central es **agendar → atender → registrar → notificar**: turnos, consulta e historia clínica, stock por lote, cobro, vacunas, internación y asistencia a domicilio con niveles de urgencia.

**Equipo:** Diego y Eric, responsables con igual autoridad ([DT-ORG-05](docs/contexto-base/CONTEXTO_BASE.md#2-estado-actual)), con apoyo de asistentes de IA.

## Tecnologías

| Parte | Tecnología | Estado (13/12/2026) |
|---|---|---|
| API | **ASP.NET Core** (.NET 10) · EF Core 10 · `MySql.EntityFrameworkCore` 10.0.7 · JWT | ✅ 26 controladores. Única autoridad de datos, autenticación y reglas de negocio |
| Base de datos | **MySQL 8.4 LTS** | ✅ 5 migraciones (la última, `Archivos`, del 07/12) y semilla de prueba |
| Escritorio | **Blazor Web App** · **C#** · **.NET 10** · interactividad Server · diseño E | ✅ Conectado entero a la API (sección C) |
| Móvil | **React Native** · **Expo SDK 58** · TypeScript · Expo Router · NativeWind 4 | ✅ Conectado a la API (C-033), incluida la asistencia a domicilio |
| Calidad | xUnit (más de 1100 pruebas) · GitHub Actions | ✅ CI «Compilar y probar» en cada PR: .NET, tipos y accesibilidad del móvil |

Reglas de arquitectura: una sola API; Blazor y React Native la consumen y **ningún cliente accede a la base de datos**. Detalle en los [principios vigentes](docs/contexto-base/CONTEXTO_BASE.md#31-principios-vigentes).

## Estado actual

| Sección | Qué incluye | Estado |
|---|---|---|
| **API y base** | Catálogo, cuentas y sesiones, verificación en dos pasos del Administrador, animales con foto, turnos con bloqueo de agenda, consulta con firma, carné, inventario FEFO, consentimiento, cobro, internación, comunicaciones, asistencia, administración, indicadores y derechos del titular. Ver [`api/README.md`](api/README.md) | ✅ |
| **Escritorio (Blazor)** | Visitante, Cliente, Recepción, Veterinario y Administrador. Todas las pantallas leen y guardan con la API. Ver [`desktop/README.md`](desktop/README.md) y la [guía de prueba](docs/pruebas/GUIA_PRUEBA_BLAZOR_API.md) | ✅ Probado con F5 el 11/12 |
| **Móvil (Expo)** | Visitante, Cliente y Veterinario: catálogo, registro e ingreso, animales, reserva y turnos, historia y carné, internación, consentimiento, cuenta corriente, Mi cuenta, asistencia a domicilio (pedir, seguir, aceptar, atender y finalizar), agenda y consulta del Veterinario. Ver [`mobile/README.md`](mobile/README.md) | ✅ Probado en el celular el 12/12 |
| **Diseño** | Sistema en [`design/vitalia/`](design/vitalia/README.md): paleta de la Opción C con el «diseño E» | ✅ Aplicado en Blazor y en el móvil |

Avance completo en el [plan de tareas](docs/analisis/PLAN_TAREAS_PROYECTO.md) y en las [bitácoras de trabajo](docs/sesiones/).

## Cómo instalarlo y correrlo

### Requisitos

- **Visual Studio 2026** (o el SDK de **.NET 10**).
- **MySQL 8.4** como servicio de Windows (`MySQL84`), encendido.
- **Node.js** LTS, para el móvil.
- En el celular: **Expo Go** y una app autenticadora (**Google Authenticator** o **Microsoft Authenticator**) para el Administrador.

### 1. Base de datos (una sola vez)

1. Copiar `api/Veterinaria.Api/appsettings.Development.example.json` como `appsettings.Development.json`, en la misma carpeta, y poner la contraseña de MySQL. Ese archivo no se sube a GitHub.
2. Abrir `desktop/Veterinaria.Blazor/Veterinaria.Blazor.slnx`. En **Herramientas → Administrador de paquetes NuGet → Consola**, elegir el proyecto **Veterinaria.Api** y correr:
   ```
   Update-Database
   ```
   Crea las tablas y carga la semilla: servicios, profesionales, horarios, personal, stock y parámetros. Detalle en [`api/README.md`](api/README.md#crear-la-base-en-tu-computadora).

### 2. API y escritorio (Blazor)

Se corren los dos desde **una sola ventana** de Visual Studio, con la solución de Blazor. Esa solución también incluye la API, así que no hay que abrir la API en otra ventana: Visual Studio no podría reemplazar el `.exe` que está corriendo.

1. Abrir `desktop/Veterinaria.Blazor/Veterinaria.Blazor.slnx`.
2. Clic derecho en la **Solución** → **Configurar proyectos de inicio…** → **Varios proyectos de inicio**:
   - **Veterinaria.Api** → Iniciar, primero en la lista;
   - **Veterinaria.Blazor** → Iniciar;
   - **Veterinaria.Tests** → Ninguna.
3. **F5**. Se abren Swagger (API, `https://localhost:7191`) y VITALIA (Blazor, `https://localhost:7144`).

Si aparece un error de certificado HTTPS, correr una vez `dotnet dev-certs https --trust`.

### 3. Móvil (Expo Go)

1. La API tiene que estar corriendo con el perfil **`movil`**: elegirlo al lado del botón verde, o en la columna de perfil de «Varios proyectos de inicio». En la ventana **Salida** tiene que aparecer `Now listening on: http://0.0.0.0:5191`.
2. Ver la IP de la computadora: `ipconfig` → «Dirección IPv4» del **Wi-Fi**. No usar la de VirtualBox (`192.168.56.x`).
3. Copiar `mobile/Veterinaria.Movil/.env.example` como `.env` y poner esa IP, por ejemplo `EXPO_PUBLIC_API_URL=http://192.168.1.103:5191`.
4. En PowerShell, una línea por vez:
   ```
   cd mobile\Veterinaria.Movil
   npm install
   $env:REACT_NATIVE_PACKAGER_HOSTNAME="192.168.1.103"
   npx expo start -c
   ```
   Con la misma IP del paso 2. Debajo del QR tiene que decir `exp://<tu IP>:8081`.
5. Con el celular en el **mismo wifi**, escanear el QR con Expo Go.

Si el celular no conecta: probar en su navegador `http://<IP>:5191/api/v1/prestaciones` (la API) y `http://<IP>:8081/status` (Expo). Si alguna no carga, en Windows marcar la red wifi como **Privada** y permitir **Node.js** y **Veterinaria.Api** en el firewall para redes privadas. Más detalle en [`mobile/README.md`](mobile/README.md).

### Usuarios de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@vitalia.uy` | `Vitalia2026!` + código de la app autenticadora (se activa en el primer ingreso, en `/panel/dos-pasos`) |
| Recepción | `recepcion@vitalia.uy` | `Vitalia2026!` |
| Veterinarios | `ferreira@`, `silveira@`, `acosta@vitalia.uy` | `Vitalia2026!` |
| Cliente | el que se registra en `/registro` (el código de verificación aparece en pantalla en desarrollo) | la que se elija |

Las pantallas de ingreso muestran estas cuentas **solo en desarrollo**. En otro ambiente ese bloque no aparece.

### Pruebas

- `dotnet test tests/Veterinaria.Tests` (también corre en el CI). Ver [`tests/README.md`](tests/README.md).
- Móvil: `npm run typecheck` y `npm run revisar` (accesibilidad y privacidad).
- Recorrido manual de Blazor: [`docs/pruebas/GUIA_PRUEBA_BLAZOR_API.md`](docs/pruebas/GUIA_PRUEBA_BLAZOR_API.md).

## Estructura

| Carpeta | Contenido |
|---|---|
| [`desktop/Veterinaria.Blazor/`](desktop/README.md) | Aplicación Blazor: `Models/`, `Services/`, `Components/` y `Components/Pages/`. |
| [`api/`](api/README.md) | API ASP.NET Core: `Controllers/`, `Services/`, `Repositories/`, `DTOs/`, `Models/`, `Data/` y migraciones. |
| [`mobile/`](mobile/README.md) | Aplicación React Native con Expo (`mobile/Veterinaria.Movil/`). |
| [`design/vitalia/`](design/vitalia/README.md) | Sistema de diseño: paleta de la Opción C, tipografía, componentes e iconos (diseño E). |
| [`tests/`](tests/README.md) | Pruebas de la API, de Blazor con la API (`BlazorApiTests`) y de caja negra. |
| [`docs/`](docs/contexto-base/CONTEXTO_BASE.md) | Contexto, requisitos, casos de uso, decisiones, diagramas y bitácoras. |
| [`VeterinariaBrain/`](VeterinariaBrain/00%20Mapas/Inicio.md) | Cerebro de Obsidian: notas enlazadas de documentos y código, con sus dependencias. |

## Documentación principal

- [Contexto base](docs/contexto-base/CONTEXTO_BASE.md): objetivo, arquitectura y decisiones técnicas.
- [Matriz de requisitos](docs/contexto-base/MATRIZ_REQUISITOS.md): fuente canónica de RF, RN y RNF.
- [Tablero de decisiones](docs/analisis/DECISIONES_PARA_DESARROLLO.md) y [decisiones del 31/10](docs/analisis/DECISIONES_ERIC_2026-10-31.md).
- [Alcance por hitos](docs/analisis/ALCANCE_ENTREGA.md) y [plan B de alcance](docs/analisis/PLAN_B_ALCANCE.md).
- [Revisión de la sección B](docs/analisis/REVISION_SECCION_B.md) y [guía de prueba de Blazor con la API](docs/pruebas/GUIA_PRUEBA_BLAZOR_API.md).
- [Bitácoras de trabajo](docs/sesiones/): qué se hizo y qué falta en cada sesión.

## Forma de trabajo

- **Ramas:** `main` es la versión entregada, con escritorio, API y móvil juntos, cada uno en su carpeta.
- Cada sesión de trabajo va en una rama `<nombre>/sesion-AAAA-MM-DD`, con un PR al final y el CI en verde. Quien trabajó la prueba y mezcla su PR.
- Al cerrar cada sesión se escribe una bitácora en `docs/sesiones/` con lo hecho y lo pendiente.
- El código sigue el estilo del docente; las convenciones y reglas para asistentes de IA están en [`AGENTS.md`](AGENTS.md).

---

VITALIA, sus datos de contacto y sus profesionales son ficticios. Los textos legales tienen estructura de documento real, pero no fueron revisados por un abogado.
