// Tipo de la entidad Usuario (tabla `usuarios`). Solo forma de los datos, sin lógica.
export type EstadoCuenta = "pendiente" | "activo" | "inactivo" | "bloqueado";

export interface Usuario {
  id_usuario: number;
  email: string;
  password_hash: string | null;      // NULL en cuentas creadas con Google (RN2)
  fecha_registro: Date;
  estado_cuenta: EstadoCuenta;
  intentos_fallidos: number;         // RN4: intentos fallidos seguidos
  bloqueado_hasta: Date | null;      // RN4: fin del bloqueo temporal
  segundos_bloqueo: number;          // calculado en la consulta: segundos que faltan del bloqueo (0 = sin bloqueo)
  ultima_actividad: Date;            // RN5: último inicio de sesión o uso del panel
  aviso_inactividad_enviado: Date | null;   // RN5: cuándo se avisó por email que se va a bloquear
  inactiva_por_tiempo: boolean;      // calculado en la consulta: superó los meses sin actividad
}
