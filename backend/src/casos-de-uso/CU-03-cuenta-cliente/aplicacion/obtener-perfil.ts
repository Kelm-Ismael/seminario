import { ErrorCuenta } from "../dominio/error-cuenta.ts";
import { buscarPerfilCliente } from "../infraestructura/repositorios/cuenta-cliente.repositorio.ts";

export const obtenerPerfilCasoDeUso = async (id_cliente: number) => {
  const perfil = await buscarPerfilCliente(id_cliente);

  if (!perfil) {
    throw new ErrorCuenta("CUENTA_NO_ENCONTRADA", 404, "No se encontró tu cuenta");
  }

  return perfil;
};
