// Datos de la cuenta que ve el cliente en su panel (menú de usuario y Perfil)
export interface PerfilCliente {
  id_cliente: number;
  nombre: string;
  apellido: string;
  email: string;
  celular: string | null;
  fecha_nacimiento: string | null;
  foto_perfil: string | null;      // imagen en formato data URL (data:image/jpeg;base64,...)
  tiene_contrasena: boolean;       // false en cuentas creadas con Google
  vinculada_google: boolean;
}
