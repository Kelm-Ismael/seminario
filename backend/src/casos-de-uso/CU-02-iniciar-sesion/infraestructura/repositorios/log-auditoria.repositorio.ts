import { pool } from "../../../../configuracion/db.ts";

// Eventos de auditoría del CU-02
export type EventoSesion =
  | "inicio_sesion"
  | "inicio_sesion_google"
  | "inicio_sesion_fallido"
  | "inicio_sesion_cuenta_no_activa"
  | "bloqueo_temporal_login"
  | "aviso_inactividad"           // RN5: se avisó por email que la cuenta se va a bloquear
  | "bloqueo_por_inactividad";    // RN5: la cuenta pasó a Inactivo

// log_auditoria.cliente_id apunta a clientes: solo se puede registrar
// cuando el email corresponde a un cliente existente.
// Si la auditoría falla, no se corta el login (se informa en consola).
export const registrarEventoAuditoria = async (cliente_id: number, evento: EventoSesion) => {
  try {
    await pool.query(
      `INSERT INTO log_auditoria (cliente_id, evento) VALUES ($1, $2)`,
      [cliente_id, evento]
    );
  } catch (error) {
    console.error("No se pudo registrar el evento de auditoría:", error);
  }
};
