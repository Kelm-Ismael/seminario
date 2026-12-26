// Rutas del CU-03 Recuperar contraseña (públicas: el usuario no tiene sesión)
import { Router } from "express";
import {
  solicitarCodigoController,
  restablecerContrasenaController
} from "../controladores/recuperar-contrasena.controlador.ts";

const router = Router();

router.post("/recuperar-contrasena", solicitarCodigoController);
router.post("/restablecer-contrasena", restablecerContrasenaController);

export default router;
