// Ruta del CU-05 Cambiar contraseña (menú de usuario del panel cliente).
import { Router } from "express";
import { verificarSesion } from "../../../../compartido/sesion/verificar-sesion.middleware.ts";
import { cambiarContrasenaController } from "../controladores/cambiar-contrasena.controlador.ts";

const router = Router();

router.put("/cuenta/contrasena", verificarSesion, cambiarContrasenaController);

export default router;
