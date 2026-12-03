import { Router } from "express";
import {
    crearTurnoControlador,
    obtenerTurnosController,
    obtenerTurnoPorIdController,
    actualizarTurnoController,
    cancelarTurnoController
} from "../controladores/turno.controlador.ts";


const router = Router();

router.post("/", crearTurnoControlador);
router.get("/", obtenerTurnosController);
router.get("/:id", obtenerTurnoPorIdController);
router.put("/:id", actualizarTurnoController);
router.delete("/:id", cancelarTurnoController);

export default router;