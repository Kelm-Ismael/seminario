// Rutas del CU-04 Modificar perfil (menú de usuario y página Perfil del panel cliente).
import { Router } from "express";
import { verificarSesion } from "../../../../compartido/sesion/verificar-sesion.middleware.ts";
import {
  obtenerPerfilController,
  cambiarFotoController,
  quitarFotoController,
  modificarDatosController
} from "../controladores/modificar-perfil.controlador.ts";

const router = Router();

router.get("/cuenta/perfil", verificarSesion, obtenerPerfilController);
router.put("/cuenta/perfil", verificarSesion, modificarDatosController);
router.put("/cuenta/foto", verificarSesion, cambiarFotoController);
router.delete("/cuenta/foto", verificarSesion, quitarFotoController);

export default router;
