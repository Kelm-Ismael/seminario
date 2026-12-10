// Tipo de la entidad Cliente (tabla `clientes`). id_cliente == id_usuario.
export interface Cliente {
  id_cliente: number;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string | null;
  celular: string | null;
  id_google_sso: string | null;
}
