// Catálogos (tablas estados_cuenta, estados_token y tipos_token).
// Las tablas guardan el NÚMERO del estado; el código sigue trabajando con el nombre.
//  - Para guardar: idEstadoCuenta("activo") arma la subconsulta que busca el número.
//  - Para leer:    columnaEstadoCuenta("u") devuelve el nombre como "estado_cuenta".
// Los nombres llegan siempre de los tipos de abajo (nunca del usuario), por eso se
// pueden escribir directamente en el SQL.

export type EstadoCuenta = "pendiente" | "activo" | "inactivo" | "bloqueado";
export type EstadoToken = "activo" | "expirado" | "utilizado";
export type TipoToken = "activacion" | "recuperacion";   // CU-01 activar cuenta / CU-03 recuperar contraseña

export const idEstadoCuenta = (nombre: EstadoCuenta) =>
  `(SELECT id_estado_cuenta FROM estados_cuenta WHERE nombre = '${nombre}')`;

export const idEstadoToken = (nombre: EstadoToken) =>
  `(SELECT id_estado_token FROM estados_token WHERE nombre = '${nombre}')`;

export const idTipoToken = (nombre: TipoToken) =>
  `(SELECT id_tipo_token FROM tipos_token WHERE nombre = '${nombre}')`;

// "tabla" es el nombre o alias de usuarios / tokens_verificacion en la consulta
export const columnaEstadoCuenta = (tabla = "usuarios") =>
  `(SELECT nombre FROM estados_cuenta WHERE id_estado_cuenta = ${tabla}.id_estado_cuenta) AS estado_cuenta`;

export const columnaEstadoToken = (tabla = "tokens_verificacion") =>
  `(SELECT nombre FROM estados_token WHERE id_estado_token = ${tabla}.id_estado_token) AS estado_token`;
