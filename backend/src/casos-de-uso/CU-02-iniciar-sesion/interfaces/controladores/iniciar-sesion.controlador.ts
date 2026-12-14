// Controladores (Express) del CU-02 Iniciar sesión
import type { Request, Response } from "express";
import { iniciarSesionCasoDeUso } from "../../aplicacion/iniciar-sesion.ts";
import { iniciarSesionGoogleCasoDeUso } from "../../aplicacion/iniciar-sesion-google.ts";
import { ErrorInicioSesion } from "../../dominio/error-inicio-sesion.ts";
import { buscarClientePorId } from "../../infraestructura/repositorios/cliente.repositorio.ts";
import type { ContenidoToken } from "../../dominio/sesion.entidad.ts";

const responderError = (res: Response, error: unknown, mensajeGenerico: string) => {
  if (error instanceof ErrorInicioSesion) {
    res.status(error.estadoHttp).json({ codigo: error.codigo, message: error.message, ...error.datos });
    return;
  }
  console.error(error);
  res.status(500).json({ codigo: "ERROR_INTERNO", message: mensajeGenerico });
};

// POST /login  { email, password }
export const iniciarSesionController = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body ?? {};
    const sesion = await iniciarSesionCasoDeUso({ email, password });
    res.status(200).json({ mensaje: "Inicio de sesión exitoso", ...sesion });
  } catch (error) {
    responderError(res, error, "Error al iniciar sesión");
  }
};

// POST /login/google  { idToken }
export const iniciarSesionGoogleController = async (req: Request, res: Response) => {
  try {
    const { idToken } = req.body ?? {};
    const sesion = await iniciarSesionGoogleCasoDeUso(idToken);
    res.status(200).json({ mensaje: "Inicio de sesión exitoso", ...sesion });
  } catch (error) {
    responderError(res, error, "Error al iniciar sesión con Google");
  }
};

// GET /sesion  (con Authorization: Bearer <token>)
// Devuelve los datos del cliente logueado; el panel lo usa para saber quién es.
export const obtenerSesionController = async (_req: Request, res: Response) => {
  try {
    const sesion = res.locals.sesion as ContenidoToken;
    const cliente = await buscarClientePorId(sesion.id_cliente);

    if (!cliente) {
      res.status(401).json({ codigo: "SESION_INVALIDA", message: "Tu sesión venció. Iniciá sesión de nuevo." });
      return;
    }

    res.status(200).json({
      cliente: {
        id_cliente: cliente.id_cliente,
        email: sesion.email,
        nombre: cliente.nombre,
        apellido: cliente.apellido
      },
      expira_en: new Date(sesion.exp * 1000).toISOString()
    });
  } catch (error) {
    responderError(res, error, "Error al obtener la sesión");
  }
};
