// Datos de la sesión que se devuelven al front cuando el login sale bien.
export interface ClienteSesion {
  id_cliente: number;
  email: string;
  nombre: string;
  apellido: string;
}

export interface Sesion {
  token: string;          // token firmado que el front manda en "Authorization: Bearer ..."
  expira_en: string;      // fecha ISO de vencimiento del token
  cliente: ClienteSesion;
}

// Contenido (payload) que va dentro del token: está en compartido/sesion
export type { ContenidoToken } from "../../../compartido/sesion/sesion.tipos.ts";
