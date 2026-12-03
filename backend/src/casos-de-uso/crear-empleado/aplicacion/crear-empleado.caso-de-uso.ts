import { crearEmpleado as crearEmpleadoRepository } from "../../../compartido/empleados/infraestructura/repositorios/empleado.repositorio";

export const crearEmpleadoCasoDeUso = async (
    nombre: string,
    telefono: string,
    email: string
) => {

    if (!nombre.trim()) {
        throw new Error("El nombre es obligatorio");
    }

    const empleadoCreado = await crearEmpleadoRepository(
        nombre, telefono, email
    );

    return empleadoCreado;
};