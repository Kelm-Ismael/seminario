import { putDatos, deleteDatos } from "../../../compartido/js/core/api.js";
import { API_TURNOS } from "../../../compartido/js/core/config.js";

// Panel de Recepcionista: ve todo el negocio operativamente (agenda, turnos,
// clientes), pero NO gestiona servicios/empleados/promociones ni ve las
// finanzas completas del negocio — eso es exclusivo de Administrador.
// TODO reemplazar por el nombre real del usuario logueado cuando haya login.
export const USUARIO_NOMBRE = "Recepción";

// NOTA: el backend confirmó que existe PUT/DELETE para turnos, pero no
// tengo a la vista el controller real, así que no sé con certeza si el
// PUT espera el objeto completo (cliente_id, empleado_id, servicio_id,
// fecha, estado) o admite un update parcial. Mandamos solo lo que cambió;
// si el backend responde error, probablemente haya que mandar el turno
// completo — avisar para ajustar esta función.
export async function cambiarEstadoTurno(idTurno, estado) {
    const response = await putDatos(`${API_TURNOS}/${idTurno}`, { estado });
    if (!response.ok) {
        throw new Error("No se pudo actualizar el estado del turno");
    }
    return response;
}

// Recepcionista NO puede borrar turnos físicamente — según el backlog, la
// acción de "eliminar" un turno solo cambia su estado a "cancelado" (baja
// lógica). Esta función queda solo para uso interno de Administrador si
// alguna vez se necesita un borrado físico real; el flujo de Recepcionista
// usa cambiarEstadoTurno(id, "cancelado") en su lugar (ver turnos   " y
// agenda   ").
export async function eliminarTurno(idTurno) {
    const response = await deleteDatos(`${API_TURNOS}/${idTurno}`);
    if (!response.ok) {
        throw new Error("No se pudo eliminar el turno");
    }
    return response;
}

export function indexarPorId(lista, campoId) {
    const mapa = {};
    for (const item of lista) mapa[item[campoId]] = item;
    return mapa;
}

export function esMismoDia(fechaStr, fechaRef) {
    const fecha = new Date(fechaStr);
    return fecha.getFullYear() === fechaRef.getFullYear()
        && fecha.getMonth() === fechaRef.getMonth()
        && fecha.getDate() === fechaRef.getDate();
}

export function esHoy(fechaStr) {
    return esMismoDia(fechaStr, new Date());
}

// Lunes 00:00 de la semana de "fecha" (semana arranca en lunes).
export function inicioDeSemana(fecha) {
    const d = new Date(fecha);
    const dia = d.getDay(); // 0=domingo ... 6=sábado
    const diff = dia === 0 ? -6 : 1 - dia;
    d.setDate(d.getDate() + diff);
    d.setHours(0, 0, 0, 0);
    return d;
}

export function esEstaSemana(fechaStr) {
    const fecha = new Date(fechaStr);
    const inicio = inicioDeSemana(new Date());
    const fin = new Date(inicio);
    fin.setDate(inicio.getDate() + 7);
    return fecha >= inicio && fecha < fin;
}

export function formatoHora(fechaStr) {
    return new Date(fechaStr).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
}

export function formatoFechaLarga(fecha) {
    const texto = fecha.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function formatoFechaCorta(fechaStr) {
    const texto = new Date(fechaStr).toLocaleDateString("es-AR", { day: "2-digit", month: "short" });
    return texto;
}

export function formatoMoneda(valor) {
    return "$" + Math.round(valor || 0).toLocaleString("es-AR");
}

export function iniciales(nombre) {
    if (!nombre) return "??";
    return nombre.trim().split(/\s+/).slice(0, 2).map(p => p[0].toUpperCase()).join("");
}

// table.css define badge-pendiente / badge-confirmado / badge-cancelado /
// badge-completado. Nuestro estado real es "finalizado", no "completado",
// así que acá se traduce.
export function claseBadgeEstado(estado) {
    if (estado === "finalizado") return "badge-completado";
    return `badge-${estado}`;
}

export function capitalizar(str) {
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// Pinta el saludo del topbar y los datos del usuario logueado.
// Todas las páginas comparten los ids de "user-nombre"/"user-avatar"/"brand-avatar",
// pero "saludo-nombre" y "saludo-fecha" SOLO existen en el Resumen (título dinámico
// "Hola, {nombre}"). El resto de las páginas tiene un <h1> estático ("Turnos",
// "Agenda", etc.), así que estos dos se escriben solo si existen en el DOM —
// si no, con document.getElementById(...).textContent = ... a secas explota
// con "Cannot set properties of null" y corta el resto de init().
export function pintarTopbar({ tituloFecha } = {}) {
    const saludoNombre = document.getElementById("saludo-nombre");
    const saludoFecha = document.getElementById("saludo-fecha");
    if (saludoNombre) saludoNombre.textContent = USUARIO_NOMBRE;
    if (saludoFecha) saludoFecha.textContent = tituloFecha || formatoFechaLarga(new Date());

    document.getElementById("user-nombre").textContent = USUARIO_NOMBRE;
    document.getElementById("user-avatar").textContent = iniciales(USUARIO_NOMBRE);
    document.getElementById("brand-avatar").textContent = "DM";
}

/* ----------------------------------------------------------
   LOGO DEL NEGOCIO / FOTO DE PERFIL / MENÚ DE USUARIO
   Mismo patrón que en peluquero/common   ": se guarda en
   localStorage porque no hay endpoint de upload en el backend.
   Claves propias para no pisar las del panel peluquero.
---------------------------------------------------------- */
const CLAVE_LOGO = "secretaria_logo_negocio";
const CLAVE_FOTO_PERFIL = "secretaria_foto_perfil";

export function obtenerLogoGuardado() {
    return localStorage.getItem(CLAVE_LOGO);
}

export function obtenerFotoPerfilGuardada() {
    return localStorage.getItem(CLAVE_FOTO_PERFIL);
}

// Llamar una vez por página, después de pintarTopbar().
export function inicializarShell() {
    inicializarLogoUpload();
    inicializarFotoPerfilUpload();
    inicializarDropdownUsuario();
}

function leerArchivoComoDataUrl(archivo) {
    return new Promise((resolve, reject) => {
        const lector = new FileReader();
        lector.onload = () => resolve(lector.result);
        lector.onerror = reject;
        lector.readAsDataURL(archivo);
    });
}

function inicializarLogoUpload() {
    const trigger = document.getElementById("logo-upload");
    const input = document.getElementById("brand-logo-input");
    const img = document.getElementById("brand-logo-img");
    const inicialesDiv = document.getElementById("brand-avatar");
    if (!trigger || !input || !img || !inicialesDiv) return;

    const guardado = obtenerLogoGuardado();
    if (guardado) mostrarImagen(img, inicialesDiv, guardado);

    trigger.addEventListener("click", () => input.click());

    input.addEventListener("change", async () => {
        const archivo = input.files[0];
        if (!archivo) return;
        try {
            const dataUrl = await leerArchivoComoDataUrl(archivo);
            localStorage.setItem(CLAVE_LOGO, dataUrl);
            mostrarImagen(img, inicialesDiv, dataUrl);
        } catch (err) {
            console.error("No se pudo leer la imagen del logo:", err);
        }
    });
}

function inicializarFotoPerfilUpload() {
    const input = document.getElementById("user-avatar-input");
    const img = document.getElementById("user-avatar-img");
    const inicialesDiv = document.getElementById("user-avatar");
    const botonCambiar = document.getElementById("btn-cambiar-foto");
    if (!input || !img || !inicialesDiv) return;

    const guardada = obtenerFotoPerfilGuardada();
    if (guardada) mostrarImagen(img, inicialesDiv, guardada);

    if (botonCambiar) {
        botonCambiar.addEventListener("click", (ev) => {
            ev.stopPropagation();
            input.click();
        });
    }

    input.addEventListener("change", async () => {
        const archivo = input.files[0];
        if (!archivo) return;
        try {
            const dataUrl = await leerArchivoComoDataUrl(archivo);
            localStorage.setItem(CLAVE_FOTO_PERFIL, dataUrl);
            mostrarImagen(img, inicialesDiv, dataUrl);
        } catch (err) {
            console.error("No se pudo leer la foto de perfil:", err);
        }
    });
}

function mostrarImagen(imgEl, fallbackEl, dataUrl) {
    imgEl.src = dataUrl;
    imgEl.style.display = "";
    fallbackEl.style.display = "none";
}

function inicializarDropdownUsuario() {
    const toggle = document.getElementById("panel-user");
    const dropdown = document.getElementById("user-dropdown");
    const btnCerrarSesion = document.getElementById("btn-cerrar-sesion");
    if (!toggle || !dropdown) return;

    toggle.addEventListener("click", () => dropdown.classList.toggle("open"));
    dropdown.addEventListener("click", (ev) => ev.stopPropagation());

    document.addEventListener("click", (ev) => {
        if (!toggle.contains(ev.target)) dropdown.classList.remove("open");
    });

    if (btnCerrarSesion) {
        btnCerrarSesion.addEventListener("click", () => {
            // TODO: cuando haya sesión real, limpiar el token/estado de auth acá.
            window.location.href = "../../index.html";
        });
    }
}