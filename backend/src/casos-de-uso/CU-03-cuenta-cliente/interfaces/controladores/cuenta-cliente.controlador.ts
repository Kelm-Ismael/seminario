// Controladores de la cuenta del cliente (todas las rutas exigen sesión)
import type { Request, Response } from "express";
import { ErrorCuenta } from "../../dominio/error-cuenta.ts";
import { obtenerPerfilCasoDeUso } from "../../aplicacion/obtener-perfil.ts";
import { cambiarContrasenaCasoDeUso } from "../../aplicacion/cambiar-contrasena.ts";
import { cambiarFotoPerfilCasoDeUso, quitarFotoPerfilCasoDeUso } from "../../aplicacion/cambiar-foto-perfil.ts";

// verificarSesion (CU-02) deja el contenido del token en res.locals.sesion
const idClienteLogueado = (res: Response): number => res.locals.sesion.id_cliente;

const responderError = (res: Response, error: unknown, mensajeGenerico: string) => {
  if (error instanceof ErrorCuenta) {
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

// PUT /cuenta/contrasena  { actual, nueva }
export const cambiarContrasenaController = async (req: Request, res: Response) => {
  try {
    const { actual, nueva } = req.body ?? {};
    await cambiarContrasenaCasoDeUso(idClienteLogueado(res), { actual, nueva });
    res.status(200).json({ mensaje: "Tu contraseña se actualizó correctamente" });
  } catch (error) {
    responderError(res, error, "Error al cambiar la contraseña");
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
