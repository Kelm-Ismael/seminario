// Controlador del CU-06 Cerrar sesión (las dos rutas exigen sesión)
import type { Request, Response } from "express";
import { cerrarSesionCasoDeUso, cerrarTodasLasSesionesCasoDeUso } from "../../aplicacion/cerrar-sesion.ts";

// POST /logout
export const cerrarSesionController = async (_req: Request, res: Response) => {
  try {
    await cerrarSesionCasoDeUso(res.locals.sesion);
    res.status(200).json({ mensaje: "Cerraste sesión" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ codigo: "ERROR_INTERNO", message: "No se pudo cerrar la sesión" });
  }
};

// POST /logout/todos
export const cerrarTodasLasSesionesController = async (_req: Request, res: Response) => {
  try {
    await cerrarTodasLasSesionesCasoDeUso(res.locals.sesion);
    res.status(200).json({ mensaje: "Cerraste sesión en todos los dispositivos" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ codigo: "ERROR_INTERNO", message: "No se pudieron cerrar las sesiones" });
  }
};
