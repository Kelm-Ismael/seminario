import { pool } from "../../../../configuracion/db.ts";

export const obtenerPasswordHash = async (id_usuario: number) => {
  const result = await pool.query<{ password_hash: string | null }>(
    `SELECT password_hash FROM usuarios WHERE id_usuario = $1`,
    [id_usuario]
  );

  return result.rows[0];
};

// Al cambiar la contraseña también se limpian los intentos fallidos del login (RN4 del CU-02)
export const actualizarPasswordHash = async (id_usuario: number, passwordHash: string) => {
  await pool.query(
    `UPDATE usuarios
     SET password_hash = $2, intentos_fallidos = 0, bloqueado_hasta = NULL
     WHERE id_usuario = $1`,
    [id_usuario, passwordHash]
  );
};
