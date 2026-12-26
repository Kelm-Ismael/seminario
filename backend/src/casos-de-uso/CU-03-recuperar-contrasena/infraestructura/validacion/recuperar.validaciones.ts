// Misma política de contraseña que el CU-01: 8+ caracteres, mayúscula, minúscula y número
const REGEX_PASSWORD = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}$/;
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validarEmail = (email: unknown): email is string =>
  typeof email === "string" && email.length <= 100 && REGEX_EMAIL.test(email.trim());

export const validarCodigo = (codigo: unknown): codigo is string =>
  typeof codigo === "string" && /^\d{6}$/.test(codigo);

export const validarPassword = (password: unknown): password is string =>
  typeof password === "string" && password.length <= 100 && REGEX_PASSWORD.test(password);
