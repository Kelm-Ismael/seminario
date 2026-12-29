# BK SOFT — Backend por casos de uso

> Estado al **28/12/2026**. Resumen para continuar en otro chat.

## Índice

1. [Casos de uso y estado](#1-casos-de-uso-y-estado)
2. [Estructura de carpetas](#2-estructura-de-carpetas)
3. [Forma de trabajar cada caso de uso](#3-forma-de-trabajar-cada-caso-de-uso)
4. [Convenciones](#4-convenciones)
5. [Pruebas](#5-pruebas)
6. [Base de datos](#6-base-de-datos)
7. [Endpoints](#7-endpoints)
8. [Pendientes conocidos](#8-pendientes-conocidos)

---

## 1. Casos de uso y estado

✅ hecho · 🟡 hay código anterior sin terminar o sin documentar · ⬜ pendiente

| Etapa                          | Casos de uso                                                                                                                                                                                                                                                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **1 Cuenta**             | ✅ CU-01 Registrarse (incluye Activar cuenta) · ✅ CU-02 Iniciar sesión · ✅ CU-03 Recuperar contraseña · ✅ CU-04 Modificar perfil (incluye foto) · ✅ CU-05 Cambiar contraseña · ✅ CU-06 Cerrar sesión                                                                                           |
| **2 Datos base**         | 🟡 CU-07 Gestionar empleados · ⬜ CU-08 Modificar permisos de usuarios · 🟡 CU-09 Gestionar servicios · ⬜ CU-10 Configurar datos del negocio · ⬜ CU-11 Bloquear agenda                                                                                                                                 |
| **3 Turnos**             | 🟡 CU-12 Consultar servicios y precios · 🟡 CU-13 Solicitar turno (incluye Pagar seña) · ⬜ CU-14 Confirmar turno · ⬜ CU-15 Cancelar turno (extend Devolver seña) · ⬜ CU-16 Reprogramar turno · 🟡 CU-17 Consultar mis turnos · 🟡 CU-18 Consultar agenda · 🟡 CU-19 Registrar cliente            |
| **4 Atención y cobro**  | ⬜ CU-20 Marcar turno como atendido · ⬜ CU-21 Realizar cobros · 🟡 CU-22 Consultar clientes                                                                                                                                                                                                               |
| **5 Procesos y cuentas** | 🟡 CU-23 Enviar recordatorio de turno · ⬜ CU-24 Marcar turnos como ausentes · 🟡 CU-25 Bloquear cuenta por inactividad (programado en el CU-02) · ⬜ CU-26 Reactivar cuenta                                                                                                                              |
| **6 Inventario**         | ⬜ CU-27 Gestionar productos · ⬜ CU-28 Registrar movimiento de stock · ⬜ CU-29 Consultar inventario · ⬜ CU-30 Avisar stock bajo                                                                                                                                                                        |
| **7 Complementos**       | 🟡 CU-31 Consultar empleados · ⬜ CU-32 Gestionar promociones · ⬜ CU-33 Consultar promociones · ⬜ CU-34 Registrar egreso · ⬜ CU-35 Consultar reportes · ⬜ CU-36 Consultar auditoría · ⬜ CU-37 Enviar resumen diario · ⬜ CU-38 Depurar datos vencidos · ⬜ CU-39 Marcar servicio como favorito |

---

## 2. Estructura de carpetas

```text
backend/
├── src/
│   ├── configuracion/            db.ts, env.ts
│   ├── compartido/               lo que usan varios CU (LEEME.md)
│   │   ├── catalogos.ts          estados de cuenta, estados y tipos de token
│   │   ├── sesion/               token-sesion.util.ts (token con jti y versión)
│   │   │                         verificar-sesion.middleware.ts (revisa la sesión en la base, CU-06)
│   │   │                         sesiones.repositorio.ts, sesion.tipos.ts, actividad.repositorio.ts
│   │   ├── email/                correo.servicio.ts (Brevo o Gmail)
│   │   └── whatsapp/             twilio.cliente.ts, whatsapp.servicio.ts
│   ├── procesos-diarios/         inactividad (CU-25) y sesiones cerradas vencidas (CU-06)
│   ├── casos-de-uso/
│   │   ├── CU-01-registrar-usuario/
│   │   ├── CU-02-iniciar-sesion/
│   │   ├── CU-03-recuperar-contrasena/
│   │   ├── CU-04-modificar-perfil/
│   │   ├── CU-05-cambiar-contrasena/
│   │   ├── CU-06-cerrar-sesion/
│   │   └── anteriores/           clientes, empleados, servicios, turnos, turnos-cliente
│   ├── app.ts
│   └── server.ts
├── tests/                        un tsconfig.json propio, setup-env.ts, cu02 … cu06, integracion/
├── sql/                          un .sql por caso de uso (cu03-…, cu06-…)
└── jest.config.js
```

Dentro de cada caso de uso:

| Capa                 | Contenido                                 |
| -------------------- | ----------------------------------------- |
| `dominio/`         | Entidades y errores del caso de uso       |
| `aplicacion/`      | Pasos del caso de uso y reglas de negocio |
| `infraestructura/` | Repositorios, seguridad, validación      |
| `interfaces/`      | Controladores y rutas                     |

Dependencias: `interfaces` → `aplicacion` → `infraestructura` → `dominio`. Cualquiera puede usar `compartido/`.

**A qué caso de uso pasa cada módulo de `anteriores/`:**

| Módulo        | Casos de uso                      |
| -------------- | --------------------------------- |
| turnos-cliente | CU-13, CU-17                      |
| turnos         | CU-14, CU-15, CU-16, CU-18, CU-23 |
| clientes       | CU-19, CU-22                      |
| empleados      | CU-07, CU-31                      |
| servicios      | CU-09, CU-12                      |

---

## 3. Forma de trabajar cada caso de uso

1. Crear la rama `cuXX-nombre` a partir de `main`.
2. Poner el código en `backend/src/casos-de-uso/CU-XX-nombre/`.
3. Agregar el SQL en `backend/sql/` y como sección nueva de `bksoft-casos-de-uso.sql`.
4. Escribir las pruebas en `backend/tests/cuXX-nombre/` y en `tests/integracion/`.
5. Antes de unir: `npx tsc --noEmit`, `npm test` y la prueba contra Postgres local.
6. Entregar la documentación en un zip con las carpetas 0 a 8.
7. Correr el SQL en Supabase, unir a `main` y verificar Render y Vercel.

> El código se entrega como `.bundle` (ver [comandos git.md](<comandos%20git.md#4-aplicar-un-bundle-que-te-pasaron>)).

---

## 4. Convenciones

- Nombres en español, kebab-case y sin ñ. Los sufijos van con punto: `sesion.entidad.ts`, `verificar-sesion.middleware.ts`.
- Columnas id: `id_` + nombre de la tabla en singular (`id_usuario`, `id_cliente`, `id_sesion_revocada`).
- Lo que usan varios casos de uso va en `compartido/`; lo de uno solo va dentro de ese caso de uso.
- Imports relativos con extensión `.ts` (TypeScript 6, CommonJS, `rewriteRelativeImportExtensions`).
- Cada caso de uso tiene su clase de error con `codigo` y `estadoHttp`; el front recibe `{ codigo, message, ...datos }`.
- "Gestionar" es el verbo para los casos de uso de alta, modificación y baja.

> ⚠️ **Errores frecuentes al copiar:** nombres mal escritos, archivos en la carpeta equivocada y bundles o zips commiteados por error. Los `.bundle` van fuera del repo (`../bundles/`).

---

## 5. Pruebas

| Tipo                                               | Comando                      | Cantidad                                                       |
| -------------------------------------------------- | ---------------------------- | -------------------------------------------------------------- |
| Unitarias (Jest + ts-jest, repositorios simulados) | `npm test`                 | 111 (CU-02 43 · CU-03 22 · CU-04 20 · CU-05 13 · CU-06 13) |
| Integración (Supertest + PostgreSQL local)        | `npm run test:integracion` | 38 (CU-03 12 · CU-04 10 · CU-05 8 · CU-06 8)                |

- `tests/setup-env.ts` copia `TEST_DATABASE_URL` a `DATABASE_URL`. Sin esa variable, las pruebas de integración se saltean.
- `jest.config.js` tiene `clearMocks: true`.

---

## 6. Base de datos

- SQL acumulado por caso de uso: `bksoft-casos-de-uso.sql` (9 tablas). Se prueba sobre una base vacía.
- **Catálogos:** `estados_cuenta` (1 pendiente, 2 activo, 3 inactivo, 4 bloqueado), `estados_token` (1 activo, 2 expirado, 3 utilizado) y `tipos_token` (1 activacion, 2 recuperacion). Los helpers están en `compartido/catalogos.ts`.
- **CU-04:** columna `clientes.foto_perfil`.
- **CU-06:** columna `usuarios.version_sesion` y tabla `sesiones_revocadas`.
- En Supabase, `clientes` tiene columnas de compatibilidad (`id`, `id_clientes`, `telefono`, `email`, `created_at`) que usa el módulo de turnos.
- `turnos.fecha` es TIMESTAMPTZ: armar siempre la fecha con `-03:00`.

---

## 7. Endpoints

| Caso de uso      | Endpoints                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| CU-01            | `POST /registro`, `/verificar-cuenta`, `/reenviar-codigo`, `/registro/google/verificar`, `/registro/google`                             |
| CU-02            | `POST /login`, `POST /login/google`, `GET /sesion`                                                                                          |
| CU-03            | `POST /recuperar-contrasena`, `POST /restablecer-contrasena`                                                                                  |
| CU-04            | `GET` y `PUT /cuenta/perfil`, `PUT` y `DELETE /cuenta/foto`                                                                               |
| CU-05            | `PUT /cuenta/contrasena` (devuelve un token nuevo)                                                                                              |
| CU-06            | `POST /logout`, `POST /logout/todos`                                                                                                          |
| Anteriores       | `GET /mis-turnos`, `GET /mis-turnos/disponibilidad`, `POST /mis-turnos`; `/turnos`, `/servicios`, `/empleados`, `/cliente/clientes` |
| Procesos diarios | node-cron a las 09:00 + GitHub Actions a las 12:00 UTC (`POST /procesos-diarios/ejecutar` con `Bearer PROCESOS_SECRETO`)                      |

**Errores del CU-02:** `DATOS_INVALIDOS` 400 · `CREDENCIALES_INVALIDAS` 401 · `CUENTA_PENDIENTE` 403 · `CUENTA_NO_HABILITADA` 403 · `CUENTA_INACTIVA` 403 (con WhatsApp) · `DEMASIADOS_INTENTOS` 429 · `GOOGLE_NO_REGISTRADO` 404 · `GOOGLE_TOKEN_INVALIDO` 401.

**Sesión (CU-06):** cualquier ruta protegida responde `401 SESION_INVALIDA` si el token fue cerrado, si su versión es vieja o si la cuenta no está activa.

---

## 8. Pendientes conocidos

- **CU-07:**
  - login de empleados;
  - activar el guardia de sus paneles (`EMPLEADOS_EXIGEN_SESION = true` en `guardia-sesion.js`);
  - proteger los endpoints anteriores (`/empleados`, `/clientes`, `/turnos`, alta y baja de `/servicios`), que hoy no piden sesión.
- Reprogramar y Cancelar turno no tienen funcionalidad.
- El programador viejo de recordatorios (`anteriores/turnos`) tiene un cron de prueba sin iniciar: hay que reemplazarlo por una tarea de `procesos-diarios` (CU-23).
- `compartido/whatsapp/twilio.cliente.ts` imprime el SID y el largo del token en la consola: hay que quitarlo.
- `env.ts` tiene una contraseña de base local como valor por defecto: conviene quitarla.
- Hoy el desbloqueo y la reactivación de cuentas se hacen por SQL (CU-26

# Backend: estructura por casos de uso (estado al 2026-12-26)

Resumen para continuar en otro chat.

## Numeración de casos de uso (orden de prioridad acordado, 39 tarjetas en Trello)

Fase 1 Cuenta: CU-01 Registrarse (incluye Activar cuenta) ✅, CU-02 Iniciar sesión ✅, CU-03 Recuperar contraseña, CU-04 Modificar perfil (incluye foto), CU-05 Cambiar contraseña, CU-06 Cerrar sesión.
Fase 2 Datos base: CU-07 Gestionar empleados, CU-08 Modificar permisos de usuarios, CU-09 Gestionar servicios, CU-10 Configurar datos del negocio, CU-11 Bloquear agenda.
Fase 3 Turnos: CU-12 Consultar servicios y precios, CU-13 Solicitar turno (incluye Pagar seña), CU-14 Confirmar turno, CU-15 Cancelar turno (extend Devolver seña), CU-16 Reprogramar turno, CU-17 Consultar mis turnos, CU-18 Consultar agenda, CU-19 Registrar cliente.
Fase 4: CU-20 Marcar turno como atendido, CU-21 Realizar cobros, CU-22 Consultar clientes.
Fase 5: CU-23 Enviar recordatorio de turno, CU-24 Marcar turnos como ausentes, CU-25 Bloquear cuenta por inactividad (ya programado en CU-02), CU-26 Reactivar cuenta.
Fase 6: CU-27 Gestionar productos, CU-28 Registrar movimiento de stock, CU-29 Consultar inventario, CU-30 Avisar stock bajo.
Fase 7: CU-31 Consultar empleados, CU-32 Gestionar promociones, CU-33 Consultar promociones, CU-34 Registrar egreso, CU-35 Consultar reportes, CU-36 Consultar auditoría, CU-37 Enviar resumen diario, CU-38 Depurar datos vencidos, CU-39 Marcar servicio como favorito.

## Reorganización del 2026-12-26 (entregada como reorganizar-backend.patch; pendiente de que el usuario la aplique y suba)

Probada: tsc sin errores, 43 pruebas OK y prueba de punta a punta contra Postgres local (login, perfil, foto, contraseña, mis turnos, disponibilidad, reserva, CRUD viejos, procesos diarios). Las rutas HTTP no cambiaron, el frontend no se toca.

```
backend/
├── src/
│   ├── configuracion/          db.ts, env.ts
│   ├── compartido/             lo que usan varios CU (LEEME.md)
│   │   ├── catalogos.ts        (antes configuracion/catalogos.ts)
│   │   ├── sesion/             token-sesion.util.ts, verificar-sesion.middleware.ts, sesion.tipos.ts (ContenidoToken),
│   │   │                       actividad.repositorio.ts (registrarActividadDiaria, RN5; salió del repo del CU-02)
│   │   ├── email/              correo.servicio.ts (único; se borró la copia de turnos-cliente)
│   │   └── whatsapp/           twilio.cliente.ts, whatsapp.servicio.ts (antes en turnos/)
│   ├── procesos-diarios/       tareas diarias (CU-25 hoy; luego CU-23, CU-24, CU-30, CU-37, CU-38)
│   ├── casos-de-uso/
│   │   ├── CU-01-registrar-usuario/   (se mantuvo el nombre)
│   │   ├── CU-02-iniciar-sesion/      (sesion.entidad.ts reexporta ContenidoToken desde compartido)
│   │   ├── CU-04-modificar-perfil/    GET /cuenta/perfil, PUT y DELETE /cuenta/foto; ErrorPerfil; perfil.repositorio, perfil.validaciones
│   │   ├── CU-05-cambiar-contrasena/  PUT /cuenta/contrasena; ErrorCambioContrasena; contrasena.repositorio, contrasena.validaciones
│   │   └── anteriores/                clientes, empleados, servicios, turnos, turnos-cliente (LEEME.md con a qué CU pasa cada uno)
│   ├── app.ts   server.ts
├── tests/  (tsconfig.json propio, setup-env.ts, cu02-iniciar-sesion/)
├── sql/
└── jest.config.js
```

- CU-03-cuenta-cliente ya no existe: se dividió en CU-04 y CU-05.
- CU-06 Cerrar sesión no tiene carpeta (se resuelve en el front borrando el token), salvo que se agregue POST /logout para auditoría.
- Mapeo de anteriores: turnos-cliente → CU-13 y CU-17; turnos → CU-14/15/16/18/23; clientes → CU-19 y CU-22; empleados → CU-07 y CU-31; servicios → CU-09 y CU-12.
- Forma de trabajar cada CU: rama `cuXX-nombre`, carpeta en casos-de-uso, SQL en backend/sql + sección en bksoft-casos-de-uso.sql, tests en tests/cuXX-..., `npx tsc --noEmit` y `npm test` antes de unir a main.

Dentro de cada caso de uso: `dominio/`, `aplicacion/`, `infraestructura/` (repositorios, seguridad, validacion, ...), `interfaces/` (controladores, rutas). Dependencias: interfaces → aplicacion → infraestructura → dominio; cualquiera puede usar compartido/.

## Convenciones acordadas

- Nombres en español, kebab-case, sin ñ. Los sufijos van con punto (`sesion.entidad.ts`, `verificar-sesion.middleware.ts`).
  - Errores frecuentes del usuario al copiar: nombres mal escritos, zip descomprimido dentro de backend/src o en una subcarpeta, archivo en la carpeta equivocada (tests/cu02-.../tsconfig.json). Los zip y patch van en la raíz del repo.
- Lo que usan varios CU va en `compartido/`; lo de un solo CU va dentro del CU (se aceptan copias chicas, ej. contrasena.util.ts).
- Imports relativos con extensión `.ts` (TypeScript 6, CommonJS, `rewriteRelativeImportExtensions`). `npm run dev` = `tsx watch src/server.ts`.
- Errores de cada CU: clase propia con `codigo` y `estadoHttp`; el front recibe `{ codigo, message, ...datos }`.
- Antes de entregar: `npx tsc --noEmit`, `npm test` y prueba contra Postgres local.
- Entregas de código: patch (git diff -M contra origin/main) verificado con `git apply --check`.
- En otra PC: `git clone`, `cd backend`, `npm install`, copiar `.env` a backend/.

## Pruebas (Jest)

- jest 30.5.2, ts-jest 29.4.15, @types/jest 30.0.0. Script `"test": "jest"`. tests/tsconfig.json extiende ../tsconfig.json (types node + jest) para que VS Code no marque errores.
- CU-02: 43 pruebas unitarias (repositorios simulados con jest.mock).
- Pendiente: test de integración del CU-02; pruebas de CU-01, CU-04 y CU-05.

## Base de datos (Supabase)

- Esquema completo actual: `claude/bksoft-esquema-completo-supabase.sql`.
- SQL solo por casos de uso (acumulativo): `claude/bksoft-casos-de-uso.sql`. La base local del usuario quedó creada con este (7 tablas, sin turnos).
- `clientes` en Supabase tiene columnas de compatibilidad (`id`, `id_clientes`, `telefono`, `email`, `created_at`) que usa el módulo de turnos.
- `turnos.fecha` es TIMESTAMPTZ; siempre armar la fecha con `-03:00`.
- Catálogos: `estados_cuenta` (1 pendiente, 2 activo, 3 inactivo, 4 bloqueado) y `estados_token` (1 activo, 2 expirado, 3 utilizado). Funciones `idEstadoCuenta(...)`, `columnaEstadoCuenta()` etc. en `compartido/catalogos.ts`.

## Endpoints

- CU-01: POST /registro, /verificar-cuenta, /reenviar-codigo, /registro/google/verificar, /registro/google.
- CU-02: POST /login, POST /login/google, GET /sesion. Errores: DATOS_INVALIDOS 400, CREDENCIALES_INVALIDAS 401, CUENTA_PENDIENTE 403, CUENTA_NO_HABILITADA 403, CUENTA_INACTIVA 403 (con whatsapp), DEMASIADOS_INTENTOS 429, GOOGLE_NO_REGISTRADO 404, GOOGLE_TOKEN_INVALIDO 401. RN4 5 intentos → 15 min; RN5 6 meses → Inactivo, aviso 30 días antes.
- CU-04: GET /cuenta/perfil, PUT /cuenta/foto, DELETE /cuenta/foto. CU-05: PUT /cuenta/contrasena.
- Anteriores: GET /mis-turnos, GET /mis-turnos/disponibilidad, POST /mis-turnos; /turnos, /servicios, /empleados, /cliente/clientes.
- Procesos diarios: node-cron 09:00 + GitHub Actions 12:00 UTC (POST /procesos-diarios/ejecutar con Bearer PROCESOS_SECRETO).

## Pendientes conocidos

- CU-04 Modificar perfil: falta editar nombre, apellido y celular (botones "Editar" de Perfil sin funcionalidad).
- Reprogramar y Cancelar turno sin funcionalidad.
- Programador viejo de recordatorios (anteriores/turnos) con cron de prueba sin iniciar: reemplazarlo por una tarea en procesos-diarios (CU-23).
- compartido/whatsapp/twilio.cliente.ts imprime SID/TOKEN len en consola (quitar).
- env.ts tiene una contraseña de base local como valor por defecto (convendría quitarla).
- Login de empleados: queda para CU-07 Gestionar empleados. El desbloqueo hoy es por SQL.
