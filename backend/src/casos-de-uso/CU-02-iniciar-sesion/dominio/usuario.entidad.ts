// Tipo de la entidad Usuario (tabla `usuarios`). Solo forma de los datos, sin lógica.
import type { EstadoCuenta } from "../../../compartido/catalogos.ts";
export type { EstadoCuenta };

export interface Usuario {
  id_usuario: number;
  email: string;
  password_hash: string | null;      // NULL en cuentas creadas con Google (RN2)
  fecha_registro: Date;
  id_estado_cuenta: number;          // número del estado (FK a estados_cuenta)
  estado_cuenta: EstadoCuenta;       // nombre del estado (se obtiene del catálogo en la consulta)
  intentos_fallidos: number;         // RN4: intentos fallidos seguidos
  bloqueado_hasta: Date | null;      // RN4: fin del bloqueo temporal
  segundos_bloqueo: number;          // calculado en la consulta: segundos que faltan del bloqueo (0 = sin bloqueo)
  ultima_actividad: Date;            // RN5: último inicio de sesión o uso del panel
  aviso_inactividad_enviado: Date | null;   // RN5: cuándo se avisó por email que se va a bloquear
  inactiva_por_tiempo: boolean;      // calculado en la consulta: superó los meses sin actividad
  version_sesion?: number;           // CU-06: versión de sesión que se guarda en el token
}
