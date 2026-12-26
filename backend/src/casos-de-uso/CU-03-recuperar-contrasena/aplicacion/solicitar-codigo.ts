// CU-03 paso 1: el usuario pide un código para recuperar la contraseña.
// RN1: la respuesta es siempre la misma, exista o no la cuenta (no revela qué emails están registrados).
//      Lo que cambia es el email que recibe la persona según el estado de su cuenta.
import { ErrorRecuperarContrasena } from "../dominio/error-recuperar-contrasena.ts";
import { REGLAS_RECUPERACION } from "../dominio/codigo-recuperacion.entidad.ts";
import { buscarCuentaPorEmail } from "../infraestructura/repositorios/cuenta.repositorio.ts";
import {
  anularCodigosActivos,
  buscarUltimoCodigo,
  crearCodigo
} from "../infraestructura/repositorios/codigo-recuperacion.repositorio.ts";
import { registrarEventoAuditoria } from "../infraestructura/repositorios/log-auditoria.repositorio.ts";
import { generarCodigo, calcularVencimiento } from "../infraestructura/seguridad/codigo.util.ts";
import { validarEmail } from "../infraestructura/validacion/recuperar.validaciones.ts";
import { enviarCorreo } from "../../../compartido/email/correo.servicio.ts";
import * as plantillas from "../infraestructura/email/recuperacion.plantillas.ts";
import { URL_ACTIVAR, URL_LOGIN, URL_WHATSAPP } from "./urls.ts";

export const MENSAJE_GENERICO =
  "Si el email está registrado, te enviamos un correo con los pasos para recuperar tu contraseña.";

export const solicitarCodigoCasoDeUso = async (email: unknown): Promise<string> => {
  if (!validarEmail(email)) {
    throw new ErrorRecuperarContrasena("EMAIL_INVALIDO", 400, "Ingresá un email válido");
  }

  const cuenta = await buscarCuentaPorEmail(email.trim());
  if (!cuenta) return MENSAJE_GENERICO;

  // RN4: como mucho un correo cada 60 segundos por cuenta (se ignora en silencio para no revelar nada)
  const ultimo = await buscarUltimoCodigo(cuenta.id_usuario);
  if (ultimo) {
    const segundos = (Date.now() - new Date(ultimo.creado_en).getTime()) / 1000;
    if (segundos < REGLAS_RECUPERACION.SEGUNDOS_REENVIO) return MENSAJE_GENERICO;
  }

  // RN6: solo las cuentas Activas con contraseña propia reciben código
  if (cuenta.estado_cuenta === "pendiente") {
    await enviarCorreo(cuenta.email, plantillas.asuntoCuentaPendiente, plantillas.htmlCuentaPendiente(cuenta.nombre, URL_ACTIVAR));
    return MENSAJE_GENERICO;
  }
  if (cuenta.estado_cuenta !== "activo") {
    await enviarCorreo(cuenta.email, plantillas.asuntoCuentaNoDisponible, plantillas.htmlCuentaNoDisponible(cuenta.nombre, URL_WHATSAPP));
    return MENSAJE_GENERICO;
  }
  if (!cuenta.password_hash) {
    // RN2 del CU-02: las cuentas de Google no tienen contraseña local
    await enviarCorreo(cuenta.email, plantillas.asuntoCuentaGoogle, plantillas.htmlCuentaGoogle(cuenta.nombre, URL_LOGIN));
    return MENSAJE_GENERICO;
  }

  // RN5: el código nuevo anula al anterior
  await anularCodigosActivos(cuenta.id_usuario);
  const codigo = generarCodigo();
  await crearCodigo(cuenta.id_usuario, codigo, calcularVencimiento());

  await enviarCorreo(
    cuenta.email,
    plantillas.asuntoCodigo,
    plantillas.htmlCodigo(cuenta.nombre, codigo, REGLAS_RECUPERACION.MINUTOS_VALIDEZ)
  );
  await registrarEventoAuditoria(cuenta.id_usuario, "solicitud_recuperacion");

  return MENSAJE_GENERICO;
};
