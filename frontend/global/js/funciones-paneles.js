// Funciones comunes a TODOS los paneles (admin, secretaria, barbero, colorista, peluquero).
// Lo que cambia según el panel está en casos-de-uso/panel-*/comun-del-panel.js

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

export function formatoHora(fechaStr) {
    return new Date(fechaStr).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
}

export function formatoFechaLarga(fecha) {
    const texto = fecha.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function formatoMoneda(valor) {
    return "$" + Math.round(valor || 0).toLocaleString("es-AR");
}

export function iniciales(nombre) {
    if (!nombre) return "??";
    return nombre.trim().split(/\s+/).slice(0, 2).map(p => p[0].toUpperCase()).join("");
}

export function capitalizar(str) {
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1);
}

export function leerArchivoComoDataUrl(archivo) {
    return new Promise((resolve, reject) => {
        const lector = new FileReader();
        lector.onload = () => resolve(lector.result);
        lector.onerror = reject;
        lector.readAsDataURL(archivo);
    });
}

export function mostrarImagen(imgEl, fallbackEl, dataUrl) {
    imgEl.src = dataUrl;
    imgEl.style.display = "";
    fallbackEl.style.display = "none";
}

export function inicializarDropdownUsuario() {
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
            // CU-06: se borra la sesión del navegador y se sale con replace (el panel no queda
            // en el historial). Cuando exista el login de empleados (CU-07) se avisará al servidor.
            localStorage.removeItem("sesionCliente");
            sessionStorage.clear();
            window.location.replace(new URL("../../index.html", import.meta.url).href); // index.html de la raíz del front
        });
    }
}
