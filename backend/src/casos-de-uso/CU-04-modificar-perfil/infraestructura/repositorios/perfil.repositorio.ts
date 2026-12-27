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

// foto = null para quitar la foto
export const actualizarFotoPerfil = async (id_cliente: number, foto: string | null) => {
  await pool.query(
    `UPDATE clientes SET foto_perfil = $2 WHERE id_cliente = $1`,
    [id_cliente, foto]
  );
};

export const actualizarDatosPersonales = async (id_cliente: number, nombre: string, apellido: string, celular: string) => {
  await pool.query(
    `UPDATE clientes SET nombre = $2, apellido = $3, celular = $4 WHERE id_cliente = $1`,
    [id_cliente, nombre, apellido, celular]
  );
};
