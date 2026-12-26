// Controlador del CU-05 Cambiar contraseña (exige sesión)
import type { Request, Response } from "express";
import { ErrorCambioContrasena } from "../../dominio/error-cambio-contrasena.ts";
import { cambiarContrasenaCasoDeUso } from "../../aplicacion/cambiar-contrasena.ts";

// PUT /cuenta/contrasena  { actual, nueva }
export const cambiarContrasenaController = async (req: Request, res: Response) => {
  try {
    const { actual, nueva } = req.body ?? {};
    await cambiarContrasenaCasoDeUso(res.locals.sesion.id_cliente, { actual, nueva });
    res.status(200).json({ mensaje: "Tu contraseña se actualizó correctamente" });
  } catch (error) {
    if (error instanceof ErrorCambioContrasena) {
      res.status(error.estadoHttp).json({ codigo: error.codigo, message: error.message });
      return;
    }
    console.error(error);
    res.status(500).json({ codigo: "ERROR_INTERNO", message: "Error al cambiar la contraseña" });
  }
};
