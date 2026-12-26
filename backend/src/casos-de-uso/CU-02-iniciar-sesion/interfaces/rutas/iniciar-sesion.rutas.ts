// Rutas del CU-02 Iniciar sesión
import { Router } from "express";
import {
  iniciarSesionController,
  iniciarSesionGoogleController,
  obtenerSesionController
} from "../controladores/iniciar-sesion.controlador.ts";
import { verificarSesion } from "../../../../compartido/sesion/verificar-sesion.middleware.ts";

const router = Router();

router.post("/login", iniciarSesionController);
router.post("/login/google", iniciarSesionGoogleController);
router.get("/sesion", verificarSesion, obtenerSesionController);

export default router;
