// CU-06 RN6: tarea de los procesos diarios que borra los tokens cerrados que ya vencieron
import { borrarSesionesRevocadasVencidas } from "../infraestructura/repositorios/sesion-revocada.repositorio.ts";

export const depurarSesionesRevocadasCasoDeUso = async () => ({ borradas: await borrarSesionesRevocadasVencidas() });
