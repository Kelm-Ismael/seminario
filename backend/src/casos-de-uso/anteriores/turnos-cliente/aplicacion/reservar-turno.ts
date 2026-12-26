// Reserva de turno por el cliente logueado.
// El cliente sale del token de sesión (no del body), así nadie puede reservar a nombre de otro.
import { ErrorTurno } from "../dominio/error-turno.ts";
import {
  buscarOcupadosDelCliente,
  insertarTurno,
  obtenerDetalleParaNotificar,
  registrarEventoAuditoria
} from "../infraestructura/repositorios/turno-cliente.repositorio.ts";
import { aMinutos, esHoraValida, instanteArgentina } from "../infraestructura/validacion/turno.validaciones.ts";
import { consultarDisponibilidadCasoDeUso } from "./consultar-disponibilidad.ts";

// Estado con el que nace el turno reservado por el cliente
const ESTADO_INICIAL = "pendiente";

interface DatosReserva {
  empleado_id: unknown;
  servicio_id: unknown;
  fecha: unknown;   // "2026-12-17"
  hora: unknown;    // "16:00"
}

export const reservarTurnoCasoDeUso = async (id_cliente: number, datos: DatosReserva) => {
  if (!esHoraValida(datos.hora)) {
    throw new ErrorTurno("DATOS_INVALIDOS", 400, "Elegí un horario válido");
  }

  // Valida servicio, profesional y fecha, y calcula los horarios libres reales
  const { fecha, horarios, duracion } = await consultarDisponibilidadCasoDeUso(datos);
  const hora = datos.hora;
  const instante = instanteArgentina(fecha, hora);

  if (instante.getTime() <= Date.now()) {
    throw new ErrorTurno("FECHA_PASADA", 400, "Ese horario ya pasó. Elegí otro.");
  }
  if (!horarios.includes(hora)) {
    throw new ErrorTurno("HORARIO_NO_DISPONIBLE", 409, "Ese horario ya no está disponible. Elegí otro.");
  }

  // El cliente no puede tener dos turnos que se pisen
  const propios = await buscarOcupadosDelCliente(id_cliente, fecha);
  const inicio = aMinutos(hora);
  const choca = propios.some((p) => {
    const inicioPropio = aMinutos(p.inicio);
    return inicio < inicioPropio + p.duracion && inicioPropio < inicio + duracion;
  });
  if (choca) {
    throw new ErrorTurno("CLIENTE_OCUPADO", 409, "Ya tenés otro turno reservado en ese horario.");
  }

  let id_turno: number;
  try {
    id_turno = await insertarTurno(
      id_cliente,
      Number(datos.empleado_id),
      Number(datos.servicio_id),
      instante,
      ESTADO_INICIAL
    );
  } catch (error: any) {
    // Índice único uq_turnos_empleado_fecha: otro cliente lo reservó en el mismo instante
    if (error?.code === "23505") {
      throw new ErrorTurno("HORARIO_NO_DISPONIBLE", 409, "Ese horario ya no está disponible. Elegí otro.");
    }
    throw error;
  }

  await registrarEventoAuditoria(id_cliente, "reserva_turno");
  const detalle = await obtenerDetalleParaNotificar(id_turno);
  return detalle!;
};
