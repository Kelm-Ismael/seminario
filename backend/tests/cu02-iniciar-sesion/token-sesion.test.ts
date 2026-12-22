// CU-02 — Paso 6: se inicia la sesión con un token firmado (vigencia de 8 horas)
import {
  generarTokenSesion,
  verificarTokenSesion
} from "../../src/casos-de-uso/CU-02-iniciar-sesion/infraestructura/seguridad/token-sesion.util.ts";

describe("CU-02 · Token de sesión", () => {
  afterEach(() => jest.useRealTimers());

  test("un token recién generado es válido y trae los datos del cliente", () => {
    const { token } = generarTokenSesion(7, "cliente@correo.com");
    const contenido = verificarTokenSesion(token);

    expect(contenido).not.toBeNull();
    expect(contenido?.id_cliente).toBe(7);
    expect(contenido?.email).toBe("cliente@correo.com");
    expect(contenido?.rol).toBe("cliente");
  });

  test("el token vence a las 8 horas", () => {
    const antes = Date.now();
    const { expiraEn } = generarTokenSesion(7, "cliente@correo.com");
    const horas = (expiraEn.getTime() - antes) / 3_600_000;
    expect(horas).toBeGreaterThan(7.99);
    expect(horas).toBeLessThanOrEqual(8);
  });

  test("rechaza un token vencido", () => {
    const { token } = generarTokenSesion(7, "cliente@correo.com");
    jest.useFakeTimers().setSystemTime(Date.now() + 9 * 3_600_000);   // 9 horas después
    expect(verificarTokenSesion(token)).toBeNull();
  });

  test("rechaza un token modificado (por ejemplo, cambiando el id del cliente)", () => {
    const { token } = generarTokenSesion(7, "cliente@correo.com");
    const [cabecera, cuerpo, firma] = token.split(".") as [string, string, string];
    const datos = JSON.parse(Buffer.from(cuerpo, "base64url").toString("utf8"));
    datos.id_cliente = 1;
    const cuerpoFalso = Buffer.from(JSON.stringify(datos)).toString("base64url");

    expect(verificarTokenSesion(`${cabecera}.${cuerpoFalso}.${firma}`)).toBeNull();
  });

  test.each(["", "abc", "a.b", "a.b.c.d"])("rechaza un token mal formado %p", (token) => {
    expect(verificarTokenSesion(token)).toBeNull();
  });
});
