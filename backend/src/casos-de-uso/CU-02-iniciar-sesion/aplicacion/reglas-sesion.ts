// Partes comunes al login con email y al login con Google:
// RN1 (estado de la cuenta) y la creación de la sesión.
import { ErrorInicioSesion } from "../dominio/error-inicio-sesion.ts";
import type { Usuario } from "../dominio/usuario.entidad.ts";
import type { Cliente } from "../dominio/cliente.entidad.ts";
import type { Sesion } from "../dominio/sesion.entidad.ts";
import { registrarEventoAuditoria } from "../infraestructura/repositorios/log-auditoria.repositorio.ts";
import { generarTokenSesion } from "../infraestructura/seguridad/token-sesion.util.ts";

// RN1: solo las cuentas en estado "activo" pueden iniciar sesión.
// Se llama DESPUÉS de validar la contraseña (o el token de Google),
// para no revelar qué emails existen.
export const comprobarEstadoCuenta = async (usuario: Usuario) => {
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

  // 5d
  throw new ErrorInicioSesion(
    "CUENTA_NO_HABILITADA",
    403,
    "Tu cuenta no se encuentra habilitada. Comunicate con el establecimiento."
  );
};

export const crearSesion = (usuario: Usuario, cliente: Cliente): Sesion => {
  const { token, expiraEn } = generarTokenSesion(cliente.id_cliente, usuario.email);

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
