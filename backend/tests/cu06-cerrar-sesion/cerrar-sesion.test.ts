// CU-06 Cerrar sesión — pruebas unitarias del caso de uso, del token y del middleware de sesión.
// La base se reemplaza por repositorios simulados (jest.mock).
import type { Request, Response, NextFunction } from "express";
import { cerrarSesionCasoDeUso, cerrarTodasLasSesionesCasoDeUso } from "../../src/casos-de-uso/CU-06-cerrar-sesion/aplicacion/cerrar-sesion.ts";
import { depurarSesionesRevocadasCasoDeUso } from "../../src/casos-de-uso/CU-06-cerrar-sesion/aplicacion/depurar-sesiones-revocadas.ts";
import * as revocadas from "../../src/casos-de-uso/CU-06-cerrar-sesion/infraestructura/repositorios/sesion-revocada.repositorio.ts";
import * as auditoria from "../../src/casos-de-uso/CU-06-cerrar-sesion/infraestructura/repositorios/log-auditoria.repositorio.ts";
import * as sesiones from "../../src/compartido/sesion/sesiones.repositorio.ts";
import * as actividad from "../../src/compartido/sesion/actividad.repositorio.ts";
import { generarTokenSesion, verificarTokenSesion } from "../../src/compartido/sesion/token-sesion.util.ts";
import { verificarSesion } from "../../src/compartido/sesion/verificar-sesion.middleware.ts";

jest.mock("../../src/casos-de-uso/CU-06-cerrar-sesion/infraestructura/repositorios/sesion-revocada.repositorio.ts");
jest.mock("../../src/casos-de-uso/CU-06-cerrar-sesion/infraestructura/repositorios/log-auditoria.repositorio.ts");
jest.mock("../../src/compartido/sesion/sesiones.repositorio.ts");
jest.mock("../../src/compartido/sesion/actividad.repositorio.ts");
const repoRevocadas = jest.mocked(revocadas);
const repoAuditoria = jest.mocked(auditoria);
const repoSesiones = jest.mocked(sesiones);

const ESTADO_OK = { version_sesion: 0, activa: true, revocada: false };

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(actividad).registrarActividadDiaria.mockResolvedValue(undefined as never);
  repoSesiones.obtenerEstadoSesion.mockResolvedValue(ESTADO_OK);
});

// Ejecuta el middleware con un token y devuelve si dejó pasar y qué respondió
const pasarPorMiddleware = async (token?: string) => {
  const req = { headers: token ? { authorization: `Bearer ${token}` } : {} } as Request;
  const respuesta = { estado: 0, cuerpo: undefined as any };
  const res = {
    locals: {} as Record<string, unknown>,
    status(c: number) { respuesta.estado = c; return this; },
    json(b: unknown) { respuesta.cuerpo = b; return this; }
  } as unknown as Response;
  const next = jest.fn() as NextFunction;
  await verificarSesion(req, res, next);
  return { paso: (next as jest.Mock).mock.calls.length === 1, ...respuesta, locals: res.locals };
};

describe("Token de sesión", () => {
  test("Cada token tiene un identificador único (jti) y la versión de sesión (RN1)", () => {
    const a = verificarTokenSesion(generarTokenSesion(7, "a@correo.com", 2).token);
    const b = verificarTokenSesion(generarTokenSesion(7, "a@correo.com", 2).token);
    expect(a?.jti).toMatch(/^[0-9a-f-]{36}$/);
    expect(a?.jti).not.toBe(b?.jti);
    expect(a?.ver).toBe(2);
  });

  test("Un token viejo, sin jti ni versión, se rechaza", () => {
    const { token } = generarTokenSesion(7, "a@correo.com");
    const [cab, cuerpo] = token.split(".");
    const viejo = JSON.parse(Buffer.from(cuerpo!, "base64url").toString());
    delete viejo.jti; delete viejo.ver;
    // Se firma de nuevo con la misma clave para que solo falte el jti
    const { createHmac } = require("node:crypto");
    const nuevoCuerpo = Buffer.from(JSON.stringify(viejo)).toString("base64url");
    const firma = createHmac("sha256", process.env.SESION_SECRETO).update(`${cab}.${nuevoCuerpo}`).digest("base64url");
    expect(verificarTokenSesion(`${cab}.${nuevoCuerpo}.${firma}`)).toBeNull();
  });
});

describe("Cerrar sesión (caso de uso)", () => {
  test("Flujo normal: anota el token como cerrado hasta que vence y audita (RN2, RN7)", async () => {
    const sesion = verificarTokenSesion(generarTokenSesion(10, "ana@correo.com").token)!;
    await cerrarSesionCasoDeUso(sesion);
    expect(repoRevocadas.revocarToken).toHaveBeenCalledWith(sesion.jti, 10, sesion.exp);
    expect(repoAuditoria.registrarEventoAuditoria).toHaveBeenCalledWith(10, "cierre_sesion");
    expect(repoSesiones.invalidarSesionesDelUsuario).not.toHaveBeenCalled();
  });

  test("FA2: cerrar en todos los dispositivos sube la versión de sesión y audita (RN4, RN7)", async () => {
    const sesion = verificarTokenSesion(generarTokenSesion(10, "ana@correo.com").token)!;
    await cerrarTodasLasSesionesCasoDeUso(sesion);
    expect(repoSesiones.invalidarSesionesDelUsuario).toHaveBeenCalledWith(10);
    expect(repoAuditoria.registrarEventoAuditoria).toHaveBeenCalledWith(10, "cierre_sesion_todos");
    expect(repoRevocadas.revocarToken).not.toHaveBeenCalled();
  });

  test("RN6: el proceso diario borra los tokens cerrados que ya vencieron", async () => {
    repoRevocadas.borrarSesionesRevocadasVencidas.mockResolvedValue(4);
    expect(await depurarSesionesRevocadasCasoDeUso()).toEqual({ borradas: 4 });
  });
});

describe("Middleware verificarSesion (todas las rutas protegidas)", () => {
  test("Token válido y sesión abierta → deja pasar y guarda la sesión", async () => {
    const { token } = generarTokenSesion(10, "ana@correo.com");
    const r = await pasarPorMiddleware(token);
    expect(r.paso).toBe(true);
    expect((r.locals.sesion as any).id_cliente).toBe(10);
    expect(repoSesiones.obtenerEstadoSesion).toHaveBeenCalledWith(10, verificarTokenSesion(token)!.jti);
  });

  test.each([
    ["sin token", undefined, ESTADO_OK],
    ["token alterado", "aaa.bbb.ccc", ESTADO_OK],
    ["token cerrado con Cerrar sesión (RN2)", "ok", { ...ESTADO_OK, revocada: true }],
    ["sesiones cerradas en todos los dispositivos (RN4)", "ok", { ...ESTADO_OK, version_sesion: 1 }],
    ["cuenta que ya no está activa (RN5)", "ok", { ...ESTADO_OK, activa: false }],
    ["usuario borrado", "ok", undefined]
  ])("Rechaza con 401 SESION_INVALIDA: %s", async (_titulo, token, estado) => {
    repoSesiones.obtenerEstadoSesion.mockResolvedValue(estado as any);
    const t = token === "ok" ? generarTokenSesion(10, "ana@correo.com").token : token;
    const r = await pasarPorMiddleware(t);
    expect(r.paso).toBe(false);
    expect([r.estado, r.cuerpo.codigo]).toEqual([401, "SESION_INVALIDA"]);
  });

  test("Si la base falla, responde 500 y no deja pasar", async () => {
    repoSesiones.obtenerEstadoSesion.mockRejectedValue(new Error("base caída"));
    jest.spyOn(console, "error").mockImplementation(() => {});
    const r = await pasarPorMiddleware(generarTokenSesion(10, "ana@correo.com").token);
    expect([r.paso, r.estado]).toEqual([false, 500]);
  });
});
