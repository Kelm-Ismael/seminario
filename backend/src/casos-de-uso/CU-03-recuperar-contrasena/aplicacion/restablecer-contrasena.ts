// CU-03 paso 2: el usuario ingresa el código y su contraseña nueva.
import { ErrorRecuperarContrasena } from "../dominio/error-recuperar-contrasena.ts";
import { REGLAS_RECUPERACION } from "../dominio/codigo-recuperacion.entidad.ts";
import { buscarCuentaPorEmail, actualizarPasswordHash } from "../infraestructura/repositorios/cuenta.repositorio.ts";
import {
  buscarCodigoActivo,
  cambiarEstadoCodigo,
  registrarIntentoFallido
} from "../infraestructura/repositorios/codigo-recuperacion.repositorio.ts";
import { registrarEventoAuditoria } from "../infraestructura/repositorios/log-auditoria.repositorio.ts";
import { invalidarSesionesDelUsuario } from "../../../compartido/sesion/sesiones.repositorio.ts";
import { encriptarPassword, verificarPassword } from "../infraestructura/seguridad/codigo.util.ts";
import { validarCodigo, validarEmail, validarPassword } from "../infraestructura/validacion/recuperar.validaciones.ts";
import { enviarCorreo } from "../../../compartido/email/correo.servicio.ts";
import { asuntoAvisoCambio, htmlAvisoCambio } from "../infraestructura/email/recuperacion.plantillas.ts";
import { URL_WHATSAPP } from "./urls.ts";

interface DatosRestablecer {
  email: unknown;
  codigo: unknown;
  nueva: unknown;
}

const codigoInvalido = () =>
  new ErrorRecuperarContrasena("CODIGO_INVALIDO", 400, "El código es incorrecto. Revisalo o pedí uno nuevo.");

export const restablecerContrasenaCasoDeUso = async ({ email, codigo, nueva }: DatosRestablecer) => {
  if (!validarEmail(email) || !validarCodigo(codigo)) {
    throw new ErrorRecuperarContrasena("DATOS_INVALIDOS", 400, "Ingresá tu email y el código de 6 dígitos");
  }
  if (!validarPassword(nueva)) {
    throw new ErrorRecuperarContrasena(
      "CONTRASENA_DEBIL",
      400,
      "La nueva contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número"
    );
  }

  // RN1: si la cuenta no existe o no puede recuperar, se responde igual que con un código incorrecto
  const cuenta = await buscarCuentaPorEmail(email.trim());
  if (!cuenta || cuenta.estado_cuenta !== "activo" || !cuenta.password_hash) throw codigoInvalido();

  const registro = await buscarCodigoActivo(cuenta.id_usuario);
  if (!registro) throw codigoInvalido();

  // RN2: vence a los 15 minutos
  if (new Date(registro.token_expira).getTime() < Date.now()) {
    await cambiarEstadoCodigo(registro.id_token, "expirado");
    throw new ErrorRecuperarContrasena("CODIGO_VENCIDO", 400, "El código venció. Pedí uno nuevo.");
  }

  // RN3: al 5.º intento incorrecto el código se anula
  if (registro.token_validacion !== codigo) {
    const actualizado = await registrarIntentoFallido(registro.id_token);
    if (actualizado && actualizado.intentos_fallidos >= REGLAS_RECUPERACION.MAX_INTENTOS) {
      await cambiarEstadoCodigo(registro.id_token, "expirado");
      throw new ErrorRecuperarContrasena(
        "INTENTOS_AGOTADOS",
        400,
        "Superaste el máximo de intentos. Pedí un código nuevo."
      );
    }
    throw codigoInvalido();
  }

  // RN8: la contraseña nueva tiene que ser distinta de la anterior (el código no se gasta)
  if (await verificarPassword(nueva, cuenta.password_hash)) {
    throw new ErrorRecuperarContrasena(
      "MISMA_CONTRASENA",
      400,
      "La nueva contraseña tiene que ser distinta de la anterior"
    );
  }

  // RN5: el código se usa una sola vez. RN7: se limpian los intentos y el bloqueo del login.
  await cambiarEstadoCodigo(registro.id_token, "utilizado");
  await actualizarPasswordHash(cuenta.id_usuario, await encriptarPassword(nueva));
  await registrarEventoAuditoria(cuenta.id_usuario, "recuperacion_contrasena");
  // RN8 (CU-06): al recuperar la contraseña se cierran todas las sesiones abiertas
  await invalidarSesionesDelUsuario(cuenta.id_usuario);

  // RN7: aviso por email. Si falla, la contraseña igual quedó cambiada.
  try {
    await enviarCorreo(cuenta.email, asuntoAvisoCambio, htmlAvisoCambio(cuenta.nombre, URL_WHATSAPP));
  } catch (error) {
    console.error("No se pudo enviar el aviso de cambio de contraseña:", error);
  }
};
