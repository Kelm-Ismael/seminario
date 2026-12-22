// CU-02 — Excepción 4a: formato de los datos ingresados
import {
  validarEmail,
  validarPasswordIngresada
} from "../../src/casos-de-uso/CU-02-iniciar-sesion/infraestructura/validacion/login.validaciones.ts";

describe("CU-02 · 4a Formato de los datos", () => {
  test.each(["cliente@correo.com", "  cliente@correo.com  ", "nombre.apellido@dominio.com.ar"])(
    "acepta el email válido %p",
    (email) => {
      expect(validarEmail(email)).toBe(true);
    }
  );

  test.each(["", "cliente", "cliente@", "cliente@correo", "@correo.com", "cli ente@correo.com", 123, null, undefined])(
    "rechaza el email inválido %p",
    (email) => {
      expect(validarEmail(email)).toBe(false);
    }
  );

  test("rechaza un email de más de 100 caracteres", () => {
    expect(validarEmail(`${"a".repeat(95)}@correo.com`)).toBe(false);
  });

  test("acepta cualquier contraseña no vacía (en el login no se valida la política de contraseña)", () => {
    expect(validarPasswordIngresada("x")).toBe(true);
    expect(validarPasswordIngresada("ContraseñaVieja1")).toBe(true);
  });

  test.each(["", null, undefined, 12345678, "a".repeat(101)])("rechaza la contraseña %p", (password) => {
    expect(validarPasswordIngresada(password)).toBe(false);
  });
});
