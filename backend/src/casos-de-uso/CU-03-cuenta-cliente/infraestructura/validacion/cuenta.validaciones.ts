// Misma política de contraseña que el CU-01 "Registrarse":
// mínimo 8 caracteres, al menos una mayúscula, una minúscula y un número.
const REGEX_PASSWORD = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}$/;

export const validarPassword = (password: unknown): password is string =>
  typeof password === "string" && password.length <= 100 && REGEX_PASSWORD.test(password);

// Foto de perfil: data URL de una imagen JPG, PNG o WEBP.
// El front la achica a 256 x 256 antes de mandarla, así que pesa pocos KB.
const REGEX_FOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
export const TAMANO_MAXIMO_FOTO = 90 * 1024; // 90 KB de texto (el límite de express.json es 100 KB)

export const validarFoto = (foto: unknown): foto is string =>
  typeof foto === "string" && foto.length <= TAMANO_MAXIMO_FOTO && REGEX_FOTO.test(foto);
