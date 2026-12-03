import { crearTurno } from "../../../compartido/turnos/infraestructura/repositorios/turno.repositorio";
import { existeTurnoEnHorario } from "../../../compartido/turnos/infraestructura/repositorios/turno.repositorio";

//cliente con el mismo id y fecha/hora no puede reservar otro turno
export const CrearTurnoCasoDeUso = async (datos: any) => {

    const { empleado_id, fecha } = datos;

    const choque = await existeTurnoEnHorario(empleado_id, fecha);

    if (choque) {
        throw new Error("El empleado ya tiene un turno en ese horario");
    }

    return await crearTurno(datos);
};