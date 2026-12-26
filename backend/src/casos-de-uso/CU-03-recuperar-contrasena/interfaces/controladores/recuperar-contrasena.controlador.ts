// Controladores del CU-03 Recuperar contraseña (no exigen sesión)
import type { Request, Response } from "express";
import { ErrorRecuperarContrasena } from "../../dominio/error-recuperar-contrasena.ts";
import { solicitarCodigoCasoDeUso } from "../../aplicacion/solicitar-codigo.ts";
import { restablecerContrasenaCasoDeUso } from "../../aplicacion/restablecer-contrasena.ts";

const responderError = (res: Response, error: unknown, mensaje500: string) => {
  if (error instanceof ErrorRecuperarContrasena) {
    res.status(error.estadoHttp).json({ codigo: error.codigo, message: error.message });
    return;
  }
  console.error(error);
  res.status(500).json({ codigo: "ERROR_INTERNO", message: mensaje500 });
};

// POST /recuperar-contrasena  { email }
export const solicitarCodigoController = async (req: Request, res: Response) => {
  try {
    const mensaje = await solicitarCodigoCasoDeUso(req.body?.email);
    res.status(200).json({ mensaje });
  } catch (error) {
    responderError(res, error, "No se pudo procesar el pedido. Intentá de nuevo.");
  }
};

// POST /restablecer-contrasena  { email, codigo, nueva }
export const restablecerContrasenaController = async (req: Request, res: Response) => {
  try {
    const { email, codigo, nueva } = req.body ?? {};
    await restablecerContrasenaCasoDeUso({ email, codigo, nueva });
    res.status(200).json({ mensaje: "Tu contraseña se cambió correctamente. Ya podés iniciar sesión." });
  } catch (error) {
    responderError(res, error, "No se pudo cambiar la contraseña. Intentá de nuevo.");
  }
};
