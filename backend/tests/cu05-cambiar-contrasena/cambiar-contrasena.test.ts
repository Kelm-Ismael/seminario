// CU-05 Cambiar contraseña — flujo normal, excepciones y reglas RN2 a RN7.
// Prueba unitaria: la base se reemplaza por repositorios simulados (jest.mock).
import bcrypt from "bcryptjs";
import { cambiarContrasenaCasoDeUso } from "../../src/casos-de-uso/CU-05-cambiar-contrasena/aplicacion/cambiar-contrasena.ts";
import { ErrorCambioContrasena } from "../../src/casos-de-uso/CU-05-cambiar-contrasena/dominio/error-cambio-contrasena.ts";
import * as contrasenas from "../../src/casos-de-uso/CU-05-cambiar-contrasena/infraestructura/repositorios/contrasena.repositorio.ts";
import * as auditoria from "../../src/casos-de-uso/CU-05-cambiar-contrasena/infraestructura/repositorios/log-auditoria.repositorio.ts";
import * as sesiones from "../../src/compartido/sesion/sesiones.repositorio.ts";
import { verificarTokenSesion } from "../../src/compartido/sesion/token-sesion.util.ts";

jest.mock("../../src/casos-de-uso/CU-05-cambiar-contrasena/infraestructura/repositorios/contrasena.repositorio.ts");
jest.mock("../../src/casos-de-uso/CU-05-cambiar-contrasena/infraestructura/repositorios/log-auditoria.repositorio.ts");
jest.mock("../../src/compartido/sesion/sesiones.repositorio.ts");
const repoSesiones = jest.mocked(sesiones);
const repo = jest.mocked(contrasenas);
const audit = jest.mocked(auditoria);

const ACTUAL = "Clave1234";
const NUEVA = "Nueva5678";
const HASH = bcrypt.hashSync(ACTUAL, 4);
const errorDe = async (p: Promise<unknown>) => {
  try { await p; } catch (e) { return e as ErrorCambioContrasena; }
  throw new Error("Se esperaba un error");
};

beforeEach(() => {
  jest.resetAllMocks();
  repo.obtenerPasswordHash.mockResolvedValue({ password_hash: HASH });
  repoSesiones.invalidarSesionesDelUsuario.mockResolvedValue(3);
});

test("Flujo normal: guarda la contraseña nueva encriptada y audita (RN3, RN7)", async () => {
  await cambiarContrasenaCasoDeUso(10, { actual: ACTUAL, nueva: NUEVA });
  const [id, hash] = repo.actualizarPasswordHash.mock.calls[0]!;
  expect(id).toBe(10);
  expect(hash).not.toBe(NUEVA);
  expect(bcrypt.compareSync(NUEVA, hash)).toBe(true);
  expect(audit.registrarEventoAuditoria).toHaveBeenCalledWith(10, "cambio_contrasena");
});

test("CU-06 RN9: cierra las sesiones de los otros dispositivos y devuelve un token nuevo para esta", async () => {
  const sesion = await cambiarContrasenaCasoDeUso(10, { actual: ACTUAL, nueva: NUEVA }, "ana@correo.com");
  expect(repoSesiones.invalidarSesionesDelUsuario).toHaveBeenCalledWith(10);
  const contenido = verificarTokenSesion(sesion.token);
  expect([contenido?.id_cliente, contenido?.email, contenido?.ver]).toEqual([10, "ana@correo.com", 3]);
  expect(new Date(sesion.expira_en).getTime()).toBeGreaterThan(Date.now());
});

test("Contraseña actual vacía → DATOS_INVALIDOS", async () => {
  const e = await errorDe(cambiarContrasenaCasoDeUso(10, { actual: "", nueva: NUEVA }));
  expect([e.codigo, e.estadoHttp]).toEqual(["DATOS_INVALIDOS", 400]);
  expect(repo.obtenerPasswordHash).not.toHaveBeenCalled();
});

test.each([
  ["menos de 8 caracteres", "Ab12345"],
  ["sin mayúscula", "nueva5678"],
  ["sin minúscula", "NUEVA5678"],
  ["sin número", "NuevaClave"],
  ["más de 100 caracteres", "Aa1" + "x".repeat(98)]
])("RN3: nueva contraseña %s → CONTRASENA_DEBIL", async (_d, nueva) => {
  expect((await errorDe(cambiarContrasenaCasoDeUso(10, { actual: ACTUAL, nueva }))).codigo).toBe("CONTRASENA_DEBIL");
  expect(repo.actualizarPasswordHash).not.toHaveBeenCalled();
});

test("Cuenta inexistente → CUENTA_NO_ENCONTRADA (404)", async () => {
  repo.obtenerPasswordHash.mockResolvedValue(undefined as never);
  const e = await errorDe(cambiarContrasenaCasoDeUso(99, { actual: ACTUAL, nueva: NUEVA }));
  expect([e.codigo, e.estadoHttp]).toEqual(["CUENTA_NO_ENCONTRADA", 404]);
});

test("RN5: cuenta creada con Google (sin contraseña local) → SIN_CONTRASENA_LOCAL", async () => {
  repo.obtenerPasswordHash.mockResolvedValue({ password_hash: null });
  expect((await errorDe(cambiarContrasenaCasoDeUso(10, { actual: "loquesea", nueva: NUEVA }))).codigo).toBe("SIN_CONTRASENA_LOCAL");
  expect(repo.actualizarPasswordHash).not.toHaveBeenCalled();
});

test("RN2: contraseña actual incorrecta → CONTRASENA_ACTUAL_INCORRECTA y no se guarda", async () => {
  expect((await errorDe(cambiarContrasenaCasoDeUso(10, { actual: "Otra1234", nueva: NUEVA }))).codigo).toBe("CONTRASENA_ACTUAL_INCORRECTA");
  expect(repo.actualizarPasswordHash).not.toHaveBeenCalled();
  expect(audit.registrarEventoAuditoria).not.toHaveBeenCalled();
});

test("RN4: nueva igual a la actual → MISMA_CONTRASENA", async () => {
  expect((await errorDe(cambiarContrasenaCasoDeUso(10, { actual: ACTUAL, nueva: ACTUAL }))).codigo).toBe("MISMA_CONTRASENA");
  expect(repo.actualizarPasswordHash).not.toHaveBeenCalled();
});

test("El orden de controles revisa la contraseña actual antes de comparar con la nueva", async () => {
  // con la actual incorrecta no importa que la nueva sea igual: primero falla RN2
  expect((await errorDe(cambiarContrasenaCasoDeUso(10, { actual: NUEVA, nueva: NUEVA }))).codigo).toBe("CONTRASENA_ACTUAL_INCORRECTA");
});
