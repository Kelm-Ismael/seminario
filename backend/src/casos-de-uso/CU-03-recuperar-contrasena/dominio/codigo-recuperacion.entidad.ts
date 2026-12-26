// Código de recuperación (fila de tokens_verificacion con id_tipo_token = recuperacion)
import type { EstadoToken } from "../../../compartido/catalogos.ts";

export interface CodigoRecuperacion {
  id_token: number;
  usuario_id: number;
  token_validacion: string;   // código de 6 dígitos
  token_expira: Date;
  intentos_fallidos: number;
  creado_en: Date;
  estado_token: EstadoToken;
}

// Datos de la cuenta que necesita el CU-03
export interface CuentaRecuperacion {
  id_usuario: number;
  nombre: string;
  email: string;
  password_hash: string | null;   // null = cuenta creada con Google
  estado_cuenta: "pendiente" | "activo" | "inactivo" | "bloqueado";
}

// Reglas de negocio del CU-03
export const REGLAS_RECUPERACION = {
  MINUTOS_VALIDEZ: 15,      // RN2: el código vence a los 15 minutos
  MAX_INTENTOS: 5,          // RN3: al 5.º código incorrecto se anula
  SEGUNDOS_REENVIO: 60      // RN4: espera mínima entre dos pedidos
} as const;
