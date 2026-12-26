// Misma política de contraseña que el CU-01 "Registrarse":
// mínimo 8 caracteres, al menos una mayúscula, una minúscula y un número.
const REGEX_PASSWORD = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}$/;

export const validarPassword = (password: unknown): password is string =>
  typeof password === "string" && password.length <= 100 && REGEX_PASSWORD.test(password);
