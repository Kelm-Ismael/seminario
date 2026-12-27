// Foto de perfil: data URL de una imagen JPG, PNG o WEBP.
// El front la achica a 256 x 256 antes de mandarla, así que pesa pocos KB.
const REGEX_FOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
export const TAMANO_MAXIMO_FOTO = 90 * 1024; // 90 KB de texto (el límite de express.json es 100 KB)

export const validarFoto = (foto: unknown): foto is string =>
  typeof foto === "string" && foto.length <= TAMANO_MAXIMO_FOTO && REGEX_FOTO.test(foto);

// RN2: nombre y apellido obligatorios, hasta 100 caracteres, solo letras (con tildes), espacios, apóstrofo y guion
const REGEX_NOMBRE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?:[ '-][A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*$/;
// RN3: misma regla que el CU-01: "+", código de país y número, entre 8 y 15 dígitos
const REGEX_CELULAR = /^\+[1-9]\d{7,14}$/;

// Quita espacios de los costados y deja uno solo entre palabras
export const normalizarTexto = (texto: unknown): string =>
  typeof texto === "string" ? texto.trim().replace(/\s+/g, " ") : "";

export const validarNombre = (nombre: string): boolean =>
  nombre.length > 0 && nombre.length <= 100 && REGEX_NOMBRE.test(nombre);

export const validarCelular = (celular: string): boolean => REGEX_CELULAR.test(celular);
