// Tipo de la entidad Usuario
import type { EstadoCuenta } from "../../../configuracion/catalogos.ts";

export interface Usuario {
  id_usuario: number;
  email: string;
  password_hash: string | null;
  fecha_registro: Date;
  id_estado_cuenta: number;          // número del estado (FK a estados_cuenta)
  estado_cuenta: EstadoCuenta;       // nombre del estado (se obtiene del catálogo en la consulta)
}