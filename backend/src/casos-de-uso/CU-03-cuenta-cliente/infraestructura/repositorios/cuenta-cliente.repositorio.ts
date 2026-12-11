import { pool } from "../../../../configuracion/db.ts";
import type { PerfilCliente } from "../../dominio/perfil-cliente.entidad.ts";

export const buscarPerfilCliente = async (id_cliente: number) => {
  const result = await pool.query<PerfilCliente>(
    `
    SELECT c.id_cliente,
           c.nombre,
           c.apellido,
           u.email,
           c.celular,
           TO_CHAR(c.fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento,
           c.foto_perfil,
           (u.password_hash IS NOT NULL) AS tiene_contrasena,
           (c.id_google_sso IS NOT NULL) AS vinculada_google
    FROM clientes c
    JOIN usuarios u ON u.id_usuario = c.id_cliente
    WHERE c.id_cliente = $1
    `,
    [id_cliente]
  );

  return result.rows[0];
};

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

// foto = null para quitar la foto
export const actualizarFotoPerfil = async (id_cliente: number, foto: string | null) => {
  await pool.query(
    `UPDATE clientes SET foto_perfil = $2 WHERE id_cliente = $1`,
    [id_cliente, foto]
  );
};
