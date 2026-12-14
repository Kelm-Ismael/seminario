// CU-02 Iniciar sesión — FA1: inicio de sesión mediante cuenta de Google

import { ErrorInicioSesion } from "../dominio/error-inicio-sesion.ts";
import type { Sesion } from "../dominio/sesion.entidad.ts";
import { buscarUsuarioPorEmail, buscarUsuarioPorId, registrarInicioSesionExitoso } from "../infraestructura/repositorios/usuario.repositorio.ts";
import {
  buscarClientePorGoogleId,
  buscarClientePorId,
  vincularGoogleId
} from "../infraestructura/repositorios/cliente.repositorio.ts";
import { registrarEventoAuditoria } from "../infraestructura/repositorios/log-auditoria.repositorio.ts";
import { verificarTokenGoogle, type PerfilGoogle } from "../infraestructura/seguridad/google-token.util.ts";
import { comprobarEstadoCuenta, crearSesion } from "./reglas-sesion.ts";

export const iniciarSesionGoogleCasoDeUso = async (idToken: unknown): Promise<Sesion> => {
  // 2f: el Sistema verifica la validez del token recibido (FA1-2f.b)
  let perfil: PerfilGoogle;
  try {
    perfil = await verificarTokenGoogle(typeof idToken === "string" ? idToken : "");
  } catch (error: any) {
    throw new ErrorInicioSesion(
      "GOOGLE_TOKEN_INVALIDO",
      401,
      error?.message || "No se pudo validar tu cuenta de Google. Intentá de nuevo."
    );
  }

  // 2f: comprueba que el correo esté registrado.
  // Primero por Google ID; si no, por email (cliente registrado con formulario).
  let cliente = await buscarClientePorGoogleId(perfil.googleId);
  let usuario = cliente ? await buscarUsuarioPorId(cliente.id_cliente) : undefined;

  if (!cliente) {
    usuario = await buscarUsuarioPorEmail(perfil.email);
    cliente = usuario ? await buscarClientePorId(usuario.id_usuario) : undefined;
  }

  // FA1-2f.a: correo de Google no registrado
  if (!usuario || !cliente) {
    throw new ErrorInicioSesion(
      "GOOGLE_NO_REGISTRADO",
      404,
      "No existe una cuenta asociada a ese correo de Google. Registrate para continuar."
    );
  }

  // FA1-2f.c: la cuenta tiene que estar en estado Activo
  await comprobarEstadoCuenta(usuario);

  if (!cliente.id_google_sso) {
    await vincularGoogleId(cliente.id_cliente, perfil.googleId);
  }

  // 2g: se inicia la sesión y retorna al paso 6
  await registrarInicioSesionExitoso(usuario.id_usuario);
  await registrarEventoAuditoria(cliente.id_cliente, "inicio_sesion_google");

  return crearSesion(usuario, cliente);
};
