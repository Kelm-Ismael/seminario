import { Router } from "express"; // importa Router de Express

import { crearClienteController,obtenerClientesController } from "../controladores/cliente.controlador.ts"; // importamos el controller


const router = Router();

router.post("/clientes", crearClienteController);
router.get("/clientes", obtenerClientesController);

export default router;
