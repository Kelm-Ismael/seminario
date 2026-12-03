// Tipo de la entidad TokenVerificacion (tabla tokens_verificacion)
// Código de 6 dígitos para activar la cuenta. Vence a las 24 h y admite hasta 5 intentos fallidos.
export type EstadoToken = "activo" | "expirado" | "utilizado";

export interface TokenVerificacion {
  id_token: number;
  usuario_id: number;
  token_validacion: string;
  token_expira: Date;
  estado_token: EstadoToken;
  intentos_fallidos: number;
  creado_en: Date;
}
