
import { pool } from "../../../../configuracion/db.ts";
import { idEstadoToken, idTipoToken, columnaEstadoToken } from "../../../../compartido/catalogos.ts";
import { TokenVerificacion } from "../../dominio/token-verificacion.entidad.ts";

// Crea el token de verificación para un usuario recién registrado (24h de validez)
export const crearToken = async (
  usuario_id: number,
  tokenValidacion: string,
  tokenExpira: Date
) => {

  const result = await pool.query<TokenVerificacion>(
    `
    INSERT INTO tokens_verificacion (usuario_id, token_validacion, token_expira, id_tipo_token)
    VALUES ($1, $2, $3, ${idTipoToken("activacion")})
    RETURNING *, ${columnaEstadoToken()}
    `,
    [usuario_id, tokenValidacion, tokenExpira]
  );

  return result.rows[0];
};

// Busca el token activo más reciente de un usuario
export const buscarTokenActivoPorUsuario = async (usuario_id: number) => {

  const result = await pool.query<TokenVerificacion>(
    `
    SELECT *, ${columnaEstadoToken()} FROM tokens_verificacion
    WHERE usuario_id = $1 AND id_estado_token = ${idEstadoToken("activo")}
      AND id_tipo_token = ${idTipoToken("activacion")}
    ORDER BY id_token DESC
    LIMIT 1
    `,
    [usuario_id]
  );

  return result.rows[0];
};

// Busca el último token de un usuario sin importar su estado (para el cooldown de "Reenviar")
export const buscarUltimoTokenPorUsuario = async (usuario_id: number) => {

  const result = await pool.query<TokenVerificacion>(
    `
    SELECT *, ${columnaEstadoToken()} FROM tokens_verificacion
    WHERE usuario_id = $1 AND id_tipo_token = ${idTipoToken("activacion")}
    ORDER BY id_token DESC
    LIMIT 1
    `,
    [usuario_id]
  );

  return result.rows[0];
};

// Incrementa el contador de intentos fallidos de un token puntual
export const registrarIntentoFallido = async (id_token: number) => {

  const result = await pool.query<TokenVerificacion>(
    `
    UPDATE tokens_verificacion
    SET intentos_fallidos = intentos_fallidos + 1
    WHERE id_token = $1
    RETURNING *, ${columnaEstadoToken()}
    `,
    [id_token]
  );

  return result.rows[0];
};

// Marca un token como utilizado (cuenta ya verificada con este token)
export const marcarTokenUtilizado = async (id_token: number) => {

  const result = await pool.query<TokenVerificacion>(
    `
    UPDATE tokens_verificacion
    SET id_estado_token = ${idEstadoToken("utilizado")}
    WHERE id_token = $1
    RETURNING *, ${columnaEstadoToken()}
    `,
    [id_token]
  );

  return result.rows[0];
};

// Marca un token como expirado (pasaron las 24h sin que se use, o se pasó de intentos)
export const invalidarToken = async (id_token: number) => {

  const result = await pool.query<TokenVerificacion>(
    `
    UPDATE tokens_verificacion
    SET id_estado_token = ${idEstadoToken("expirado")}
    WHERE id_token = $1
    RETURNING *, ${columnaEstadoToken()}
    `,
    [id_token]
  );

  return result.rows[0];
};