// Turno tal como lo ve el cliente en "Mis turnos"
export type EstadoTurno = "pendiente" | "confirmado" | "cancelado" | "finalizado";

export interface TurnoCliente {
  id_turnos: number;
  fecha: string;               // ISO con zona horaria
  estado: EstadoTurno;
  servicio_id: number;
  servicio_nombre: string;
  precio: string;              // NUMERIC llega como texto desde pg
  duracion: number;            // minutos
  empleado_id: number;
  empleado_nombre: string;
}

// Datos completos para armar el email y el WhatsApp de confirmación
export interface DetalleTurnoNotificacion extends TurnoCliente {
  cliente_nombre: string;
  cliente_apellido: string;
  cliente_email: string | null;
  cliente_celular: string | null;
}

// Franja de atención de un empleado (tabla horarios_empleados)
export interface FranjaHoraria {
  hora_inicio: string;         // "09:00:00"
  hora_fin: string;            // "13:00:00"
}
