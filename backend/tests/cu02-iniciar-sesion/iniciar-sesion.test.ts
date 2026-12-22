// CU-02 Iniciar sesión — Flujo normal, excepciones 4a, 5a a 5f y reglas RN1, RN3, RN4 y RN5.
// Prueba unitaria: la base de datos se reemplaza por repositorios simulados (jest.mock),
// así no hace falta Postgres ni se modifican datos reales.
import bcrypt from "bcryptjs";
import { iniciarSesionCasoDeUso } from "../../src/casos-de-uso/CU-02-iniciar-sesion/aplicacion/iniciar-sesion.ts";
import { ErrorInicioSesion } from "../../src/casos-de-uso/CU-02-iniciar-sesion/dominio/error-inicio-sesion.ts";
import type { Usuario } from "../../src/casos-de-uso/CU-02-iniciar-sesion/dominio/usuario.entidad.ts";
import type { Cliente } from "../../src/casos-de-uso/CU-02-iniciar-sesion/dominio/cliente.entidad.ts";
import * as usuarios from "../../src/casos-de-uso/CU-02-iniciar-sesion/infraestructura/repositorios/usuario.repositorio.ts";
import * as clientes from "../../src/casos-de-uso/CU-02-iniciar-sesion/infraestructura/repositorios/cliente.repositorio.ts";
import * as auditoria from "../../src/casos-de-uso/CU-02-iniciar-sesion/infraestructura/repositorios/log-auditoria.repositorio.ts";
import { verificarTokenSesion } from "../../src/casos-de-uso/CU-02-iniciar-sesion/infraestructura/seguridad/token-sesion.util.ts";

jest.mock("../../src/casos-de-uso/CU-02-iniciar-sesion/infraestructura/repositorios/usuario.repositorio.ts");
jest.mock("../../src/casos-de-uso/CU-02-iniciar-sesion/infraestructura/repositorios/cliente.repositorio.ts");
jest.mock("../../src/casos-de-uso/CU-02-iniciar-sesion/infraestructura/repositorios/log-auditoria.repositorio.ts");

const repoUsuarios = jest.mocked(usuarios);
const repoClientes = jest.mocked(clientes);
const repoAuditoria = jest.mocked(auditoria);

const PASSWORD = "Clave1234";
const HASH = bcrypt.hashSync(PASSWORD, 4);   // costo bajo: solo para que las pruebas sean rápidas

// Usuario y cliente de ejemplo: cuenta activa, sin bloqueos
const usuarioBase = (cambios: Partial<Usuario> = {}): Usuario => ({
  id_usuario: 10,
  email: "cliente@correo.com",
  password_hash: HASH,
  fecha_registro: new Date("2026-01-01"),
  id_estado_cuenta: 2,
  estado_cuenta: "activo",
  intentos_fallidos: 0,
  bloqueado_hasta: null,
  segundos_bloqueo: 0,
  ultima_actividad: new Date(),
  aviso_inactividad_enviado: null,
  inactiva_por_tiempo: false,
  ...cambios
});

const clienteBase: Cliente = {
  id_cliente: 10,
  nombre: "Ana",
  apellido: "Paz",
  fecha_nacimiento: "1990-05-05",
  celular: "+5493794123456",
  id_google_sso: null
};

// cliente: null = el usuario no tiene fila en clientes
const prepararCuenta = (usuario: Usuario | undefined, cliente: Cliente | null = clienteBase) => {
  repoUsuarios.buscarUsuarioPorEmail.mockResolvedValue(usuario as never);
  repoClientes.buscarClientePorId.mockResolvedValue((cliente ?? undefined) as never);
};

// Ejecuta el login y devuelve el error que lanzó (o falla si no lanzó ninguno)
const errorDelLogin = async (email: unknown, password: unknown) => {
  try {
    await iniciarSesionCasoDeUso({ email, password });
  } catch (e) {
    expect(e).toBeInstanceOf(ErrorInicioSesion);
    return e as ErrorInicioSesion;
  }
  throw new Error("Se esperaba un error y el inicio de sesión fue exitoso");
};

const eventos = () => repoAuditoria.registrarEventoAuditoria.mock.calls.map(([, evento]) => evento);

describe("CU-02 · Flujo normal", () => {
  test("pasos 5 y 6: con credenciales correctas y cuenta activa inicia la sesión", async () => {
    prepararCuenta(usuarioBase());

    const sesion = await iniciarSesionCasoDeUso({ email: "cliente@correo.com", password: PASSWORD });

    expect(verificarTokenSesion(sesion.token)?.id_cliente).toBe(10);
    expect(sesion.cliente).toEqual({ id_cliente: 10, email: "cliente@correo.com", nombre: "Ana", apellido: "Paz" });
    expect(repoUsuarios.registrarInicioSesionExitoso).toHaveBeenCalledWith(10);   // reinicia intentos y renueva la actividad
    expect(eventos()).toEqual(["inicio_sesion"]);
  });

  test("ignora los espacios alrededor del email", async () => {
    prepararCuenta(usuarioBase());
    await iniciarSesionCasoDeUso({ email: "  cliente@correo.com ", password: PASSWORD });
    expect(repoUsuarios.buscarUsuarioPorEmail).toHaveBeenCalledWith("cliente@correo.com");
  });
});

describe("CU-02 · Excepción 4a: formato inválido", () => {
  test("email mal formado → DATOS_INVALIDOS y no consulta la base", async () => {
    const error = await errorDelLogin("cliente@correo", PASSWORD);
    expect(error.codigo).toBe("DATOS_INVALIDOS");
    expect(error.estadoHttp).toBe(400);
    expect(repoUsuarios.buscarUsuarioPorEmail).not.toHaveBeenCalled();
  });

  test("contraseña vacía → DATOS_INVALIDOS", async () => {
    const error = await errorDelLogin("cliente@correo.com", "");
    expect(error.codigo).toBe("DATOS_INVALIDOS");
  });
});

describe("CU-02 · Credenciales inválidas (RN3: mensaje genérico)", () => {
  test("5a: correo no registrado → CREDENCIALES_INVALIDAS", async () => {
    prepararCuenta(undefined, null);
    const error = await errorDelLogin("nadie@correo.com", PASSWORD);
    expect(error.codigo).toBe("CREDENCIALES_INVALIDAS");
    expect(error.estadoHttp).toBe(401);
    expect(error.message).toBe("Correo o contraseña incorrectos");
  });

  test("5a: el usuario existe pero no es cliente → mismo mensaje genérico", async () => {
    prepararCuenta(usuarioBase(), null);
    const error = await errorDelLogin("cliente@correo.com", PASSWORD);
    expect(error.codigo).toBe("CREDENCIALES_INVALIDAS");
  });

  test("5b: contraseña incorrecta → suma un intento fallido y lo registra en auditoría", async () => {
    prepararCuenta(usuarioBase());
    repoUsuarios.registrarIntentoFallido.mockResolvedValue(usuarioBase({ intentos_fallidos: 1 }) as never);

    const error = await errorDelLogin("cliente@correo.com", "Incorrecta1");

    expect(error.codigo).toBe("CREDENCIALES_INVALIDAS");
    expect(error.message).toBe("Correo o contraseña incorrectos");
    expect(repoUsuarios.registrarIntentoFallido).toHaveBeenCalledWith(10, 5, 15);   // RN4: 5 intentos, 15 minutos
    expect(eventos()).toEqual(["inicio_sesion_fallido"]);
  });

  test("5e: cuenta creada con Google (sin contraseña local) → mismo mensaje genérico", async () => {
    prepararCuenta(usuarioBase({ password_hash: null }));
    repoUsuarios.registrarIntentoFallido.mockResolvedValue(usuarioBase({ password_hash: null }) as never);

    const error = await errorDelLogin("cliente@correo.com", PASSWORD);
    expect(error.codigo).toBe("CREDENCIALES_INVALIDAS");
  });

  test("RN1: con contraseña incorrecta no revela el estado de la cuenta", async () => {
    prepararCuenta(usuarioBase({ estado_cuenta: "pendiente" }));
    repoUsuarios.registrarIntentoFallido.mockResolvedValue(usuarioBase() as never);

    const error = await errorDelLogin("cliente@correo.com", "Incorrecta1");
    expect(error.codigo).toBe("CREDENCIALES_INVALIDAS");   // no CUENTA_PENDIENTE
  });
});

describe("CU-02 · RN4: límite de intentos fallidos", () => {
  test("al quinto intento fallido bloquea la cuenta y lo registra en auditoría", async () => {
    prepararCuenta(usuarioBase({ intentos_fallidos: 4 }));
    repoUsuarios.registrarIntentoFallido.mockResolvedValue(
      usuarioBase({ intentos_fallidos: 5, segundos_bloqueo: 900 }) as never
    );

    const error = await errorDelLogin("cliente@correo.com", "Incorrecta1");

    expect(error.codigo).toBe("DEMASIADOS_INTENTOS");
    expect(error.estadoHttp).toBe(429);
    expect(error.message).toContain("15 minutos");
    expect(eventos()).toEqual(["inicio_sesion_fallido", "bloqueo_temporal_login"]);
  });

  test("con la cuenta bloqueada no deja entrar ni con la contraseña correcta", async () => {
    prepararCuenta(usuarioBase({ segundos_bloqueo: 300 }));

    const error = await errorDelLogin("cliente@correo.com", PASSWORD);

    expect(error.codigo).toBe("DEMASIADOS_INTENTOS");
    expect(error.message).toContain("5 minutos");
    expect(repoUsuarios.registrarInicioSesionExitoso).not.toHaveBeenCalled();
  });
});

describe("CU-02 · RN1: estado de la cuenta", () => {
  test("5c: cuenta Pendiente → CUENTA_PENDIENTE", async () => {
    prepararCuenta(usuarioBase({ estado_cuenta: "pendiente", id_estado_cuenta: 1 }));
    const error = await errorDelLogin("cliente@correo.com", PASSWORD);
    expect(error.codigo).toBe("CUENTA_PENDIENTE");
    expect(error.estadoHttp).toBe(403);
    expect(eventos()).toEqual(["inicio_sesion_cuenta_no_activa"]);
  });

  test("5d: cuenta Bloqueada → CUENTA_NO_HABILITADA", async () => {
    prepararCuenta(usuarioBase({ estado_cuenta: "bloqueado", id_estado_cuenta: 4 }));
    const error = await errorDelLogin("cliente@correo.com", PASSWORD);
    expect(error.codigo).toBe("CUENTA_NO_HABILITADA");
    expect(repoUsuarios.registrarInicioSesionExitoso).not.toHaveBeenCalled();
  });
});

describe("CU-02 · RN5: bloqueo por inactividad", () => {
  test("5f: cuenta en estado Inactivo → CUENTA_INACTIVA con el link de WhatsApp", async () => {
    prepararCuenta(usuarioBase({ estado_cuenta: "inactivo", id_estado_cuenta: 3 }));

    const error = await errorDelLogin("cliente@correo.com", PASSWORD);

    expect(error.codigo).toBe("CUENTA_INACTIVA");
    expect(error.estadoHttp).toBe(403);
    expect(error.message).toContain("6 meses");
    expect(error.datos).toEqual({ whatsapp: "https://wa.me/5493764000000" });
  });

  test("5f: cuenta activa con 6 meses sin actividad → pasa a Inactivo en ese momento", async () => {
    prepararCuenta(usuarioBase({ inactiva_por_tiempo: true }));

    const error = await errorDelLogin("cliente@correo.com", PASSWORD);

    expect(error.codigo).toBe("CUENTA_INACTIVA");
    expect(repoUsuarios.marcarInactivaPorInactividad).toHaveBeenCalledWith(10);
    expect(eventos()).toEqual(["bloqueo_por_inactividad"]);
    expect(repoUsuarios.registrarInicioSesionExitoso).not.toHaveBeenCalled();
  });

  test("con menos de 6 meses sin actividad inicia la sesión normalmente", async () => {
    prepararCuenta(usuarioBase({ inactiva_por_tiempo: false }));
    await expect(iniciarSesionCasoDeUso({ email: "cliente@correo.com", password: PASSWORD })).resolves.toHaveProperty("token");
    expect(repoUsuarios.marcarInactivaPorInactividad).not.toHaveBeenCalled();
  });
});
