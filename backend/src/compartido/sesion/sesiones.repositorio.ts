// Estado de las sesiones en la base (CU-06 Cerrar sesión).
// Lo usan el middleware verificarSesion y los casos de uso que cierran sesiones (CU-03, CU-05 y CU-06).
import { pool } from "../../configuracion/db.ts";
import { idEstadoCuenta } from "../catalogos.ts";

export interface EstadoSesion {
  version_sesion: number;   // versión actual de las sesiones del usuario
  activa: boolean;          // la cuenta está en estado Activo
  revocada: boolean;        // este token fue cerrado con "Cerrar sesión"
}

// jti = identificador del token; en la tabla se guarda como id_sesion_revocada
// Una sola consulta por pedido: versión, estado de la cuenta y si el token fue cerrado
export const obtenerEstadoSesion = async (id_usuario: number, jti: string) => {
  const result = await pool.query<EstadoSesion>(
    `SELECT u.version_sesion,
            (u.id_estado_cuenta = ${idEstadoCuenta("activo")}) AS activa,
            EXISTS (SELECT 1 FROM sesiones_revocadas r WHERE r.id_sesion_revocada = $2) AS revocada
     FROM usuarios u
     WHERE u.id_usuario = $1`,
    [id_usuario, jti]
  );

  return result.rows[0];
};

// Cierra todas las sesiones del usuario: los tokens con la versión anterior dejan de valer.
// Devuelve la versión nueva (para emitir un token nuevo si hace falta, como en el CU-05).
export const invalidarSesionesDelUsuario = async (id_usuario: number) => {
  const result = await pool.query<{ version_sesion: number }>(
    `UPDATE usuarios SET version_sesion = version_sesion + 1
     WHERE id_usuario = $1
     RETURNING version_sesion`,
    [id_usuario]
  );

  return result.rows[0]?.version_sesion ?? 0;
};
