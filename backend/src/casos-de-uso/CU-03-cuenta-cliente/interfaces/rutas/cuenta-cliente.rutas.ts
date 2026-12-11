// Rutas de la cuenta del cliente (menú de usuario del panel cliente).
// Todas usan el middleware de sesión del CU-02.
import { Router } from "express";
import { verificarSesion } from "../../../CU-02-iniciar-sesion/interfaces/middlewares/verificar-sesion.middleware.ts";
import {
  obtenerPerfilController,
  cambiarContrasenaController,
  cambiarFotoController,
  quitarFotoController
} from "../controladores/cuenta-cliente.controlador.ts";

const router = Router();

router.get("/cuenta/perfil", verificarSesion, obtenerPerfilController);
router.put("/cuenta/contrasena", verificarSesion, cambiarContrasenaController);
router.put("/cuenta/foto", verificarSesion, cambiarFotoController);
router.delete("/cuenta/foto", verificarSesion, quitarFotoController);

export default router;
