import { pool } from "../../../../configuracion/db.ts";
import { LogAuditoria } from "../../dominio/log-auditoria.entidad.ts";

// cliente_id == id_usuario
export const registrarEventoAuditoria = async (
  cliente_id: number,
  evento: string
) => {
  const result = await pool.query<LogAuditoria>(
    `
    INSERT INTO log_auditoria (cliente_id, evento)
    VALUES ($1, $2)
    RETURNING *
    `,
    [cliente_id, evento]
  );

  return result.rows[0];
};