// Códigos de recuperación: misma tabla que los de activación (CU-01), con tipo "recuperacion"
import { pool } from "../../../../configuracion/db.ts";
import { idEstadoToken, idTipoToken, columnaEstadoToken } from "../../../../compartido/catalogos.ts";
import type { CodigoRecuperacion } from "../../dominio/codigo-recuperacion.entidad.ts";

const TIPO = idTipoToken("recuperacion");

// RN5: pedir un código nuevo anula los que seguían activos
export const anularCodigosActivos = async (usuario_id: number) => {
  await pool.query(
    `UPDATE tokens_verificacion SET id_estado_token = ${idEstadoToken("expirado")}
     WHERE usuario_id = $1 AND id_tipo_token = ${TIPO} AND id_estado_token = ${idEstadoToken("activo")}`,
    [usuario_id]
  );
};

export const crearCodigo = async (usuario_id: number, codigo: string, expira: Date) => {
  const result = await pool.query<CodigoRecuperacion>(
    `INSERT INTO tokens_verificacion (usuario_id, token_validacion, token_expira, id_tipo_token)
     VALUES ($1, $2, $3, ${TIPO})
     RETURNING *, ${columnaEstadoToken()}`,
    [usuario_id, codigo, expira]
  );
  return result.rows[0];
};

export const buscarUltimoCodigo = async (usuario_id: number) => {
  const result = await pool.query<CodigoRecuperacion>(
    `SELECT *, ${columnaEstadoToken()} FROM tokens_verificacion
     WHERE usuario_id = $1 AND id_tipo_token = ${TIPO}
     ORDER BY id_token DESC LIMIT 1`,
    [usuario_id]
  );
  return result.rows[0];
};

export const buscarCodigoActivo = async (usuario_id: number) => {
  const result = await pool.query<CodigoRecuperacion>(
    `SELECT *, ${columnaEstadoToken()} FROM tokens_verificacion
     WHERE usuario_id = $1 AND id_tipo_token = ${TIPO} AND id_estado_token = ${idEstadoToken("activo")}
     ORDER BY id_token DESC LIMIT 1`,
    [usuario_id]
  );
  return result.rows[0];
};

export const registrarIntentoFallido = async (id_token: number) => {
  const result = await pool.query<CodigoRecuperacion>(
    `UPDATE tokens_verificacion SET intentos_fallidos = intentos_fallidos + 1
     WHERE id_token = $1 RETURNING *, ${columnaEstadoToken()}`,
    [id_token]
  );
  return result.rows[0];
};

export const cambiarEstadoCodigo = async (id_token: number, estado: "expirado" | "utilizado") => {
  await pool.query(
    `UPDATE tokens_verificacion SET id_estado_token = ${idEstadoToken(estado)} WHERE id_token = $1`,
    [id_token]
  );
};
