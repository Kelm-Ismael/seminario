import { pool } from "../../../../configuracion/db.ts";
import type { Cliente } from "../../dominio/cliente.entidad.ts";

// El CU-02 es solo para clientes: si el usuario no tiene fila en `clientes`
// (por ejemplo, un empleado) no puede entrar por acá.
export const buscarClientePorId = async (id_cliente: number) => {
  const result = await pool.query<Cliente>(
    `SELECT * FROM clientes WHERE id_cliente = $1`,
    [id_cliente]
  );

  return result.rows[0];
};

export const buscarClientePorGoogleId = async (id_google_sso: string) => {
  const result = await pool.query<Cliente>(
    `SELECT * FROM clientes WHERE id_google_sso = $1`,
    [id_google_sso]
  );

  return result.rows[0];
};

// Si un cliente registrado con email entra por primera vez con Google
// (mismo correo, verificado por Google), se guarda su Google ID.
export const vincularGoogleId = async (id_cliente: number, id_google_sso: string) => {
  await pool.query(
    `UPDATE clientes SET id_google_sso = $2 WHERE id_cliente = $1 AND id_google_sso IS NULL`,
    [id_cliente, id_google_sso]
  );
};
