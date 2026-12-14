// POST /procesos-diarios/ejecutar  (Authorization: Bearer <PROCESOS_SECRETO>)
// Lo llama GitHub Actions una vez por día. Sin PROCESOS_SECRETO configurado, la ruta queda desactivada.
import { Router } from "express";
import { timingSafeEqual } from "node:crypto";
import { PROCESOS_SECRETO } from "../configuracion/env.ts";
import { ejecutarProcesosDiarios } from "./procesos-diarios.ts";

const router = Router();

const secretoValido = (recibido: string) => {
  if (!PROCESOS_SECRETO) return false;
  const a = Buffer.from(recibido);
  const b = Buffer.from(PROCESOS_SECRETO);
  return a.length === b.length && timingSafeEqual(a, b);
};

router.post("/procesos-diarios/ejecutar", async (req, res) => {
  const cabecera = req.headers.authorization ?? "";
  const token = cabecera.startsWith("Bearer ") ? cabecera.slice(7) : "";

  if (!secretoValido(token)) {
    res.status(401).json({ message: "No autorizado" });
    return;
  }

  try {
    const resultado = await ejecutarProcesosDiarios(req.query.forzar === "1");
    res.status(200).json(resultado);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al ejecutar los procesos diarios" });
  }
});

export default router;
