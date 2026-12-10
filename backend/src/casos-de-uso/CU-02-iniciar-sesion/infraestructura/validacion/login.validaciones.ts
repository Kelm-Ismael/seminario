// Excepción 4a: formato de los datos ingresados
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validarEmail = (email: unknown): email is string =>
  typeof email === "string" && email.length <= 100 && REGEX_EMAIL.test(email.trim());

export const validarPasswordIngresada = (password: unknown): password is string =>
  typeof password === "string" && password.length > 0 && password.length <= 100;
