
# BK SOFT — Dependencias (npm)

> Revisado contra `backend/package.json` (rama `cu06-cerrar-sesion`, diciembre 2026).

## Índice

1. [Ver las dependencias instaladas](#1-ver-las-dependencias-instaladas)
2. [En otra PC, después de clonar el repo](#2-en-otra-pc-después-de-clonar-el-repo)
3. [Scripts de package.json](#3-scripts-de-packagejson)
4. [Qué instala npm install](#4-qué-instala-npm-install)
5. [Frontend](#5-frontend)

---

## 1. Ver las dependencias instaladas

```bash
cd backend
npm ls --depth=0      # lista lo instalado en el proyecto (sin las subdependencias)
npm outdated          # muestra cuáles tienen versión nueva
npm ls -g --depth=0   # lista lo instalado de forma global en la PC
```

> ⚠️ No corras `npm audit fix --force`: puede actualizar paquetes a versiones incompatibles y romper el proyecto.

---

## 2. En otra PC, después de clonar el repo

Es lo único que hace falta:

```bash
git clone https://github.com/Kelm-Ismael/seminario.git
cd seminario/backend
npm install    # instala TODO lo que figura en package.json (no hace falta instalar uno por uno)
```

Copiá el archivo **`.env`** dentro de `backend/` (no está en GitHub) y después:

```bash
npm run dev    # levanta el servidor en http://localhost:3000
```

---

## 3. Scripts de package.json

| Comando                      | Qué hace                                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------------ |
| `npm run dev`              | Levanta el servidor y lo recarga al guardar (`tsx watch src/server.ts`)                              |
| `npm test`                 | Pruebas unitarias con Jest (111), sin las de integración                                              |
| `npm run test:integracion` | Pruebas de integración (38). Necesita `TEST_DATABASE_URL` apuntando a un PostgreSQL **local** |
| `npm run build`            | Compila TypeScript a `dist/`                                                                         |
| `npm start`                | Corre la versión compilada (`node dist/server.js`), la que usa Render                               |

---

## 4. Qué instala npm install

### Producción (la app los necesita para correr)

| Paquete        | Para qué                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------ |
| `express`    | Servidor y endpoints (`POST /login`, `/registro`, etc.)                                |
| `cors`       | Permite que el frontend llame a la API desde otro origen                                   |
| `pg`         | Conexión a PostgreSQL                                                                     |
| `dotenv`     | Carga las variables del archivo `.env`                                                   |
| `bcryptjs`   | Encripta y compara contraseñas                                                            |
| `nodemailer` | Envío de correos por Gmail (códigos y avisos). Si existe `BREVO_API_KEY`, se usa Brevo |
| `twilio`     | Avisos por WhatsApp                                                                        |
| `node-cron`  | Proceso diario de las 09:00 (inactividad y borrado de sesiones cerradas vencidas)          |
| `uuid`       | Genera identificadores únicos                                                             |

### Desarrollo (solo mientras se programa)

| Paquete                                | Para qué                                                                      |
| -------------------------------------- | ------------------------------------------------------------------------------ |
| `typescript`                         | Compilador de TypeScript                                                       |
| `tsx`                                | Ejecuta los `.ts` directo y recarga solo (`npm run dev`)                   |
| `jest`, `ts-jest`, `@types/jest` | Pruebas unitarias y de integración (`npm test`)                             |
| `supertest`, `@types/supertest`    | Llama a los endpoints en las pruebas de integración                           |
| `ts-node-dev`                        | Alternativa a `tsx` (no se usa en los scripts)                               |
| `browser-sync`                       | Recarga el navegador al guardar                                                |
| `@types/...`                         | Tipos de TS de: node, express, cors, pg, bcryptjs, nodemailer, node-cron, uuid |

### Si alguna vez hay que armar el backend desde cero (sin package.json)

```bash
npm init -y
npm install express cors pg dotenv bcryptjs nodemailer twilio node-cron uuid
npm install -D typescript tsx jest ts-jest supertest @types/jest @types/supertest \
  @types/node @types/express @types/cors @types/pg @types/bcryptjs @types/nodemailer \
  @types/node-cron @types/uuid
```

---

## 5. Frontend

No necesita instalación: el backend sirve las páginas en http://localhost:3000.

Opcional: `frontend/package.json` solo trae `browser-sync` para recargar el navegador.

```bash
cd frontend
npm install
```
