// Procesos diarios del sistema.
// Se ejecutan una vez por día de dos formas (las dos son seguras de repetir):
//   1) node-cron dentro del servidor, a la HORA_PROCESOS_DIARIOS (hora de Argentina);
//   2) POST /procesos-diarios/ejecutar, que llama GitHub Actions todos los días.
//      Hace falta porque en el plan gratis de Render el servidor se duerme
//      y el cron interno no corre mientras duerme: el pedido lo despierta.
//
// Para agregar una tarea nueva (por ejemplo, el recordatorio de turnos del día
// siguiente, cuando se haga el caso de uso de turnos), sumarla a TAREAS.
import cron from "node-cron";
import { HORA_PROCESOS_DIARIOS } from "../configuracion/env.ts";
import { controlarInactividadCasoDeUso } from "../casos-de-uso/CU-02-iniciar-sesion/aplicacion/controlar-inactividad.ts";
import { depurarSesionesRevocadasCasoDeUso } from "../casos-de-uso/CU-06-cerrar-sesion/aplicacion/depurar-sesiones-revocadas.ts";

interface Tarea {
  nombre: string;
  ejecutar: () => Promise<Record<string, unknown>>;
}

const TAREAS: Tarea[] = [
  { nombre: "inactividad-cuentas", ejecutar: controlarInactividadCasoDeUso },
  { nombre: "sesiones-revocadas-vencidas", ejecutar: depurarSesionesRevocadasCasoDeUso },   // CU-06 RN6
  // { nombre: "recordatorio-turnos", ejecutar: recordarTurnosDeMananaCasoDeUso },   ← caso de uso de turnos
];

const ZONA = "America/Argentina/Buenos_Aires";
let enCurso: Promise<Record<string, unknown>> | null = null;

const hoyEnArgentina = () => new Date().toLocaleDateString("sv-SE", { timeZone: ZONA });
let ultimaEjecucion = "";   // "2026-12-14": evita correr dos veces el mismo día en este servidor

export const ejecutarProcesosDiarios = async (forzar = false) => {
  if (enCurso) return enCurso;                       // si ya está corriendo, se espera esa misma ejecución
  if (!forzar && ultimaEjecucion === hoyEnArgentina()) {
    return { omitido: "ya se ejecutó hoy", fecha: ultimaEjecucion };
  }

  enCurso = (async () => {
    const resultado: Record<string, unknown> = { fecha: hoyEnArgentina() };
    for (const tarea of TAREAS) {
      const inicio = Date.now();
      try {
        resultado[tarea.nombre] = { ...(await tarea.ejecutar()), ms: Date.now() - inicio };
      } catch (error: any) {
        console.error(`🔴 Proceso diario "${tarea.nombre}" falló:`, error);
        resultado[tarea.nombre] = { error: error?.message ?? String(error) };
      }
    }
    ultimaEjecucion = hoyEnArgentina();
    console.log("🗓️ Procesos diarios:", JSON.stringify(resultado));
    return resultado;
  })();

  try {
    return await enCurso;
  } finally {
    enCurso = null;
  }
};

export const iniciarProcesosDiarios = () => {
  const [hora, minuto] = HORA_PROCESOS_DIARIOS.split(":").map((n) => Number(n));
  const h = Number.isInteger(hora) && hora! >= 0 && hora! <= 23 ? hora : 9;
  const m = Number.isInteger(minuto) && minuto! >= 0 && minuto! <= 59 ? minuto : 0;

  cron.schedule(`${m} ${h} * * *`, () => {
    ejecutarProcesosDiarios().catch((error) => console.error("🔴 Error en procesos diarios:", error));
  }, { timezone: ZONA });

  console.log(`🗓️ Procesos diarios programados todos los días a las ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")} (Argentina)`);
};
