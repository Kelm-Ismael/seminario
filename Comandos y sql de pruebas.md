# BK SOFT — Comandos y SQL para probar cada caso de uso

> Actualizado: **CU-01 a CU-06**. La instalación de dependencias está en [npm install.md](<npm%20install.md>).

## Índice

0. [Datos fijos (catálogos)](#0-datos-fijos-catálogos)
1. [Verificar el backend](#1-verificar-el-backend)
2. [Páginas en el navegador](#2-páginas-en-el-navegador)
3. [Utilidades](#3-utilidades)
4. [CU-01 Registrarse](#4-cu-01-registrarse)
5. [CU-02 Iniciar sesión](#5-cu-02-iniciar-sesión)
6. [CU-03 Recuperar contraseña](#6-cu-03-recuperar-contraseña)
7. [CU-04 Modificar perfil](#7-cu-04-modificar-perfil)
8. [CU-05 Cambiar contraseña](#8-cu-05-cambiar-contraseña)
9. [CU-06 Cerrar sesión](#9-cu-06-cerrar-sesión)
10. [Resumen general y auditoría](#10-resumen-general-y-auditoría)
11. [Reiniciar y borrar datos](#11-reiniciar-y-borrar-datos)

### Cómo usarlo

- Los comandos (`npm`, `curl`, `node`) van en **Git Bash**.
- El SQL va en **Supabase** (SQL Editor) o en **pgAdmin**.
- Cambiá `'cliente@correo.com'` por el email de la cuenta que estás probando.
- Supabase muestra **solo el resultado de la última consulta**: seleccioná una consulta y ejecutá solo esa.
- Las consultas que **modifican datos** (`UPDATE`, `DELETE`) están comentadas con `--`. Sacale el `--` solo a la que quieras usar.

---

## 0. Datos fijos (catálogos)

| Catálogo          | Valores                                              |
| ------------------ | ---------------------------------------------------- |
| Estados de cuenta  | 1 pendiente · 2 activo · 3 inactivo · 4 bloqueado |
| Estados de código | 1 activo · 2 expirado · 3 utilizado                |
| Tipos de código   | 1 activacion (CU-01) · 2 recuperacion (CU-03)       |

```sql
SELECT * FROM estados_cuenta ORDER BY 1;
SELECT * FROM estados_token  ORDER BY 1;
SELECT * FROM tipos_token    ORDER BY 1;
```

---

## 1. Verificar el backend

Desde la carpeta `backend`:

| Comando                                                   | Qué hace                                                                                            |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `npx tsc --noEmit && echo "SIN ERRORES DE COMPILACION"` | Controla errores de TypeScript                                                                       |
| `npm test`                                              | Pruebas unitarias con Jest: **111** (CU-02 43 · CU-03 22 · CU-04 20 · CU-05 13 · CU-06 13) |
| `npm run dev`                                           | Levanta el servidor en http://localhost:3000                                                         |
| `npx jest tests/cu06-cerrar-sesion`                     | Corre las pruebas de un solo caso de uso                                                             |

Pruebas de integración (opcional): **38 casos** (CU-03 12 · CU-04 10 · CU-05 8 · CU-06 8).

```bash
TEST_DATABASE_URL=postgresql://postgres:TU_CLAVE@localhost:5432/bksoft npm run test:integracion
```

> ⚠️ **Solo contra un PostgreSQL LOCAL, nunca Supabase.** Esa base local tiene que tener corrido `bksoft-casos-de-uso.sql`.

---

## 2. Páginas en el navegador

Con `npm run dev` corriendo:

| Página                                                                      | Dirección                                                                                       |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Inicio                                                                       | http://localhost:3000/index.html                                                                 |
| Registrarse (CU-01)                                                          | http://localhost:3000/casos-de-uso/cu01-registrar-usuario/registro/registro.html                 |
| Confirmar cuenta (CU-01)                                                     | http://localhost:3000/casos-de-uso/cu01-registrar-usuario/confirmar-cuenta/confirmar-cuenta.html |
| Iniciar sesión (CU-02) — desde ahí, "¿Olvidaste tu contraseña?" = CU-03 | http://localhost:3000/casos-de-uso/cu02-iniciar-sesion/login/login.html                          |
| Panel del cliente                                                            | http://localhost:3000/casos-de-uso/panel-cliente/clientes/clientes.html                          |
| Perfil (CU-04, CU-05, CU-06)                                                 | http://localhost:3000/casos-de-uso/panel-cliente/perfil/perfil.html                              |

---

## 3. Utilidades

**Generar una clave secreta** (`SESION_SECRETO` o `PROCESOS_SECRETO` del `.env`). Devuelve unos 96 caracteres: copialo al `.env` y no lo compartas.

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**Hashear una contraseña a mano** (para pegarla en un `UPDATE`):

```bash
node -e "console.log(require('bcryptjs').hashSync('Nueva1234', 10))"
```

**Guardar el token de sesión en `$TOKEN`** (lo usan los `curl` del CU-04 al CU-06):

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/login -H "Content-Type: application/json" \
  -d '{"email":"cliente@correo.com","password":"Clave1234"}' | node -pe "JSON.parse(require('fs').readFileSync(0)).token")
echo $TOKEN

# Ver la sesión actual
curl -i http://localhost:3000/sesion -H "Authorization: Bearer $TOKEN"
```

**Cambiar la contraseña de un usuario desde SQL.** `crypt` necesita la extensión pgcrypto: en Supabase ya viene; en pgAdmin, si falla, corré antes `CREATE EXTENSION IF NOT EXISTS pgcrypto;`.

```sql
-- UPDATE usuarios
-- SET password_hash = crypt('Nueva1234', gen_salt('bf', 10)),
--     intentos_fallidos = 0,
--     bloqueado_hasta = NULL
-- WHERE email = 'cliente@correo.com';
```

---

## 4. CU-01 Registrarse

### curl

```bash
# Registro
curl -i -X POST http://localhost:3000/registro -H "Content-Type: application/json" \
  -d '{"email":"cliente@correo.com","password":"Clave1234","nombre":"Test","apellido":"Prueba","fecha_nacimiento":"2000-01-01","celular":"+543794000000"}'

# Reenviar código
curl -i -X POST http://localhost:3000/reenviar-codigo -H "Content-Type: application/json" \
  -d '{"email":"cliente@correo.com"}'

# Verificar cuenta
curl -i -X POST http://localhost:3000/verificar-cuenta -H "Content-Type: application/json" \
  -d '{"email":"cliente@correo.com","codigo":"EL_CODIGO_QUE_TE_LLEGO"}'
```

### SQL

```sql
-- Ver todo
SELECT * FROM usuarios;
SELECT * FROM clientes;
SELECT * FROM tokens_verificacion;
SELECT * FROM aceptaciones_terminos;

-- Cada usuario con su cliente y su estado (los id tienen que coincidir)
SELECT u.id_usuario, u.email, e.nombre AS estado, c.id_cliente, c.nombre, c.apellido, u.fecha_registro
FROM usuarios u
JOIN estados_cuenta e USING (id_estado_cuenta)
JOIN clientes c ON c.id_cliente = u.id_usuario
ORDER BY u.id_usuario;

-- Usuarios SIN fila en clientes (no debería haber ninguno)
SELECT u.id_usuario, u.email, e.nombre AS estado
FROM usuarios u
JOIN estados_cuenta e USING (id_estado_cuenta)
LEFT JOIN clientes c ON c.id_cliente = u.id_usuario
WHERE c.id_cliente IS NULL;

-- Clientes registrados con Google (no tienen contraseña propia)
SELECT u.id_usuario, u.email, e.nombre AS estado, c.id_google_sso,
       (u.password_hash IS NULL) AS sin_contrasena
FROM usuarios u
JOIN estados_cuenta e USING (id_estado_cuenta)
JOIN clientes c ON c.id_cliente = u.id_usuario
WHERE c.id_google_sso IS NOT NULL;

-- Códigos de ACTIVACIÓN con su estado (el más nuevo primero)
SELECT t.id_token, u.email, t.token_validacion, e.nombre AS estado,
       t.intentos_fallidos, t.creado_en, t.token_expira
FROM tokens_verificacion t
JOIN usuarios u ON u.id_usuario = t.usuario_id
JOIN estados_token e USING (id_estado_token)
WHERE t.id_tipo_token = 1
ORDER BY t.id_token DESC;

-- Aceptación de términos de cada usuario
SELECT u.email, a.version_terminos, a.version_politica, a.fecha_hora
FROM aceptaciones_terminos a
JOIN usuarios u ON u.id_usuario = a.usuario_id
ORDER BY a.fecha_hora DESC;
```

---

## 5. CU-02 Iniciar sesión

### curl

```bash
# Iniciar sesión
curl -i -X POST http://localhost:3000/login -H "Content-Type: application/json" \
  -d '{"email":"cliente@correo.com","password":"Clave1234"}'

# Proceso diario (aviso y bloqueo por inactividad + borra las sesiones cerradas vencidas del CU-06).
# Corre solo a las 09:00 si el servidor está prendido. Para probarlo en cualquier momento:
curl -X POST "http://localhost:3000/procesos-diarios/ejecutar?forzar=1" -H "Authorization: Bearer TU_PROCESOS_SECRETO"
```

### SQL

```sql
-- Estado del login de cada usuario
SELECT u.id_usuario, u.email, e.nombre AS estado, u.intentos_fallidos, u.bloqueado_hasta,
       u.ultima_actividad, u.aviso_inactividad_enviado
FROM usuarios u
JOIN estados_cuenta e USING (id_estado_cuenta)
ORDER BY u.id_usuario;

-- Eventos de inicio de sesión (el más nuevo primero)
SELECT l.fecha_evento, u.email, l.evento
FROM log_auditoria l
JOIN usuarios u ON u.id_usuario = l.cliente_id
WHERE l.evento LIKE 'inicio_sesion%' OR l.evento LIKE '%bloqueo%'
   OR l.evento IN ('aviso_inactividad', 'reactivacion_cuenta')
ORDER BY l.fecha_evento DESC;
```

**Pruebas de estados** (sacale el `--` a la que uses):

```sql
-- 5c Cuenta pendiente:
-- UPDATE usuarios SET id_estado_cuenta = 1 WHERE email = 'cliente@correo.com';
-- 5d Cuenta bloqueada por el administrador:
-- UPDATE usuarios SET id_estado_cuenta = 4 WHERE email = 'cliente@correo.com';
-- Volver a activa:
-- UPDATE usuarios SET id_estado_cuenta = 2 WHERE email = 'cliente@correo.com';

-- Quitar el bloqueo temporal por 5 intentos fallidos:
-- UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE email = 'cliente@correo.com';
```

**Pruebas de inactividad (RN5):**

```sql
-- Simular 7 meses sin actividad (al iniciar sesión pasa a Inactivo):
-- UPDATE usuarios SET ultima_actividad = NOW() - INTERVAL '7 months' WHERE email = 'cliente@correo.com';

-- Simular que faltan menos de 30 días (el proceso diario manda el aviso por email):
-- UPDATE usuarios SET ultima_actividad = NOW() - INTERVAL '5 months 10 days', aviso_inactividad_enviado = NULL
-- WHERE email = 'cliente@correo.com';

-- Reactivar la cuenta:
-- SELECT reactivar_cuenta('cliente@correo.com');
```

---

## 6. CU-03 Recuperar contraseña

### curl

```bash
# 1) Pedir el código (la respuesta es siempre la misma, exista o no el email: RN1)
curl -i -X POST http://localhost:3000/recuperar-contrasena -H "Content-Type: application/json" \
  -d '{"email":"cliente@correo.com"}'

# 2) Restablecer con el código que llegó por email (o el que muestra el SQL de abajo)
curl -i -X POST http://localhost:3000/restablecer-contrasena -H "Content-Type: application/json" \
  -d '{"email":"cliente@correo.com","codigo":"123456","nueva":"Nueva1234"}'
```

### SQL

```sql
-- Códigos de RECUPERACIÓN (el más nuevo primero). Sirve para ver el código sin email.
SELECT t.id_token, u.email, t.token_validacion AS codigo, e.nombre AS estado,
       t.intentos_fallidos, t.creado_en, t.token_expira,
       (t.token_expira < NOW()) AS vencido
FROM tokens_verificacion t
JOIN usuarios u ON u.id_usuario = t.usuario_id
JOIN estados_token e USING (id_estado_token)
WHERE t.id_tipo_token = 2
ORDER BY t.id_token DESC;

-- Eventos del CU-03
SELECT l.fecha_evento, u.email, l.evento
FROM log_auditoria l
JOIN usuarios u ON u.id_usuario = l.cliente_id
WHERE l.evento IN ('solicitud_recuperacion', 'recuperacion_contrasena')
ORDER BY l.fecha_evento DESC;

-- Probar el código vencido (RN2: 15 minutos)
-- UPDATE tokens_verificacion SET token_expira = NOW() - INTERVAL '1 minute', creado_en = NOW() - INTERVAL '20 minutes'
-- WHERE usuario_id = (SELECT id_usuario FROM usuarios WHERE email = 'cliente@correo.com')
--   AND id_tipo_token = 2 AND id_estado_token = 1;

-- Saltear la espera de 60 segundos para pedir otro código (RN4)
-- UPDATE tokens_verificacion SET creado_en = NOW() - INTERVAL '2 minutes'
-- WHERE usuario_id = (SELECT id_usuario FROM usuarios WHERE email = 'cliente@correo.com')
--   AND id_tipo_token = 2 AND id_estado_token = 1;
```

---

## 7. CU-04 Modificar perfil

> Necesita `$TOKEN` (ver [Utilidades](#3-utilidades)).

### curl

```bash
# Ver el perfil
curl -i http://localhost:3000/cuenta/perfil -H "Authorization: Bearer $TOKEN"

# Modificar nombre, apellido y celular
curl -i -X PUT http://localhost:3000/cuenta/perfil -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"nombre":"Ana","apellido":"Paz","celular":"+5493794123456"}'

# Quitar la foto
curl -i -X DELETE http://localhost:3000/cuenta/foto -H "Authorization: Bearer $TOKEN"
```

### SQL

```sql
-- Datos personales y si tiene foto (la foto es muy larga: solo se muestra el tamaño)
SELECT c.id_cliente, u.email, c.nombre, c.apellido, c.celular, c.fecha_nacimiento,
       (c.foto_perfil IS NOT NULL) AS tiene_foto,
       LENGTH(c.foto_perfil) AS tamano_foto
FROM clientes c
JOIN usuarios u ON u.id_usuario = c.id_cliente
ORDER BY c.id_cliente;

-- Eventos del CU-04
SELECT l.fecha_evento, u.email, l.evento
FROM log_auditoria l
JOIN usuarios u ON u.id_usuario = l.cliente_id
WHERE l.evento IN ('modificacion_datos_personales', 'cambio_foto_perfil', 'eliminacion_foto_perfil')
ORDER BY l.fecha_evento DESC;

-- Quitar la foto desde SQL
-- UPDATE clientes SET foto_perfil = NULL
-- WHERE id_cliente = (SELECT id_usuario FROM usuarios WHERE email = 'cliente@correo.com');
```

---

## 8. CU-05 Cambiar contraseña

> Necesita `$TOKEN` (ver [Utilidades](#3-utilidades)).

### curl

```bash
# Cambiar la contraseña (devuelve un token nuevo: las otras sesiones se cierran, CU-06 RN9)
curl -i -X PUT http://localhost:3000/cuenta/contrasena -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"actual":"Clave1234","nueva":"Nueva1234"}'

# Errores esperados: contraseña actual incorrecta y nueva débil
curl -i -X PUT http://localhost:3000/cuenta/contrasena -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"actual":"Mala1234","nueva":"Nueva1234"}'
curl -i -X PUT http://localhost:3000/cuenta/contrasena -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"actual":"Clave1234","nueva":"clave"}'
```

### SQL

```sql
-- Eventos del CU-05 y estado del login después del cambio
SELECT l.fecha_evento, u.email, l.evento, u.intentos_fallidos, u.bloqueado_hasta, u.version_sesion
FROM log_auditoria l
JOIN usuarios u ON u.id_usuario = l.cliente_id
WHERE l.evento = 'cambio_contrasena'
ORDER BY l.fecha_evento DESC;

-- Volver a la contraseña de prueba Clave1234 (para repetir la prueba)
-- UPDATE usuarios SET password_hash = crypt('Clave1234', gen_salt('bf', 10))
-- WHERE email = 'cliente@correo.com';
```

---

## 9. CU-06 Cerrar sesión

> Necesita `$TOKEN` (ver [Utilidades](#3-utilidades)).

### curl

```bash
# Cerrar esta sesión
curl -i -X POST http://localhost:3000/logout -H "Authorization: Bearer $TOKEN"

# El mismo token ya no sirve -> 401 SESION_INVALIDA
curl -i http://localhost:3000/sesion -H "Authorization: Bearer $TOKEN"

# Cerrar la sesión en todos los dispositivos (antes, sacá otro $TOKEN)
curl -i -X POST http://localhost:3000/logout/todos -H "Authorization: Bearer $TOKEN"
```

### SQL

```sql
-- Sesiones cerradas que todavía no vencieron
SELECT s.id_sesion_revocada, u.email, s.revocada_en, s.expira_en,
       (s.expira_en < NOW()) AS vencida
FROM sesiones_revocadas s
JOIN usuarios u ON u.id_usuario = s.id_cliente
ORDER BY s.revocada_en DESC;

-- Versión de sesión de cada usuario (sube con "todos los dispositivos", CU-03 y CU-05)
SELECT id_usuario, email, version_sesion
FROM usuarios
ORDER BY id_usuario;

-- Eventos del CU-06
SELECT l.fecha_evento, u.email, l.evento
FROM log_auditoria l
JOIN usuarios u ON u.id_usuario = l.cliente_id
WHERE l.evento IN ('cierre_sesion', 'cierre_sesion_todos')
ORDER BY l.fecha_evento DESC;

-- Cerrar TODAS las sesiones de un usuario desde SQL (por ejemplo, celular perdido)
-- UPDATE usuarios SET version_sesion = version_sesion + 1 WHERE email = 'cliente@correo.com';

-- Borrar a mano las sesiones cerradas que ya vencieron (lo hace el proceso diario)
-- DELETE FROM sesiones_revocadas WHERE expira_en < NOW();
```

---

## 10. Resumen general y auditoría

```sql
-- Últimos 50 eventos de todos los casos de uso
SELECT l.id_log, l.fecha_evento, u.email, l.evento
FROM log_auditoria l
JOIN usuarios u ON u.id_usuario = l.cliente_id
ORDER BY l.fecha_evento DESC
LIMIT 50;

-- Cantidad de eventos por tipo
SELECT evento, COUNT(*) AS cantidad, MAX(fecha_evento) AS ultimo
FROM log_auditoria
GROUP BY evento
ORDER BY cantidad DESC;

-- Ficha completa de una cuenta
SELECT u.id_usuario, u.email, e.nombre AS estado, c.nombre, c.apellido, c.celular,
       (u.password_hash IS NULL) AS cuenta_google, u.intentos_fallidos, u.bloqueado_hasta,
       u.ultima_actividad, u.version_sesion, (c.foto_perfil IS NOT NULL) AS tiene_foto
FROM usuarios u
JOIN estados_cuenta e USING (id_estado_cuenta)
LEFT JOIN clientes c ON c.id_cliente = u.id_usuario
WHERE u.email = 'cliente@correo.com';

-- Cuántas filas tiene cada tabla
SELECT 'usuarios' AS tabla, COUNT(*) FROM usuarios
UNION ALL SELECT 'clientes', COUNT(*) FROM clientes
UNION ALL SELECT 'tokens_verificacion', COUNT(*) FROM tokens_verificacion
UNION ALL SELECT 'aceptaciones_terminos', COUNT(*) FROM aceptaciones_terminos
UNION ALL SELECT 'log_auditoria', COUNT(*) FROM log_auditoria
UNION ALL SELECT 'sesiones_revocadas', COUNT(*) FROM sesiones_revocadas;
```

---

## 11. Reiniciar y borrar datos

**Reiniciar el login sin borrar cuentas:**

```sql
-- UPDATE usuarios
-- SET intentos_fallidos = 0, bloqueado_hasta = NULL,
--     ultima_actividad = NOW(), aviso_inactividad_enviado = NULL;
```

**Borrar los eventos de auditoría de un caso de uso:**

```sql
-- CU-02:
-- DELETE FROM log_auditoria
-- WHERE evento IN ('inicio_sesion', 'inicio_sesion_google', 'inicio_sesion_fallido',
--                  'inicio_sesion_cuenta_no_activa', 'bloqueo_temporal_login',
--                  'aviso_inactividad', 'bloqueo_por_inactividad', 'reactivacion_cuenta');
-- CU-03:
-- DELETE FROM log_auditoria WHERE evento IN ('solicitud_recuperacion', 'recuperacion_contrasena');
-- CU-04:
-- DELETE FROM log_auditoria WHERE evento IN ('modificacion_datos_personales', 'cambio_foto_perfil', 'eliminacion_foto_perfil');
-- CU-05:
-- DELETE FROM log_auditoria WHERE evento = 'cambio_contrasena';
-- CU-06:
-- DELETE FROM log_auditoria WHERE evento IN ('cierre_sesion', 'cierre_sesion_todos');
```

**Borrar una cuenta** (se borra todo lo suyo en cascada):

```sql
-- DELETE FROM usuarios WHERE email = 'cliente@correo.com';
```

**Borrar todos los datos.** No borra los catálogos (`estados_cuenta`, `estados_token` y `tipos_token`).

> ⚠️ Corré las tres líneas juntas. Revisá el resultado y elegí: `ROLLBACK` deshace el borrado; `COMMIT` lo confirma sin vuelta atrás.

```sql
BEGIN;
TRUNCATE TABLE sesiones_revocadas, aceptaciones_terminos, log_auditoria,
               tokens_verificacion, clientes, usuarios
RESTART IDENTITY CASCADE;
ROLLBACK;   -- deshace el borrado
-- COMMIT;  -- lo confirma, sin vuelta atrás
```
