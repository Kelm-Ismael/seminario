// Rutas
import { Router } from "express";
import {
  registrarUsuarioController,
  activarCuentaController,
  reenviarCodigoController,
  verificarCuentaGoogleController,
  registrarConGoogleController
} from "../controladores/registrar-usuario.controlador.ts";

const router = Router();

router.post("/registro", registrarUsuarioController);
router.post("/verificar-cuenta", activarCuentaController);
router.post("/reenviar-codigo", reenviarCodigoController);
router.post("/registro/google/verificar", verificarCuentaGoogleController);
router.post("/registro/google", registrarConGoogleController);

export default router;
