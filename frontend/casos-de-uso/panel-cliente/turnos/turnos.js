// JS de turnos.html (panel cliente)
import { getDatos, postDatos } from "../../../global/js/peticiones-api.js";
import { API_CLIENTES, API_EMPLEADOS, API_SERVICIOS, API_TURNOS } from "../../../global/js/configuracion-api.js";

// ----- (antes en selects.js) -----
const selectCliente = document.getElementById("cliente");
const selectEmpleado = document.getElementById("empleado");
const selectServicio = document.getElementById("servicio");

async function cargarClientes() {

    try {

        const clientes = await getDatos(API_CLIENTES);

        llenarSelect(
            selectCliente,
            clientes,
            "id_clientes",
            "nombre",
            "Seleccioná un cliente"
        );

    } catch (error) {

        console.error(error);

        selectCliente.innerHTML =
            `<option value="">Error al cargar clientes</option>`;

    }

}

async function cargarEmpleados() {

    try {

        const empleados = await getDatos(API_EMPLEADOS);

        llenarSelect(
            selectEmpleado,
            empleados,
            "id_empleados",
            "nombre",
            "Seleccioná un empleado"
        );

    } catch (error) {

        console.error(error);

        selectEmpleado.innerHTML =
            `<option value="">Error al cargar empleados</option>`;

    }

}

async function cargarServicios() {

    try {

        const servicios = await getDatos(API_SERVICIOS);

        llenarSelectServicios(servicios);

    } catch (error) {

        console.error(error);

        selectServicio.innerHTML =
            `<option value="">Error al cargar servicios</option>`;

    }

}

function llenarSelect(select, items, valueKey, labelKey, placeholder) {

    select.innerHTML = `<option value="">${placeholder}</option>`;

    items.forEach(item => {

        const option = document.createElement("option");

        option.value = item[valueKey];

        option.textContent = item[labelKey];

        select.appendChild(option);

    });

}

function llenarSelectServicios(servicios) {

    selectServicio.innerHTML =
        `<option value="">Seleccioná un servicio</option>`;

    servicios.forEach(servicio => {

        const option = document.createElement("option");

        option.value = servicio.id_servicios;

        option.textContent =
            `${servicio.nombre} - $${servicio.precio}`;

        selectServicio.appendChild(option);

    });

}
// ----- (antes en listado.js) -----
const mensaje = document.getElementById("mensaje");

async function obtenerTurnos() {

    try {

        const turnos = await getDatos(API_TURNOS);

        return turnos;

    } catch (error) {

        console.error(error);

        if (mensaje) {
            mensaje.textContent =
                "Error al cargar los turnos.";
        }

        return [];

    }

}
// ----- (antes en formulario.js) -----
const formulario = document.getElementById("formTurno");

async function crearTurno(e) {

    e.preventDefault();

    const cliente_id = selectCliente.value;
    const empleado_id = selectEmpleado.value;
    const servicio_id = selectServicio.value;

    // #fecha es datetime-local: ya trae fecha + hora juntas ("2026-07-25T14:30")
    const fecha = document.getElementById("fecha").value;

    if (!cliente_id || !empleado_id || !servicio_id || !fecha) {

        alert("Completá todos los campos");

        return;

    }

    const turno = {
        cliente_id: Number(cliente_id),
        empleado_id: Number(empleado_id),
        servicio_id: Number(servicio_id),
        fecha: fecha.replace("T", " ") // Postgres prefiere "YYYY-MM-DD HH:MM"
    };

    try {

        const response = await postDatos(API_TURNOS, turno);

        if (response.status === 409) {
            const data = await response.json();
            alert(data.message);
            return;
        }

        if (!response.ok) {
            throw new Error("Error al crear turno");
        }

        await response.json();

        alert("Turno creado correctamente");

        formulario.reset();

        // turnos.js ya llama a cargarTurnos() después de este await,
        // no hace falta refrescar acá adentro.

    } catch (error) {

        console.error(error);

        alert("No se pudo crear el turno");

    }

}
// ----- (antes en cancelar.js) -----
async function cancelarTurno(id) {

    const respuesta = await fetch(`${API_TURNOS}/${id}`, {
        method: "DELETE"
    });

    if (!respuesta.ok) {
        throw new Error("Error al cancelar turno");
    }

    return await respuesta.json();
}
// ----- (antes en estado.js) -----
async function cambiarEstadoTurno(id, estado) {

    const respuesta = await fetch(`${API_TURNOS}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado })
    });

    if (!respuesta.ok) {
        throw new Error("Error al cambiar estado");
    }

    return await respuesta.json();
}
// ----- (antes en editar.js) -----
async function editarTurno(id, datos) {

    const respuesta = await fetch(`${API_TURNOS}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos)
    });

    if (!respuesta.ok) {
        throw new Error("Error al editar turno");
    }

    return await respuesta.json();
}
// ----- (antes en filtros.js) -----
function filtrarTurnos(turnos, filtro) {

    return turnos.filter(turno => {

        const texto =
            `${turno.cliente_nombre}
             ${turno.empleado_nombre}
             ${turno.servicio_nombre}`
            .toLowerCase();

        return texto.includes(
            filtro.toLowerCase()
        );

    });
}
// ----- (antes en turnos.js) -----
const btnVolver = document.getElementById("btnVolver");

const busqueda = document.getElementById("busqueda");
const filtroEstado = document.getElementById("filtroEstado");

// Modal de edición
const modalEditar = document.getElementById("modalEditar");
const editarId = document.getElementById("editarId");
const editarEmpleado = document.getElementById("editarEmpleado");
const editarFecha = document.getElementById("editarFecha");
const editarEstado = document.getElementById("editarEstado");
const guardarEdicion = document.getElementById("guardarEdicion");
const cerrarModal = document.getElementById("cerrarModal");

let turnosActuales = [];

// Volver
if (btnVolver) {

    btnVolver.addEventListener("click", () => {
        window.location.href = "../index.html";
    });

}

// Crear turno
if (formulario) {

    formulario.addEventListener(
        "submit",
        async (e) => {

            await crearTurno(e);

            cargarTurnos();

        }
    );

}

// Cargar turnos
async function cargarTurnos() {

    turnosActuales = await obtenerTurnos();

    mostrarTurnos(turnosActuales);

}

// Pintar tabla
function mostrarTurnos(turnos) {

    const tabla = document.getElementById("tablaTurnos");

    if (!tabla) return;

    tabla.innerHTML = "";

    turnos.forEach(turno => {

        const fila = document.createElement("tr");

        fila.innerHTML = `

            <td>${turno.id_turnos}</td>

            <td>${turno.cliente_nombre}</td>

            <td>${turno.empleado_nombre}</td>

            <td>${turno.servicio_nombre}</td>

            <td>${turno.fecha}</td>

            <td>

                <select 
                class="estado"
                data-id="${turno.id_turnos}">

                    <option value="pendiente"
                    ${turno.estado === "pendiente" ? "selected" : ""}>
                    pendiente
                    </option>

                    <option value="confirmado"
                    ${turno.estado === "confirmado" ? "selected" : ""}>
                    confirmado
                    </option>

                    <option value="finalizado"
                    ${turno.estado === "finalizado" ? "selected" : ""}>
                    finalizado
                    </option>

                    <option value="cancelado"
                    ${turno.estado === "cancelado" ? "selected" : ""}>
                    cancelado
                    </option>

                </select>

            </td>

            <td>

                <button 
                class="editar"
                data-id="${turno.id_turnos}">
                ✏️
                </button>

                <button 
                class="cancelar"
                data-id="${turno.id_turnos}">
                ❌
                </button>

            </td>

        `;

        tabla.appendChild(fila);

    });

}

// Búsqueda
if (busqueda) {

    busqueda.addEventListener(
        "input",
        () => {

            const resultado = filtrarTurnos(
                turnosActuales,
                busqueda.value
            );

            mostrarTurnos(resultado);

        }
    );

}

// Filtro estado
if (filtroEstado) {

    filtroEstado.addEventListener(
        "change",
        () => {

            let resultado = turnosActuales;

            if (filtroEstado.value) {

                resultado =
                    turnosActuales.filter(
                        t => t.estado === filtroEstado.value
                    );

            }

            mostrarTurnos(resultado);

        }
    );

}

// Carga los empleados dentro del <select> del modal de edición
// y deja preseleccionado el empleado actual del turno.
async function cargarEmpleadosModal(nombreEmpleadoActual) {

    try {

        const empleados = await getDatos(API_EMPLEADOS);

        editarEmpleado.innerHTML = "";

        empleados.forEach(emp => {

            const option = document.createElement("option");

            option.value = emp.id_empleados;
            option.textContent = emp.nombre;

            if (emp.nombre === nombreEmpleadoActual) {
                option.selected = true;
            }

            editarEmpleado.appendChild(option);

        });

    } catch (error) {

        console.error(error);

        editarEmpleado.innerHTML =
            `<option value="">Error al cargar empleados</option>`;

    }

}

// Abre el modal y lo llena con los datos del turno elegido
function abrirModalEditar(turno) {

    editarId.value = turno.id_turnos;
    editarEstado.value = turno.estado;

    // datetime-local necesita formato "YYYY-MM-DDTHH:mm"
    const fecha = new Date(turno.fecha);
    const fechaLocal = new Date(
        fecha.getTime() - fecha.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 16);

    editarFecha.value = fechaLocal;

    cargarEmpleadosModal(turno.empleado_nombre);

    modalEditar.style.display = "flex";

}

function cerrarModalEditar() {
    modalEditar.style.display = "none";
}

if (cerrarModal) {
    cerrarModal.addEventListener("click", cerrarModalEditar);
}

if (guardarEdicion) {

    guardarEdicion.addEventListener("click", async () => {

        const id = editarId.value;

        const datos = {
            empleado_id: Number(editarEmpleado.value),
            fecha: editarFecha.value,
            estado: editarEstado.value
        };

        try {

            await editarTurno(id, datos);

            cerrarModalEditar();

            cargarTurnos();

        } catch (error) {

            console.error(error);

            alert("No se pudo actualizar el turno");

        }

    });

}

// Acciones: cancelar y editar (delegación de eventos sobre la tabla)
document.addEventListener(
    "click",
    async (e) => {

        if (e.target.classList.contains("cancelar")) {

            const id = e.target.dataset.id;

            await cancelarTurno(id);

            cargarTurnos();

        }

        if (e.target.classList.contains("editar")) {

            const id = e.target.dataset.id;

            const turno = turnosActuales.find(
                t => String(t.id_turnos) === String(id)
            );

            if (turno) abrirModalEditar(turno);

        }

    }
);

// Cambio de estado (select inline en la tabla)
document.addEventListener(
    "change",
    async (e) => {

        if (
            e.target.classList.contains("estado")
        ) {

            const id =
                e.target.dataset.id;

            const estado =
                e.target.value;

            await cambiarEstadoTurno(
                id,
                estado
            );

            cargarTurnos();

        }

    }
);

// Inicio
document.addEventListener(
    "DOMContentLoaded",
    () => {

        modalEditar.style.display = "none";

        cargarClientes();

        cargarEmpleados();

        cargarServicios();

        cargarTurnos();

    }
);