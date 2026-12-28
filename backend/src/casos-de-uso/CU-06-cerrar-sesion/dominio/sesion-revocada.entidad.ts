// Entidad SesionRevocada (tabla `sesiones_revocadas`): un token cerrado con "Cerrar sesión".
// Se guarda hasta que el token vence; después lo borra el proceso diario (RN6).
export interface SesionRevocada {
  id_sesion_revocada: string;   // identificador del token (el jti que viene dentro del token)
  id_cliente: number;
  expira_en: Date;        // cuándo vence el token: hasta ahí hay que recordarlo
  revocada_en: Date;
}

export type EventoCierreSesion = "cierre_sesion" | "cierre_sesion_todos";
