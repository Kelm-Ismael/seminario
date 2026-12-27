// Middleware para proteger rutas del cliente: exige "Authorization: Bearer <token>".
// Uso en otras rutas:  router.get("/mis-turnos", verificarSesion, controlador)
// Dentro del controlador, el cliente logueado queda en res.locals.sesion.
//
// CU-06: además de la firma y el vencimiento, revisa en la base que la sesión
// no se haya cerrado (este token o todas las del usuario) y que la cuenta siga activa.
import type { Request, Response, NextFunction } from "express";
import { verificarTokenSesion } from "./token-sesion.util.ts";
import { obtenerEstadoSesion } from "./sesiones.repositorio.ts";
import { registrarActividadDiaria } from "./actividad.repositorio.ts";

const rechazar = (res: Response) =>
  res.status(401).json({ codigo: "SESION_INVALIDA", message: "Tu sesión venció o se cerró. Iniciá sesión de nuevo." });

export const verificarSesion = async (req: Request, res: Response, next: NextFunction) => {
  const cabecera = req.headers.authorization ?? "";
  const token = cabecera.startsWith("Bearer ") ? cabecera.slice(7) : "";

  const contenido = token ? verificarTokenSesion(token) : null;
  if (!contenido) {
    rechazar(res);
    return;
  }

  try {
    const estado = await obtenerEstadoSesion(contenido.id_cliente, contenido.jti);
    // RN2 (token cerrado), RN4 (todas las sesiones cerradas) y RN5 (cuenta no activa)
    if (!estado || estado.revocada || estado.version_sesion !== contenido.ver || !estado.activa) {
      rechazar(res);
      return;
    }
  } catch (error) {
    console.error("No se pudo verificar la sesión:", error);
    res.status(500).json({ codigo: "ERROR_INTERNO", message: "No se pudo verificar la sesión" });
    return;
  }

  res.locals.sesion = contenido;

  // RN5 del CU-02: usar el panel cuenta como actividad (sin hacer esperar la respuesta)
  registrarActividadDiaria(contenido.id_cliente).catch((error) =>
    console.error("No se pudo registrar la actividad del cliente:", error)
  );

  next();
};
