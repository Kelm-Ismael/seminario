// CU-04: consultar los datos del perfil del cliente logueado
import { ErrorPerfil } from "../dominio/error-perfil.ts";
import { buscarPerfilCliente } from "../infraestructura/repositorios/perfil.repositorio.ts";

export const obtenerPerfilCasoDeUso = async (id_cliente: number) => {
  const perfil = await buscarPerfilCliente(id_cliente);

  if (!perfil) {
    throw new ErrorPerfil("CUENTA_NO_ENCONTRADA", 404, "No se encontró tu cuenta");
  }

  return perfil;
};
