import { pool } from "../../../../configuracion/db.ts";

// RN2: el token queda anotado como cerrado hasta que vence.
// ON CONFLICT: cerrar dos veces la misma sesión no da error.
export const revocarToken = async (jti: string, id_cliente: number, expSegundos: number) => {
  await pool.query(
    `INSERT INTO sesiones_revocadas (jti, id_cliente, expira_en)
     VALUES ($1, $2, to_timestamp($3))
     ON CONFLICT (jti) DO NOTHING`,
    [jti, id_cliente, expSegundos]
  );
};

// RN6: los tokens ya vencidos no sirven aunque no estén en la tabla, así que se borran
export const borrarSesionesRevocadasVencidas = async () => {
  const result = await pool.query(`DELETE FROM sesiones_revocadas WHERE expira_en < NOW()`);
  return result.rowCount ?? 0;
};
