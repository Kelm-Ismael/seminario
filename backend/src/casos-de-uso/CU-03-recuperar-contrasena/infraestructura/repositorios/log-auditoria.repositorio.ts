import { pool } from "../../../../configuracion/db.ts";

export type EventoRecuperarContrasena = "solicitud_recuperacion" | "recuperacion_contrasena";

// Si la auditoría falla, no se corta la operación (se informa en consola)
export const registrarEventoAuditoria = async (cliente_id: number, evento: EventoRecuperarContrasena) => {
  try {
    await pool.query(`INSERT INTO log_auditoria (cliente_id, evento) VALUES ($1, $2)`, [cliente_id, evento]);
  } catch (error) {
    console.error("No se pudo registrar el evento de auditoría:", error);
  }
};
