// CU-04 Modificar perfil — flujo normal, excepciones y reglas RN2 a RN7.
// Prueba unitaria: la base se reemplaza por repositorios simulados (jest.mock).
import { obtenerPerfilCasoDeUso } from "../../src/casos-de-uso/CU-04-modificar-perfil/aplicacion/obtener-perfil.ts";
import { cambiarFotoPerfilCasoDeUso, quitarFotoPerfilCasoDeUso } from "../../src/casos-de-uso/CU-04-modificar-perfil/aplicacion/cambiar-foto-perfil.ts";
import { modificarDatosPersonalesCasoDeUso } from "../../src/casos-de-uso/CU-04-modificar-perfil/aplicacion/modificar-datos-personales.ts";
import { ErrorPerfil } from "../../src/casos-de-uso/CU-04-modificar-perfil/dominio/error-perfil.ts";
import type { PerfilCliente } from "../../src/casos-de-uso/CU-04-modificar-perfil/dominio/perfil-cliente.entidad.ts";
import * as perfiles from "../../src/casos-de-uso/CU-04-modificar-perfil/infraestructura/repositorios/perfil.repositorio.ts";
import * as auditoria from "../../src/casos-de-uso/CU-04-modificar-perfil/infraestructura/repositorios/log-auditoria.repositorio.ts";

jest.mock("../../src/casos-de-uso/CU-04-modificar-perfil/infraestructura/repositorios/perfil.repositorio.ts");
jest.mock("../../src/casos-de-uso/CU-04-modificar-perfil/infraestructura/repositorios/log-auditoria.repositorio.ts");
const repo = jest.mocked(perfiles);
const audit = jest.mocked(auditoria);

const FOTO = "data:image/jpeg;base64," + "A".repeat(400);
const perfilBase = (c: Partial<PerfilCliente> = {}): PerfilCliente => ({
  id_cliente: 10, nombre: "Ana", apellido: "Paz", email: "ana@correo.com", celular: "+5493794123456",
  fecha_nacimiento: "1990-05-05", foto_perfil: null, tiene_contrasena: true, vinculada_google: false, ...c
});
const errorDe = async (p: Promise<unknown>) => {
  try { await p; } catch (e) { return e as ErrorPerfil; }
  throw new Error("Se esperaba un error");
};

beforeEach(() => {
  jest.resetAllMocks();
  repo.buscarPerfilCliente.mockResolvedValue(perfilBase());
});

describe("Consultar perfil", () => {
  test("Devuelve los datos del cliente logueado", async () => {
    expect((await obtenerPerfilCasoDeUso(10)).email).toBe("ana@correo.com");
    expect(repo.buscarPerfilCliente).toHaveBeenCalledWith(10);
  });
  test("Cuenta inexistente → CUENTA_NO_ENCONTRADA (404)", async () => {
    repo.buscarPerfilCliente.mockResolvedValue(undefined as never);
    const e = await errorDe(obtenerPerfilCasoDeUso(99));
    expect([e.codigo, e.estadoHttp]).toEqual(["CUENTA_NO_ENCONTRADA", 404]);
  });
});

describe("Modificar datos personales", () => {
  const datos = (c = {}) => ({ nombre: "María José", apellido: "Gómez", celular: "+5493794999888", ...c });

  test("Flujo normal: guarda nombre, apellido y celular y audita (RN6)", async () => {
    const r = await modificarDatosPersonalesCasoDeUso(10, datos());
    expect(r.cambio).toBe(true);
    expect(repo.actualizarDatosPersonales).toHaveBeenCalledWith(10, "María José", "Gómez", "+5493794999888");
    expect(audit.registrarEventoAuditoria).toHaveBeenCalledWith(10, "modificacion_datos_personales");
    expect(r.perfil.email).toBe("ana@correo.com");
  });

  test("Normaliza espacios: '  Ana   Laura ' → 'Ana Laura' y el celular sin espacios", async () => {
    await modificarDatosPersonalesCasoDeUso(10, datos({ nombre: "  Ana   Laura ", celular: "+54 9 3794 999888" }));
    expect(repo.actualizarDatosPersonales).toHaveBeenCalledWith(10, "Ana Laura", "Gómez", "+5493794999888");
  });

  test("RN7: sin cambios → no guarda ni audita", async () => {
    const r = await modificarDatosPersonalesCasoDeUso(10, { nombre: "Ana", apellido: "Paz", celular: "+5493794123456" });
    expect(r.cambio).toBe(false);
    expect(repo.actualizarDatosPersonales).not.toHaveBeenCalled();
    expect(audit.registrarEventoAuditoria).not.toHaveBeenCalled();
  });

  test.each([
    ["nombre vacío", { nombre: "" }, "NOMBRE_INVALIDO"],
    ["nombre con números", { nombre: "Ana2" }, "NOMBRE_INVALIDO"],
    ["nombre de 101 caracteres", { nombre: "A".repeat(101) }, "NOMBRE_INVALIDO"],
    ["apellido solo con espacios", { apellido: "   " }, "APELLIDO_INVALIDO"],
    ["apellido con símbolos", { apellido: "Paz!" }, "APELLIDO_INVALIDO"],
    ["celular sin +", { celular: "3794123456" }, "CELULAR_INVALIDO"],
    ["celular con menos de 8 dígitos", { celular: "+54379" }, "CELULAR_INVALIDO"],
    ["celular que empieza con +0", { celular: "+0123456789" }, "CELULAR_INVALIDO"]
  ])("RN2/RN3: %s → no se guarda", async (_d, cambios, codigo) => {
    const e = await errorDe(modificarDatosPersonalesCasoDeUso(10, datos(cambios)));
    expect(e.codigo).toBe(codigo);
    expect(e.estadoHttp).toBe(400);
    expect(repo.actualizarDatosPersonales).not.toHaveBeenCalled();
  });

  test("Acepta apóstrofo y guion: O'Connor, Pérez-Ruiz", async () => {
    await modificarDatosPersonalesCasoDeUso(10, datos({ nombre: "Ñandú", apellido: "O'Connor Pérez-Ruiz" }));
    expect(repo.actualizarDatosPersonales).toHaveBeenCalled();
  });

  test("Cuenta inexistente → CUENTA_NO_ENCONTRADA", async () => {
    repo.buscarPerfilCliente.mockResolvedValue(undefined as never);
    expect((await errorDe(modificarDatosPersonalesCasoDeUso(99, datos()))).codigo).toBe("CUENTA_NO_ENCONTRADA");
  });
});

describe("Foto de perfil", () => {
  test("Flujo normal: guarda la foto y audita (RN5, RN6)", async () => {
    await cambiarFotoPerfilCasoDeUso(10, FOTO);
    expect(repo.actualizarFotoPerfil).toHaveBeenCalledWith(10, FOTO);
    expect(audit.registrarEventoAuditoria).toHaveBeenCalledWith(10, "cambio_foto_perfil");
  });
  test.each([
    ["no es imagen", "hola"],
    ["formato GIF", "data:image/gif;base64,AAAA"],
    ["más de 90 KB", "data:image/png;base64," + "A".repeat(95 * 1024)]
  ])("RN5: %s → FOTO_INVALIDA", async (_n, foto) => {
    expect((await errorDe(cambiarFotoPerfilCasoDeUso(10, foto))).codigo).toBe("FOTO_INVALIDA");
    expect(repo.actualizarFotoPerfil).not.toHaveBeenCalled();
  });
  test("Quitar la foto la deja en null y audita", async () => {
    await quitarFotoPerfilCasoDeUso(10);
    expect(repo.actualizarFotoPerfil).toHaveBeenCalledWith(10, null);
    expect(audit.registrarEventoAuditoria).toHaveBeenCalledWith(10, "eliminacion_foto_perfil");
  });
});
