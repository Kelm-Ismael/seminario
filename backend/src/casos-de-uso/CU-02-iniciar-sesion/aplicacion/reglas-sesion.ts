// Partes comunes al login con email y al login con Google:
// RN1 (estado de la cuenta) y la creación de la sesión.
import { ErrorInicioSesion } from "../dominio/error-inicio-sesion.ts";
import type { Usuario } from "../dominio/usuario.entidad.ts";
import type { Cliente } from "../dominio/cliente.entidad.ts";
import type { Sesion } from "../dominio/sesion.entidad.ts";
import { registrarEventoAuditoria } from "../infraestructura/repositorios/log-auditoria.repositorio.ts";
import { marcarInactivaPorInactividad } from "../infraestructura/repositorios/usuario.repositorio.ts";
import { MESES_INACTIVIDAD, WHATSAPP_NEGOCIO } from "../../../configuracion/env.ts";
import { generarTokenSesion } from "../../../compartido/sesion/token-sesion.util.ts";

// 5f: cuenta Inactiva (RN5). El cliente tiene que escribir a la peluquería.
const cuentaInactiva = () =>
  new ErrorInicioSesion(
    "CUENTA_INACTIVA",
    403,
    `Tu cuenta fue bloqueada por no registrar actividad durante ${MESES_INACTIVIDAD} meses. ` +
      "Para reactivarla, comunicate con la peluquería.",
    { whatsapp: `https://wa.me/${WHATSAPP_NEGOCIO}` }
  );

// RN1: solo las cuentas en estado "activo" pueden iniciar sesión.
// Se llama DESPUÉS de validar la contraseña (o el token de Google),
// para no revelar qué emails existen.
export const comprobarEstadoCuenta = async (usuario: Usuario) => {
  // RN5: si pasó el plazo sin actividad, la cuenta pasa a Inactivo en este momento
  // (por si el proceso diario todavía no la marcó)
  if (usuario.estado_cuenta === "activo" && usuario.inactiva_por_tiempo) {
    await marcarInactivaPorInactividad(usuario.id_usuario);
    await registrarEventoAuditoria(usuario.id_usuario, "bloqueo_por_inactividad");
    throw cuentaInactiva();
  }

  if (usuario.estado_cuenta === "activo") return;

  await registrarEventoAuditoria(usuario.id_usuario, "inicio_sesion_cuenta_no_activa");

  // 5c
  if (usuario.estado_cuenta === "pendiente") {
    throw new ErrorInicioSesion(
      "CUENTA_PENDIENTE",
      403,
      "Tu cuenta todavía no fue verificada. Ingresá el código que te enviamos por correo o pedí uno nuevo."
    );
  }

  // 5f
  if (usuario.estado_cuenta === "inactivo") {
    throw cuentaInactiva();
  }

  // 5d
  throw new ErrorInicioSesion(
    "CUENTA_NO_HABILITADA",
    403,
    "Tu cuenta no se encuentra habilitada. Comunicate con el establecimiento."
  );
};

export const crearSesion = (usuario: Usuario, cliente: Cliente): Sesion => {
  const { token, expiraEn } = generarTokenSesion(cliente.id_cliente, usuario.email, usuario.version_sesion ?? 0);

  return {
    token,
    expira_en: expiraEn.toISOString(),
    cliente: {
      id_cliente: cliente.id_cliente,
      email: usuario.email,
      nombre: cliente.nombre,
      apellido: cliente.apellido
    }
  };
};
