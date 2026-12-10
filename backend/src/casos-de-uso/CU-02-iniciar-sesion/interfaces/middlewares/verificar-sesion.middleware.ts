// Middleware para proteger rutas del cliente: exige "Authorization: Bearer <token>".
// Uso en otras rutas:  router.get("/mis-turnos", verificarSesion, controlador)
// Dentro del controlador, el cliente logueado queda en res.locals.sesion.
import type { Request, Response, NextFunction } from "express";
import { verificarTokenSesion } from "../../infraestructura/seguridad/token-sesion.util.ts";

export const verificarSesion = (req: Request, res: Response, next: NextFunction) => {
  const cabecera = req.headers.authorization ?? "";
  const token = cabecera.startsWith("Bearer ") ? cabecera.slice(7) : "";

  const contenido = token ? verificarTokenSesion(token) : null;
  if (!contenido) {
    res.status(401).json({ codigo: "SESION_INVALIDA", message: "Tu sesión venció. Iniciá sesión de nuevo." });
    return;
  }

  res.locals.sesion = contenido;
  next();
};
