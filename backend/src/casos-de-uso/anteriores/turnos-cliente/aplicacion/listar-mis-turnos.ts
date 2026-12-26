import { listarTurnosDelCliente } from "../infraestructura/repositorios/turno-cliente.repositorio.ts";

export const listarMisTurnosCasoDeUso = async (id_cliente: number) => listarTurnosDelCliente(id_cliente);
