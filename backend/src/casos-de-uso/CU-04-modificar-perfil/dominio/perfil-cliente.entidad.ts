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

// Datos que el cliente puede modificar (RN4: el email y la fecha de nacimiento no se modifican)
export interface DatosPersonales {
  nombre: string;
  apellido: string;
  celular: string;
}

// Reglas de negocio del CU-04
export const REGLAS_PERFIL = {
  LARGO_MAXIMO_NOMBRE: 100,   // RN2
  LADO_FOTO: 256,             // RN5: la foto se guarda en 256 x 256
  TAMANO_MAXIMO_FOTO_KB: 90   // RN5
} as const;
