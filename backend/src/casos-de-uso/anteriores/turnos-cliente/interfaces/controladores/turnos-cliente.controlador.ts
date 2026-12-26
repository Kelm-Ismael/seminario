// Controladores de los turnos del cliente logueado (todas las rutas exigen sesión)
import type { Request, Response } from "express";
import { ErrorTurno } from "../../dominio/error-turno.ts";
import { consultarDisponibilidadCasoDeUso } from "../../aplicacion/consultar-disponibilidad.ts";
import { reservarTurnoCasoDeUso } from "../../aplicacion/reservar-turno.ts";
import { listarMisTurnosCasoDeUso } from "../../aplicacion/listar-mis-turnos.ts";
import { avisarTurnoReservado } from "../../infraestructura/notificaciones/aviso-turno.servicio.ts";

// verificarSesion (CU-02) deja el contenido del token en res.locals.sesion
const idClienteLogueado = (res: Response): number => res.locals.sesion.id_cliente;

const responderError = (res: Response, error: unknown, mensajeGenerico: string) => {
  if (error instanceof ErrorTurno) {
    res.status(error.estadoHttp).json({ codigo: error.codigo, message: error.message });
    return;
  }
  console.error(error);
  res.status(500).json({ codigo: "ERROR_INTERNO", message: mensajeGenerico });
};

// GET /mis-turnos
export const listarMisTurnosController = async (_req: Request, res: Response) => {
  try {
    res.status(200).json(await listarMisTurnosCasoDeUso(idClienteLogueado(res)));
  } catch (error) {
    responderError(res, error, "Error al obtener tus turnos");
  }
};

// GET /mis-turnos/disponibilidad?empleado_id=1&servicio_id=2&fecha=2026-12-17
export const disponibilidadController = async (req: Request, res: Response) => {
  try {
    const { empleado_id, servicio_id, fecha } = req.query;
    const resultado = await consultarDisponibilidadCasoDeUso({ empleado_id, servicio_id, fecha });
    res.status(200).json({ fecha: resultado.fecha, horarios: resultado.horarios });
  } catch (error) {
    responderError(res, error, "Error al consultar los horarios disponibles");
  }
};

// POST /mis-turnos  { empleado_id, servicio_id, fecha: "2026-12-17", hora: "16:00" }
export const reservarTurnoController = async (req: Request, res: Response) => {
  try {
    const { empleado_id, servicio_id, fecha, hora } = req.body ?? {};
    const turno = await reservarTurnoCasoDeUso(idClienteLogueado(res), { empleado_id, servicio_id, fecha, hora });

    // Primero se responde al front...
    res.status(201).json({
      mensaje: "Te enviamos la confirmación por email y WhatsApp.",
      turno: {
        id_turnos: turno.id_turnos,
        fecha: turno.fecha,
        estado: turno.estado,
        servicio_nombre: turno.servicio_nombre,
        empleado_nombre: turno.empleado_nombre,
        precio: turno.precio,
        duracion: turno.duracion
      }
    });

    // ...y después se mandan el email y el WhatsApp, sin hacer esperar al cliente
    avisarTurnoReservado(turno).catch((error) => console.error("Error enviando avisos del turno:", error));
  } catch (error) {
    responderError(res, error, "Error al reservar el turno");
  }
};
