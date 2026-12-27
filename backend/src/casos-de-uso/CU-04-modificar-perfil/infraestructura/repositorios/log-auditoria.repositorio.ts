import { pool } from "../../../../configuracion/db.ts";

export type EventoPerfil = "cambio_foto_perfil" | "eliminacion_foto_perfil" | "modificacion_datos_personales";

// Si la auditoría falla, no se corta la operación (se informa en consola)
export const registrarEventoAuditoria = async (cliente_id: number, evento: EventoPerfil) => {
  try {
    await pool.query(
      `INSERT INTO log_auditoria (cliente_id, evento) VALUES ($1, $2)`,
      [cliente_id, evento]
    );
  } catch (error) {
    console.error("No se pudo registrar el evento de auditoría:", error);
  }
};
