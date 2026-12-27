// CU-03 Recuperar contraseña — flujo normal, excepciones y reglas RN1 a RN8.
// Prueba unitaria: la base y el email se reemplazan por simulaciones (jest.mock).
import bcrypt from "bcryptjs";
import { solicitarCodigoCasoDeUso, MENSAJE_GENERICO } from "../../src/casos-de-uso/CU-03-recuperar-contrasena/aplicacion/solicitar-codigo.ts";
import { restablecerContrasenaCasoDeUso } from "../../src/casos-de-uso/CU-03-recuperar-contrasena/aplicacion/restablecer-contrasena.ts";
import { ErrorRecuperarContrasena } from "../../src/casos-de-uso/CU-03-recuperar-contrasena/dominio/error-recuperar-contrasena.ts";
import type { CodigoRecuperacion, CuentaRecuperacion } from "../../src/casos-de-uso/CU-03-recuperar-contrasena/dominio/codigo-recuperacion.entidad.ts";
import * as cuentas from "../../src/casos-de-uso/CU-03-recuperar-contrasena/infraestructura/repositorios/cuenta.repositorio.ts";
import * as codigos from "../../src/casos-de-uso/CU-03-recuperar-contrasena/infraestructura/repositorios/codigo-recuperacion.repositorio.ts";
import * as auditoria from "../../src/casos-de-uso/CU-03-recuperar-contrasena/infraestructura/repositorios/log-auditoria.repositorio.ts";
import * as correo from "../../src/compartido/email/correo.servicio.ts";
import * as sesiones from "../../src/compartido/sesion/sesiones.repositorio.ts";

jest.mock("../../src/casos-de-uso/CU-03-recuperar-contrasena/infraestructura/repositorios/cuenta.repositorio.ts");
jest.mock("../../src/casos-de-uso/CU-03-recuperar-contrasena/infraestructura/repositorios/codigo-recuperacion.repositorio.ts");
jest.mock("../../src/casos-de-uso/CU-03-recuperar-contrasena/infraestructura/repositorios/log-auditoria.repositorio.ts");
jest.mock("../../src/compartido/email/correo.servicio.ts");
jest.mock("../../src/compartido/sesion/sesiones.repositorio.ts");

const repoCuentas = jest.mocked(cuentas);
const repoCodigos = jest.mocked(codigos);
const repoAuditoria = jest.mocked(auditoria);
const email = jest.mocked(correo);

const ANTERIOR = "Clave1234";
const NUEVA = "Nueva5678";
const HASH = bcrypt.hashSync(ANTERIOR, 4);

const cuentaBase = (cambios: Partial<CuentaRecuperacion> = {}): CuentaRecuperacion => ({
  id_usuario: 10, nombre: "Ana", email: "ana@correo.com", password_hash: HASH, estado_cuenta: "activo", ...cambios
});

const codigoBase = (cambios: Partial<CodigoRecuperacion> = {}): CodigoRecuperacion => ({
  id_token: 7, usuario_id: 10, token_validacion: "123456",
  token_expira: new Date(Date.now() + 10 * 60 * 1000), intentos_fallidos: 0,
  creado_en: new Date(Date.now() - 5 * 60 * 1000), estado_token: "activo", ...cambios
});

const errorDe = async (promesa: Promise<unknown>) => {
  try { await promesa; } catch (e) { return e as ErrorRecuperarContrasena; }
  throw new Error("Se esperaba un error");
};

beforeEach(() => {
  jest.resetAllMocks();
  email.enviarCorreo.mockResolvedValue(true);
  repoCuentas.buscarCuentaPorEmail.mockResolvedValue(cuentaBase());
  repoCodigos.buscarUltimoCodigo.mockResolvedValue(undefined as never);
  repoCodigos.buscarCodigoActivo.mockResolvedValue(codigoBase());
  repoCodigos.registrarIntentoFallido.mockImplementation(async () => codigoBase({ intentos_fallidos: 1 }));
});

describe("Solicitar código (paso 1)", () => {
  test("Flujo normal: anula los códigos anteriores, crea uno de 6 dígitos que vence en 15 min y lo manda por email", async () => {
    const antes = Date.now();
    expect(await solicitarCodigoCasoDeUso("ana@correo.com")).toBe(MENSAJE_GENERICO);

    expect(repoCodigos.anularCodigosActivos).toHaveBeenCalledWith(10);
    const [usuario, codigo, vence] = repoCodigos.crearCodigo.mock.calls[0]!;
    expect(usuario).toBe(10);
    expect(codigo).toMatch(/^\d{6}$/);
    const minutos = (vence.getTime() - antes) / 60000;
    expect(minutos).toBeGreaterThan(14.9);
    expect(minutos).toBeLessThan(15.1);
    expect(email.enviarCorreo.mock.calls[0]![2]).toContain(codigo);
    expect(repoAuditoria.registrarEventoAuditoria).toHaveBeenCalledWith(10, "solicitud_recuperacion");
  });

  test("Email con formato inválido → EMAIL_INVALIDO", async () => {
    const e = await errorDe(solicitarCodigoCasoDeUso("no-es-email"));
    expect(e.codigo).toBe("EMAIL_INVALIDO");
    expect(e.estadoHttp).toBe(400);
  });

  test("RN1: email no registrado → mismo mensaje y no se manda nada", async () => {
    repoCuentas.buscarCuentaPorEmail.mockResolvedValue(undefined as never);
    expect(await solicitarCodigoCasoDeUso("nadie@correo.com")).toBe(MENSAJE_GENERICO);
    expect(email.enviarCorreo).not.toHaveBeenCalled();
    expect(repoCodigos.crearCodigo).not.toHaveBeenCalled();
  });

  test("RN4: si pidió hace menos de 60 s, no se manda otro (mismo mensaje)", async () => {
    repoCodigos.buscarUltimoCodigo.mockResolvedValue(codigoBase({ creado_en: new Date(Date.now() - 20_000) }));
    expect(await solicitarCodigoCasoDeUso("ana@correo.com")).toBe(MENSAJE_GENERICO);
    expect(email.enviarCorreo).not.toHaveBeenCalled();
  });

  test.each([
    ["pendiente", "activá"],
    ["bloqueado", "WhatsApp"],
    ["inactivo", "WhatsApp"]
  ] as const)("RN6: cuenta %s → no hay código, se avisa por email", async (estado, texto) => {
    repoCuentas.buscarCuentaPorEmail.mockResolvedValue(cuentaBase({ estado_cuenta: estado }));
    expect(await solicitarCodigoCasoDeUso("ana@correo.com")).toBe(MENSAJE_GENERICO);
    expect(repoCodigos.crearCodigo).not.toHaveBeenCalled();
    expect(email.enviarCorreo.mock.calls[0]![1] + email.enviarCorreo.mock.calls[0]![2]).toMatch(new RegExp(texto, "i"));
  });

  test("Cuenta de Google → no hay código, se le indica entrar con Google", async () => {
    repoCuentas.buscarCuentaPorEmail.mockResolvedValue(cuentaBase({ password_hash: null }));
    expect(await solicitarCodigoCasoDeUso("ana@correo.com")).toBe(MENSAJE_GENERICO);
    expect(repoCodigos.crearCodigo).not.toHaveBeenCalled();
    expect(email.enviarCorreo.mock.calls[0]![1]).toContain("Google");
  });
});

describe("Restablecer contraseña (paso 2)", () => {
  const datos = (cambios = {}) => ({ email: "ana@correo.com", codigo: "123456", nueva: NUEVA, ...cambios });

  test("Flujo normal: guarda el hash nuevo, gasta el código, audita y avisa por email (RN5, RN7)", async () => {
    await restablecerContrasenaCasoDeUso(datos());

    expect(repoCodigos.cambiarEstadoCodigo).toHaveBeenCalledWith(7, "utilizado");
    const [id, hash] = repoCuentas.actualizarPasswordHash.mock.calls[0]!;
    expect(id).toBe(10);
    expect(bcrypt.compareSync(NUEVA, hash)).toBe(true);
    expect(repoAuditoria.registrarEventoAuditoria).toHaveBeenCalledWith(10, "recuperacion_contrasena");
    expect(email.enviarCorreo.mock.calls[0]![1]).toContain("cambiada");
  });

  test("CU-06 RN8: al restablecer la contraseña se cierran todas las sesiones abiertas", async () => {
    await restablecerContrasenaCasoDeUso(datos());
    expect(jest.mocked(sesiones).invalidarSesionesDelUsuario).toHaveBeenCalledWith(10);
  });

  test("RN7: si el aviso por email falla, la contraseña igual queda cambiada", async () => {
    email.enviarCorreo.mockRejectedValue(new Error("SMTP caído"));
    jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(restablecerContrasenaCasoDeUso(datos())).resolves.toBeUndefined();
    expect(repoCuentas.actualizarPasswordHash).toHaveBeenCalled();
  });

  test.each([
    [{ codigo: "12ab56" }, "DATOS_INVALIDOS"],
    [{ email: "" }, "DATOS_INVALIDOS"],
    [{ nueva: "corta1A" }, "CONTRASENA_DEBIL"],
    [{ nueva: "sinmayuscula1" }, "CONTRASENA_DEBIL"]
  ])("Datos %o → %s", async (cambios, codigo) => {
    const e = await errorDe(restablecerContrasenaCasoDeUso(datos(cambios)));
    expect(e.codigo).toBe(codigo);
    expect(repoCuentas.actualizarPasswordHash).not.toHaveBeenCalled();
  });

  test("RN1: email no registrado → CODIGO_INVALIDO (no revela que no existe)", async () => {
    repoCuentas.buscarCuentaPorEmail.mockResolvedValue(undefined as never);
    expect((await errorDe(restablecerContrasenaCasoDeUso(datos()))).codigo).toBe("CODIGO_INVALIDO");
  });

  test("Sin código activo → CODIGO_INVALIDO", async () => {
    repoCodigos.buscarCodigoActivo.mockResolvedValue(undefined as never);
    expect((await errorDe(restablecerContrasenaCasoDeUso(datos()))).codigo).toBe("CODIGO_INVALIDO");
  });

  test("RN2: código vencido → CODIGO_VENCIDO y se marca expirado", async () => {
    repoCodigos.buscarCodigoActivo.mockResolvedValue(codigoBase({ token_expira: new Date(Date.now() - 1000) }));
    expect((await errorDe(restablecerContrasenaCasoDeUso(datos()))).codigo).toBe("CODIGO_VENCIDO");
    expect(repoCodigos.cambiarEstadoCodigo).toHaveBeenCalledWith(7, "expirado");
  });

  test("RN3: código incorrecto → CODIGO_INVALIDO y suma un intento", async () => {
    expect((await errorDe(restablecerContrasenaCasoDeUso(datos({ codigo: "999999" })))).codigo).toBe("CODIGO_INVALIDO");
    expect(repoCodigos.registrarIntentoFallido).toHaveBeenCalledWith(7);
    expect(repoCodigos.cambiarEstadoCodigo).not.toHaveBeenCalled();
  });

  test("RN3: 5.º intento incorrecto → INTENTOS_AGOTADOS y se anula el código", async () => {
    repoCodigos.registrarIntentoFallido.mockResolvedValue(codigoBase({ intentos_fallidos: 5 }));
    expect((await errorDe(restablecerContrasenaCasoDeUso(datos({ codigo: "999999" })))).codigo).toBe("INTENTOS_AGOTADOS");
    expect(repoCodigos.cambiarEstadoCodigo).toHaveBeenCalledWith(7, "expirado");
  });

  test("RN8: contraseña nueva igual a la anterior → MISMA_CONTRASENA y el código no se gasta", async () => {
    expect((await errorDe(restablecerContrasenaCasoDeUso(datos({ nueva: ANTERIOR })))).codigo).toBe("MISMA_CONTRASENA");
    expect(repoCodigos.cambiarEstadoCodigo).not.toHaveBeenCalled();
    expect(repoCuentas.actualizarPasswordHash).not.toHaveBeenCalled();
  });

  test("Cuenta de Google o no activa → CODIGO_INVALIDO", async () => {
    repoCuentas.buscarCuentaPorEmail.mockResolvedValue(cuentaBase({ password_hash: null }));
    expect((await errorDe(restablecerContrasenaCasoDeUso(datos()))).codigo).toBe("CODIGO_INVALIDO");
    repoCuentas.buscarCuentaPorEmail.mockResolvedValue(cuentaBase({ estado_cuenta: "bloqueado" }));
    expect((await errorDe(restablecerContrasenaCasoDeUso(datos()))).codigo).toBe("CODIGO_INVALIDO");
  });
});
