import { pool } from "../../../../../configuracion/db.ts";
import type {
  DetalleTurnoNotificacion,
  FranjaHoraria,
  TurnoCliente
} from "../../dominio/turno-cliente.entidad.ts";
import { ZONA_NOMBRE } from "../validacion/turno.validaciones.ts";

export const buscarServicioActivo = async (id_servicio: number) => {
  const r = await pool.query<{ id_servicios: number; nombre: string; duracion: number; precio: string }>(
    `SELECT id_servicios, nombre, duracion, precio FROM servicios WHERE id_servicios = $1 AND activo = TRUE`,
    [id_servicio]
  );
  return r.rows[0];
};

export const buscarEmpleadoActivo = async (id_empleado: number) => {
  const r = await pool.query<{ id_empleados: number; nombre: string }>(
    `SELECT id_empleados, nombre FROM empleados WHERE id_empleados = $1 AND activo = TRUE`,
    [id_empleado]
  );
  return r.rows[0];
};

// Franjas de atención del empleado para un día de la semana.
// "tieneHorarios" indica si el empleado tiene algún horario cargado (en cualquier día).
export const buscarFranjasDelDia = async (id_empleado: number, diaSemana: number) => {
  const r = await pool.query<FranjaHoraria>(
    `SELECT hora_inicio::text AS hora_inicio, hora_fin::text AS hora_fin
     FROM horarios_empleados
     WHERE empleado_id = $1 AND dia_semana = $2
     ORDER BY hora_inicio`,
    [id_empleado, diaSemana]
  );

  if (r.rows.length > 0) return { franjas: r.rows, tieneHorarios: true };

  const total = await pool.query<{ total: number }>(
    `SELECT COUNT(*)::int AS total FROM horarios_empleados WHERE empleado_id = $1`,
    [id_empleado]
  );
  return { franjas: [] as FranjaHoraria[], tieneHorarios: (total.rows[0]?.total ?? 0) > 0 };
};

// Turnos activos de un empleado en una fecha (hora local de Argentina), con su duración.
export const buscarOcupadosDelEmpleado = async (id_empleado: number, fecha: string) => {
  const r = await pool.query<{ inicio: string; duracion: number }>(
    `
    SELECT TO_CHAR(t.fecha AT TIME ZONE '${ZONA_NOMBRE}', 'HH24:MI') AS inicio,
           s.duracion
    FROM turnos t
    JOIN servicios s ON s.id_servicios = t.servicio_id
    WHERE t.empleado_id = $1
      AND t.estado <> 'cancelado'
      AND (t.fecha AT TIME ZONE '${ZONA_NOMBRE}')::date = $2::date
    `,
    [id_empleado, fecha]
  );
  return r.rows;
};

// Turnos activos del cliente en una fecha (para no reservar dos a la misma hora)
export const buscarOcupadosDelCliente = async (id_cliente: number, fecha: string) => {
  const r = await pool.query<{ inicio: string; duracion: number }>(
    `
    SELECT TO_CHAR(t.fecha AT TIME ZONE '${ZONA_NOMBRE}', 'HH24:MI') AS inicio,
           s.duracion
    FROM turnos t
    JOIN servicios s ON s.id_servicios = t.servicio_id
    WHERE t.cliente_id = $1
      AND t.estado <> 'cancelado'
      AND (t.fecha AT TIME ZONE '${ZONA_NOMBRE}')::date = $2::date
    `,
    [id_cliente, fecha]
  );
  return r.rows;
};

export const insertarTurno = async (
  id_cliente: number,
  id_empleado: number,
  id_servicio: number,
  fecha: Date,
  estado: string
) => {
  const r = await pool.query<{ id_turnos: number }>(
    `INSERT INTO turnos (cliente_id, empleado_id, servicio_id, fecha, estado)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id_turnos`,
    [id_cliente, id_empleado, id_servicio, fecha.toISOString(), estado]
  );
  return r.rows[0]!.id_turnos;
};

const SELECT_TURNO = `
  SELECT t.id_turnos,
         t.fecha,
         t.estado,
         t.servicio_id,
         s.nombre   AS servicio_nombre,
         s.precio,
         s.duracion,
         t.empleado_id,
         e.nombre   AS empleado_nombre
  FROM turnos t
  JOIN servicios s ON s.id_servicios = t.servicio_id
  JOIN empleados e ON e.id_empleados = t.empleado_id
`;

export const listarTurnosDelCliente = async (id_cliente: number) => {
  const r = await pool.query<TurnoCliente>(
    `${SELECT_TURNO} WHERE t.cliente_id = $1 ORDER BY t.fecha DESC`,
    [id_cliente]
  );
  return r.rows;
};

export const obtenerDetalleParaNotificar = async (id_turno: number) => {
  const r = await pool.query<DetalleTurnoNotificacion>(
    `
    SELECT t.id_turnos, t.fecha, t.estado,
           t.servicio_id, s.nombre AS servicio_nombre, s.precio, s.duracion,
           t.empleado_id, e.nombre AS empleado_nombre,
           c.nombre   AS cliente_nombre,
           c.apellido AS cliente_apellido,
           u.email    AS cliente_email,
           c.celular  AS cliente_celular
    FROM turnos t
    JOIN servicios s ON s.id_servicios = t.servicio_id
    JOIN empleados e ON e.id_empleados = t.empleado_id
    JOIN clientes  c ON c.id_cliente   = t.cliente_id
    JOIN usuarios  u ON u.id_usuario   = c.id_cliente
    WHERE t.id_turnos = $1
    `,
    [id_turno]
  );
  return r.rows[0];
};

export const registrarEventoAuditoria = async (cliente_id: number, evento: string) => {
  try {
    await pool.query(`INSERT INTO log_auditoria (cliente_id, evento) VALUES ($1, $2)`, [cliente_id, evento]);
  } catch (error) {
    console.error("No se pudo registrar el evento de auditoría:", error);
  }
};
