// CU-04: modificar los datos personales del cliente (nombre, apellido y celular)
import { ErrorPerfil } from "../dominio/error-perfil.ts";
import type { DatosPersonales } from "../dominio/perfil-cliente.entidad.ts";
import { buscarPerfilCliente, actualizarDatosPersonales } from "../infraestructura/repositorios/perfil.repositorio.ts";
import { registrarEventoAuditoria } from "../infraestructura/repositorios/log-auditoria.repositorio.ts";
import { normalizarTexto, validarNombre, validarCelular } from "../infraestructura/validacion/perfil.validaciones.ts";

interface DatosRecibidos {
  nombre: unknown;
  apellido: unknown;
  celular: unknown;
}

export const modificarDatosPersonalesCasoDeUso = async (id_cliente: number, datos: DatosRecibidos) => {
  const nuevos: DatosPersonales = {
    nombre: normalizarTexto(datos.nombre),
    apellido: normalizarTexto(datos.apellido),
    celular: normalizarTexto(datos.celular).replace(/\s/g, "")
  };

  // RN2 y RN3
  if (!validarNombre(nuevos.nombre)) {
    throw new ErrorPerfil("NOMBRE_INVALIDO", 400, "Ingresá un nombre válido: solo letras, hasta 100 caracteres.");
  }
  if (!validarNombre(nuevos.apellido)) {
    throw new ErrorPerfil("APELLIDO_INVALIDO", 400, "Ingresá un apellido válido: solo letras, hasta 100 caracteres.");
  }
  if (!validarCelular(nuevos.celular)) {
    throw new ErrorPerfil("CELULAR_INVALIDO", 400,
      "Formato inválido. Ingresá “+”, código de país y número, entre 8 y 15 dígitos.");
  }

  const actual = await buscarPerfilCliente(id_cliente);
  if (!actual) {
    throw new ErrorPerfil("CUENTA_NO_ENCONTRADA", 404, "No se encontró tu cuenta");
  }

  // RN7: si no cambió nada, no se guarda ni se audita
  const huboCambios = actual.nombre !== nuevos.nombre || actual.apellido !== nuevos.apellido || actual.celular !== nuevos.celular;
  if (!huboCambios) {
    return { cambio: false, perfil: actual };
  }

  await actualizarDatosPersonales(id_cliente, nuevos.nombre, nuevos.apellido, nuevos.celular);
  await registrarEventoAuditoria(id_cliente, "modificacion_datos_personales");   // RN6
  return { cambio: true, perfil: { ...actual, ...nuevos } };
};
