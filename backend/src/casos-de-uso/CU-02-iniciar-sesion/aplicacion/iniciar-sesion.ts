// CU-02 Iniciar sesión — Flujo normal (email y contraseña)

import { ErrorInicioSesion } from "../dominio/error-inicio-sesion.ts";
import type { Sesion } from "../dominio/sesion.entidad.ts";
import {
  buscarUsuarioPorEmail,
  registrarIntentoFallido,
  registrarInicioSesionExitoso
} from "../infraestructura/repositorios/usuario.repositorio.ts";
import { buscarClientePorId } from "../infraestructura/repositorios/cliente.repositorio.ts";
import { registrarEventoAuditoria } from "../infraestructura/repositorios/log-auditoria.repositorio.ts";
import { verificarPassword, compararContraHashFicticio } from "../infraestructura/seguridad/contrasena.util.ts";
import { validarEmail, validarPasswordIngresada } from "../infraestructura/validacion/login.validaciones.ts";
import { comprobarEstadoCuenta, crearSesion } from "./reglas-sesion.ts";

// RN4: límite de intentos fallidos
const MAXIMO_INTENTOS = 5;
const MINUTOS_BLOQUEO = 15;

// RN3: un único mensaje para email inexistente, contraseña incorrecta
// o cuenta sin contraseña local (registrada con Google).
const credencialesInvalidas = () =>
  new ErrorInicioSesion("CREDENCIALES_INVALIDAS", 401, "Correo o contraseña incorrectos");

const demasiadosIntentos = (segundosRestantes: number) => {
  const minutos = Math.max(1, Math.ceil(segundosRestantes / 60));
  return new ErrorInicioSesion(
    "DEMASIADOS_INTENTOS",
    429,
    `Superaste el máximo de intentos. Probá de nuevo en ${minutos} minuto${minutos === 1 ? "" : "s"}.`
  );
};

interface DatosLogin {
  email: unknown;
  password: unknown;
}

export const iniciarSesionCasoDeUso = async ({ email, password }: DatosLogin): Promise<Sesion> => {
  // Paso 4 / excepción 4a: formato de los datos
  if (!validarEmail(email)) {
    throw new ErrorInicioSesion("DATOS_INVALIDOS", 400, "Ingresá un email válido");
  }
  if (!validarPasswordIngresada(password)) {
    throw new ErrorInicioSesion("DATOS_INVALIDOS", 400, "Ingresá tu contraseña");
  }

  // Paso 5: verificar credenciales
  const usuario = await buscarUsuarioPorEmail(email.trim());
  const cliente = usuario ? await buscarClientePorId(usuario.id_usuario) : undefined;

  // 5a: el email no existe o no es de un cliente
  if (!usuario || !cliente) {
    await compararContraHashFicticio(password);
    throw credencialesInvalidas();
  }

  // RN4: cuenta bloqueada temporalmente por intentos fallidos
  if (usuario.segundos_bloqueo > 0) {
    throw demasiadosIntentos(usuario.segundos_bloqueo);
  }

  // 5e: cuenta creada con Google, no tiene contraseña local
  // 5b: contraseña incorrecta
  const passwordCorrecta = usuario.password_hash
    ? await verificarPassword(password, usuario.password_hash)
    : (await compararContraHashFicticio(password), false);

  if (!passwordCorrecta) {
    const actualizado = await registrarIntentoFallido(usuario.id_usuario, MAXIMO_INTENTOS, MINUTOS_BLOQUEO);
    await registrarEventoAuditoria(cliente.id_cliente, "inicio_sesion_fallido");

    if (actualizado && actualizado.segundos_bloqueo > 0) {
      await registrarEventoAuditoria(cliente.id_cliente, "bloqueo_temporal_login");
      throw demasiadosIntentos(actualizado.segundos_bloqueo);
    }
    throw credencialesInvalidas();
  }

  // Paso 5 (continuación): la cuenta tiene que estar en estado Activo (RN1, 5c, 5d)
  await comprobarEstadoCuenta(usuario);

  // Paso 6: se inicia la sesión
  await registrarInicioSesionExitoso(usuario.id_usuario);
  await registrarEventoAuditoria(cliente.id_cliente, "inicio_sesion");

  return crearSesion(usuario, cliente);
};
