// Cambiar o quitar la foto de perfil del cliente
import { ErrorCuenta } from "../dominio/error-cuenta.ts";
import { actualizarFotoPerfil } from "../infraestructura/repositorios/cuenta-cliente.repositorio.ts";
import { registrarEventoAuditoria } from "../infraestructura/repositorios/log-auditoria.repositorio.ts";
import { validarFoto } from "../infraestructura/validacion/cuenta.validaciones.ts";

export const cambiarFotoPerfilCasoDeUso = async (id_cliente: number, foto: unknown) => {
  if (!validarFoto(foto)) {
    throw new ErrorCuenta(
      "FOTO_INVALIDA",
      400,
      "La imagen no es válida. Usá una foto JPG, PNG o WEBP."
    );
  }

  await actualizarFotoPerfil(id_cliente, foto);
  await registrarEventoAuditoria(id_cliente, "cambio_foto_perfil");
  return foto;
};

export const quitarFotoPerfilCasoDeUso = async (id_cliente: number) => {
  await actualizarFotoPerfil(id_cliente, null);
  await registrarEventoAuditoria(id_cliente, "eliminacion_foto_perfil");
};
