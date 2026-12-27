// CU-05: cambiar la contraseña desde el panel del cliente
import { ErrorCambioContrasena } from "../dominio/error-cambio-contrasena.ts";
import {
  actualizarPasswordHash,
  obtenerPasswordHash
} from "../infraestructura/repositorios/contrasena.repositorio.ts";
import { registrarEventoAuditoria } from "../infraestructura/repositorios/log-auditoria.repositorio.ts";
import { encriptarPassword, verificarPassword } from "../infraestructura/seguridad/contrasena.util.ts";
import { validarPassword } from "../infraestructura/validacion/contrasena.validaciones.ts";
import { invalidarSesionesDelUsuario } from "../../../compartido/sesion/sesiones.repositorio.ts";
import { generarTokenSesion } from "../../../compartido/sesion/token-sesion.util.ts";

interface DatosCambioContrasena {
  actual: unknown;
  nueva: unknown;
}

// email: el de la sesión actual, para emitirle un token nuevo
export const cambiarContrasenaCasoDeUso = async (id_cliente: number, { actual, nueva }: DatosCambioContrasena, email = "") => {
  if (typeof actual !== "string" || !actual) {
    throw new ErrorCambioContrasena("DATOS_INVALIDOS", 400, "Ingresá tu contraseña actual");
  }

  if (!validarPassword(nueva)) {
    throw new ErrorCambioContrasena(
      "CONTRASENA_DEBIL",
      400,
      "La nueva contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número"
    );
  }

  const usuario = await obtenerPasswordHash(id_cliente);
  if (!usuario) {
    throw new ErrorCambioContrasena("CUENTA_NO_ENCONTRADA", 404, "No se encontró tu cuenta");
  }

  // RN2 del CU-02: las cuentas creadas con Google no tienen contraseña local
  if (!usuario.password_hash) {
    throw new ErrorCambioContrasena(
      "SIN_CONTRASENA_LOCAL",
      400,
      "Tu cuenta fue creada con Google y no tiene contraseña. Ingresá siempre con el botón de Google."
    );
  }

  const actualCorrecta = await verificarPassword(actual, usuario.password_hash);
  if (!actualCorrecta) {
    throw new ErrorCambioContrasena("CONTRASENA_ACTUAL_INCORRECTA", 400, "La contraseña actual no es correcta");
  }

  if (actual === nueva) {
    throw new ErrorCambioContrasena("MISMA_CONTRASENA", 400, "La nueva contraseña tiene que ser distinta de la actual");
  }

  await actualizarPasswordHash(id_cliente, await encriptarPassword(nueva));
  await registrarEventoAuditoria(id_cliente, "cambio_contrasena");

  // RN9 (CU-06): se cierran las sesiones de los otros dispositivos y esta sigue con un token nuevo
  const version = await invalidarSesionesDelUsuario(id_cliente);
  const { token, expiraEn } = generarTokenSesion(id_cliente, email, version);
  return { token, expira_en: expiraEn.toISOString() };
};
