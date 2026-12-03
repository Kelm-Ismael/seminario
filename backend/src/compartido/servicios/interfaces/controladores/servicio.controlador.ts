import { Request, Response } from "express";

import { crearServicioCasoDeUso } from "../../../../casos-de-uso/crear-servicio/aplicacion/crear-servicio.caso-de-uso";
import { obtenerServicios } from "../../../../casos-de-uso/obtener-servicios/infraestructura/repositorios/obtener-servicios.repositorio";
import { obtenerServicioPorId } from "../../../../casos-de-uso/obtener-servicio-por-id/infraestructura/repositorios/obtener-servicio-por-id.repositorio";
import { actualizarServicio } from "../../../../casos-de-uso/actualizar-servicio/infraestructura/repositorios/actualizar-servicio.repositorio";
import { eliminarServicio } from "../../../../casos-de-uso/eliminar-servicio/infraestructura/repositorios/eliminar-servicio.repositorio";

// Controller para crear servicio
export const crearServicioController = async (
    req: Request,
    res: Response
) => {
    try {

        const { nombre, precio, duracion } = req.body;

        const nuevoServicio = await crearServicioCasoDeUso(
            nombre, precio, duracion
        );

        res.status(201).json(nuevoServicio);

    } catch (error) {

        res.status(500).json({ message: "Error al crear el servicio" });

    }
};

// Controller para obtener todos los servicios
export const obtenerServiciosController = async (
    req: Request,
    res: Response
) => {
    try {

        const servicios = await obtenerServicios();

        res.status(200).json(servicios);

    } catch (error) {

        res.status(500).json({ message: "Error al obtener servicios" });

    }
};

// Controller para obtener un servicio por id
export const obtenerServicioPorIdController = async (
    req: Request,
    res: Response
) => {
    try {

        const id = Number(req.params.id);

        const servicio = await obtenerServicioPorId(id);

        if (!servicio) {
            res.status(404).json({ message: "Servicio no encontrado" });
            return;
        }

        res.status(200).json(servicio);

    } catch (error) {

        res.status(500).json({ message: "Error al obtener el servicio" });

    }
};

// Controller para actualizar un servicio
export const actualizarServicioController = async (
    req: Request,
    res: Response
) => {
    try {

        const id = Number(req.params.id);
        const { nombre, precio, duracion } = req.body;

        const servicioActualizado = await actualizarServicio(
            id, nombre, precio, duracion
        );

        if (!servicioActualizado) {
            res.status(404).json({ message: "Servicio no encontrado" });
            return;
        }

        res.status(200).json(servicioActualizado);

    } catch (error) {

        res.status(500).json({ message: "Error al actualizar el servicio" });

    }
};

// Controller para eliminar (dar de baja) un servicio
export const eliminarServicioController = async (
    req: Request,
    res: Response
) => {
    try {

        const id = Number(req.params.id);

        const servicioEliminado = await eliminarServicio(id);

        if (!servicioEliminado) {
            res.status(404).json({ message: "Servicio no encontrado" });
            return;
        }

        res.status(200).json({ message: "Servicio eliminado correctamente" });

    } catch (error) {

        res.status(500).json({ message: "Error al eliminar el servicio" });

    }
};