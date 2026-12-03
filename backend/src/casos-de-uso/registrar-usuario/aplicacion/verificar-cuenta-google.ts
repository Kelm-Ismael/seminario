// Registrarse con google sso

import { buscarUsuarioPorEmail } from "../infraestructura/repositorios/usuario.repositorio.ts";
import { buscarClientePorGoogleId } from "../infraestructura/repositorios/cliente.repositorio.ts";
import { verificarTokenGoogle, type PerfilGoogle } from "../infraestructura/seguridad/google-token.util.ts";

const MENSAJE_CUENTA_EXISTENTE = "Ya existe una cuenta registrada con ese email. Iniciá sesión en su lugar.";

export const verificarCuentaGoogleCasoDeUso = async (idToken: string): Promise<PerfilGoogle> => {
  const perfil = await verificarTokenGoogle(idToken);

  const usuarioExistente = await buscarUsuarioPorEmail(perfil.email);
  if (usuarioExistente) {
    throw new Error(MENSAJE_CUENTA_EXISTENTE);
  }

  const clienteExistente = await buscarClientePorGoogleId(perfil.googleId);
  if (clienteExistente) {
    throw new Error(MENSAJE_CUENTA_EXISTENTE);
  }

  return perfil;
};
