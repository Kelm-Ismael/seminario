// Rutas de los turnos del cliente logueado (panel cliente).
// Todas usan el middleware de sesión del CU-02.
import { Router } from "express";
import { verificarSesion } from "../../../CU-02-iniciar-sesion/interfaces/middlewares/verificar-sesion.middleware.ts";
import {
  disponibilidadController,
  listarMisTurnosController,
  reservarTurnoController
} from "../controladores/turnos-cliente.controlador.ts";

const router = Router();

router.get("/mis-turnos", verificarSesion, listarMisTurnosController);
router.get("/mis-turnos/disponibilidad", verificarSesion, disponibilidadController);
router.post("/mis-turnos", verificarSesion, reservarTurnoController);

export default router;
