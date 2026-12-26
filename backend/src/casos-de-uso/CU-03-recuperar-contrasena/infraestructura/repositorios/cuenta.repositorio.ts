import { pool } from "../../../../configuracion/db.ts";
import { columnaEstadoCuenta } from "../../../../compartido/catalogos.ts";
import type { CuentaRecuperacion } from "../../dominio/codigo-recuperacion.entidad.ts";

export const buscarCuentaPorEmail = async (email: string) => {
  const result = await pool.query<CuentaRecuperacion>(
    // El nombre está en clientes (tabla por tipo); si no es cliente se saluda sin nombre
    `SELECT u.id_usuario, COALESCE(c.nombre, '') AS nombre, u.email, u.password_hash, ${columnaEstadoCuenta("u")}
     FROM usuarios u
     LEFT JOIN clientes c ON c.id_cliente = u.id_usuario
     WHERE LOWER(u.email) = LOWER($1)`,
    [email]
  );
  return result.rows[0];
};

// RN7: al restablecer también se limpian los intentos fallidos del login (RN4 del CU-02)
export const actualizarPasswordHash = async (id_usuario: number, passwordHash: string) => {
  await pool.query(
    `UPDATE usuarios
     SET password_hash = $2, intentos_fallidos = 0, bloqueado_hasta = NULL
     WHERE id_usuario = $1`,
    [id_usuario, passwordHash]
  );
};
