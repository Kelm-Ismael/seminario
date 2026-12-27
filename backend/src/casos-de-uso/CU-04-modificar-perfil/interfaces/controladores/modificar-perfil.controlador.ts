// Controladores del CU-04 Modificar perfil (todas las rutas exigen sesión)
import type { Request, Response } from "express";
import { ErrorPerfil } from "../../dominio/error-perfil.ts";
import { obtenerPerfilCasoDeUso } from "../../aplicacion/obtener-perfil.ts";
import { cambiarFotoPerfilCasoDeUso, quitarFotoPerfilCasoDeUso } from "../../aplicacion/cambiar-foto-perfil.ts";
import { modificarDatosPersonalesCasoDeUso } from "../../aplicacion/modificar-datos-personales.ts";

// verificarSesion (compartido) deja el contenido del token en res.locals.sesion
const idClienteLogueado = (res: Response): number => res.locals.sesion.id_cliente;

const responderError = (res: Response, error: unknown, mensajeGenerico: string) => {
  if (error instanceof ErrorPerfil) {
    res.status(error.estadoHttp).json({ codigo: error.codigo, message: error.message });
    return;
  }
  console.error(error);
  res.status(500).json({ codigo: "ERROR_INTERNO", message: mensajeGenerico });
};

// GET /cuenta/perfil
export const obtenerPerfilController = async (_req: Request, res: Response) => {
  try {
    const perfil = await obtenerPerfilCasoDeUso(idClienteLogueado(res));
    res.status(200).json(perfil);
  } catch (error) {
    responderError(res, error, "Error al obtener tu perfil");
  }
};

// PUT /cuenta/foto  { foto: "data:image/jpeg;base64,..." }
export const cambiarFotoController = async (req: Request, res: Response) => {
  try {
    const foto = await cambiarFotoPerfilCasoDeUso(idClienteLogueado(res), req.body?.foto);
    res.status(200).json({ mensaje: "Foto de perfil actualizada", foto_perfil: foto });
  } catch (error) {
    responderError(res, error, "Error al guardar la foto de perfil");
  }
};

// DELETE /cuenta/foto
export const quitarFotoController = async (_req: Request, res: Response) => {
  try {
    await quitarFotoPerfilCasoDeUso(idClienteLogueado(res));
    res.status(200).json({ mensaje: "Foto de perfil eliminada", foto_perfil: null });
  } catch (error) {
    responderError(res, error, "Error al quitar la foto de perfil");
  }
};

// PUT /cuenta/perfil  { nombre, apellido, celular }
export const modificarDatosController = async (req: Request, res: Response) => {
  try {
    const { nombre, apellido, celular } = req.body ?? {};
    const { cambio, perfil } = await modificarDatosPersonalesCasoDeUso(idClienteLogueado(res), { nombre, apellido, celular });
    res.status(200).json({
      mensaje: cambio ? "Tus datos se actualizaron correctamente" : "No hiciste cambios en tus datos",
      cambio,
      perfil
    });
  } catch (error) {
    responderError(res, error, "Error al guardar tus datos");
  }
};
