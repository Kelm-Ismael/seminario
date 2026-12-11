// Horarios libres de un profesional en un día, para un servicio.
// Se arman turnos cada 60 minutos dentro de las franjas de atención del
// profesional (horarios_empleados), sin pisar turnos que ya tiene (teniendo en
// cuenta la duración de cada servicio) y sin horarios ya pasados.
import { ErrorTurno } from "../dominio/error-turno.ts";
import {
  buscarEmpleadoActivo,
  buscarFranjasDelDia,
  buscarOcupadosDelEmpleado,
  buscarServicioActivo
} from "../infraestructura/repositorios/turno-cliente.repositorio.ts";
import {
  aHora,
  aMinutos,
  DIAS_MAXIMOS_ANTICIPACION,
  diaDeLaSemana,
  esFechaValida,
  esIdValido,
  instanteArgentina
} from "../infraestructura/validacion/turno.validaciones.ts";

const INTERVALO_MINUTOS = 60;

// Si un profesional todavía no tiene horarios cargados se usa el horario del local:
// lunes a sábado de 09:00 a 13:00 y de 16:00 a 20:00 (igual que los datos de prueba).
const FRANJAS_POR_DEFECTO = [
  { hora_inicio: "09:00", hora_fin: "13:00" },
  { hora_inicio: "16:00", hora_fin: "20:00" }
];

const seSuperponen = (inicioA: number, finA: number, inicioB: number, finB: number) =>
  inicioA < finB && inicioB < finA;

interface Consulta {
  empleado_id: unknown;
  servicio_id: unknown;
  fecha: unknown;
}

export const consultarDisponibilidadCasoDeUso = async ({ empleado_id, servicio_id, fecha }: Consulta) => {
  const idEmpleado = Number(empleado_id);
  const idServicio = Number(servicio_id);

  if (!esIdValido(idEmpleado) || !esIdValido(idServicio) || !esFechaValida(fecha)) {
    throw new ErrorTurno("DATOS_INVALIDOS", 400, "Faltan datos para consultar los horarios");
  }

  const [servicio, empleado] = await Promise.all([
    buscarServicioActivo(idServicio),
    buscarEmpleadoActivo(idEmpleado)
  ]);
  if (!servicio) throw new ErrorTurno("SERVICIO_NO_DISPONIBLE", 404, "El servicio elegido no está disponible");
  if (!empleado) throw new ErrorTurno("PROFESIONAL_NO_DISPONIBLE", 404, "El profesional elegido no está disponible");

  const ahora = Date.now();
  const limite = ahora + DIAS_MAXIMOS_ANTICIPACION * 24 * 60 * 60 * 1000;
  if (instanteArgentina(fecha, "23:59").getTime() < ahora || instanteArgentina(fecha, "00:00").getTime() > limite) {
    return { fecha, horarios: [] as string[], duracion: servicio.duracion };
  }

  const dia = diaDeLaSemana(fecha);
  const { franjas, tieneHorarios } = await buscarFranjasDelDia(idEmpleado, dia);
  const franjasDelDia = tieneHorarios ? franjas : dia === 0 ? [] : FRANJAS_POR_DEFECTO;

  const ocupados = (await buscarOcupadosDelEmpleado(idEmpleado, fecha)).map((t) => {
    const inicio = aMinutos(t.inicio);
    return { inicio, fin: inicio + t.duracion };
  });

  const horarios: string[] = [];
  for (const franja of franjasDelDia) {
    const finFranja = aMinutos(franja.hora_fin);
    for (let inicio = aMinutos(franja.hora_inicio); inicio + servicio.duracion <= finFranja; inicio += INTERVALO_MINUTOS) {
      const fin = inicio + servicio.duracion;
      const hora = aHora(inicio);
      const yaPaso = instanteArgentina(fecha, hora).getTime() <= ahora;
      const ocupado = ocupados.some((o) => seSuperponen(inicio, fin, o.inicio, o.fin));
      if (!yaPaso && !ocupado) horarios.push(hora);
    }
  }

  return { fecha, horarios, duracion: servicio.duracion };
};
