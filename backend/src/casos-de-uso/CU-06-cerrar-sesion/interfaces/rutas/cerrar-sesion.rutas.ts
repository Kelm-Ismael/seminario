// Rutas del CU-06 Cerrar sesión
import { Router } from "express";
import { verificarSesion } from "../../../../compartido/sesion/verificar-sesion.middleware.ts";
import { cerrarSesionController, cerrarTodasLasSesionesController } from "../controladores/cerrar-sesion.controlador.ts";

const router = Router();

router.post("/logout", verificarSesion, cerrarSesionController);
router.post("/logout/todos", verificarSesion, cerrarTodasLasSesionesController);

export default router;
