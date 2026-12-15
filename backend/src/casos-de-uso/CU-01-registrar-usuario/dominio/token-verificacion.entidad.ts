// Tipo de la entidad TokenVerificacion (tabla tokens_verificacion)
// Código de 6 dígitos para activar la cuenta. Vence a las 24 h y admite hasta 5 intentos fallidos.
import type { EstadoToken } from "../../../configuracion/catalogos.ts";
export type { EstadoToken };

export interface TokenVerificacion {
  id_token: number;
  usuario_id: number;
  token_validacion: string;
  token_expira: Date;
  id_estado_token: number;          // número del estado (FK a estados_token)
  estado_token: EstadoToken;         // nombre del estado (se obtiene del catálogo en la consulta)
  intentos_fallidos: number;
  creado_en: Date;
}
