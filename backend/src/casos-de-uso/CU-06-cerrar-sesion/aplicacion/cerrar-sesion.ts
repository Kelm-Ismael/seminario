// CU-06 Cerrar sesión
//  - cerrarSesionCasoDeUso: cierra solo la sesión de este dispositivo (flujo normal).
//  - cerrarTodasLasSesionesCasoDeUso: cierra la sesión en todos los dispositivos (FA2).
import type { ContenidoToken } from "../../../compartido/sesion/sesion.tipos.ts";
import { invalidarSesionesDelUsuario } from "../../../compartido/sesion/sesiones.repositorio.ts";
import { revocarToken } from "../infraestructura/repositorios/sesion-revocada.repositorio.ts";
import { registrarEventoAuditoria } from "../infraestructura/repositorios/log-auditoria.repositorio.ts";

// RN2: el token deja de servir aunque no haya vencido. RN7: se audita.
export const cerrarSesionCasoDeUso = async (sesion: ContenidoToken) => {
  await revocarToken(sesion.jti, sesion.id_cliente, sesion.exp);
  await registrarEventoAuditoria(sesion.id_cliente, "cierre_sesion");
};

// RN4: sube la versión de sesión del usuario; todos sus tokens anteriores dejan de valer. RN7: se audita.
export const cerrarTodasLasSesionesCasoDeUso = async (sesion: ContenidoToken) => {
  await invalidarSesionesDelUsuario(sesion.id_cliente);
  await registrarEventoAuditoria(sesion.id_cliente, "cierre_sesion_todos");
};
