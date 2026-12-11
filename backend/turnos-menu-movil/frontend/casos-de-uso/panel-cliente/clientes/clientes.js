(async function () {
    const { obtenerSesion } = await import("../../../global/js/sesion.js");

    // CU-02: el cliente logueado (comun-del-panel.js ya redirige al login si no hay sesión)
    const sesion = obtenerSesion();
    if (!sesion) return;
    const ZONA = "America/Argentina/Buenos_Aires";

    const el = {
        saludoTitulo: document.getElementById("saludoTitulo"),
        proximoTurnoBox: document.getElementById("proximoTurnoBox"),
        historialTbody: document.getElementById("historialTbody"),
    };

    // Si esta página no está montada (por ej. otra sección la reemplazó
    // justo cuando este script llegó a ejecutarse), no seguimos.
    if (!el.saludoTitulo) return;

    // El nombre sale de la sesión: se muestra enseguida, aunque falle lo demás
    pintarSaludo(null);

    try {
        // Turnos del cliente logueado, con servicio y profesional ya incluidos
        const { API_MIS_TURNOS } = await import("../../../global/js/configuracion-api.js");
        const { cabeceraAutorizacion } = await import("../../../global/js/sesion.js");
        const respuesta = await fetch(API_MIS_TURNOS, { headers: { ...cabeceraAutorizacion() } });
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        const turnosCliente = await respuesta.json();

        pintarProximoTurno(turnosCliente);
        pintarHistorialReciente(turnosCliente);

    } catch (err) {
        console.error("Error cargando el inicio del cliente:", err);
        el.proximoTurnoBox.innerHTML = `<p class="mensaje">No se pudo cargar tu próximo turno.</p>`;
        el.historialTbody.innerHTML = `<tr><td colspan="5">No se pudo cargar el historial.</td></tr>`;
    }

    // El avatar y el nombre del topbar los maneja el menú de usuario (comun/menu-usuario.js)
    function pintarSaludo(cliente) {
        const nombre = sesion.cliente.nombre || (cliente ? cliente.nombre : "Cliente");
        el.saludoTitulo.textContent = `Hola, ${nombre} 👋`;
    }

    function pintarProximoTurno(turnosCliente) {
        const ahora = new Date();
        const proximo = turnosCliente
            .filter(t => new Date(t.fecha) >= ahora && t.estado !== "cancelado" && t.estado !== "finalizado")
            .sort((a, b) => new Date(a.fecha) - new Date(b.fecha))[0];

        if (!proximo) {
            el.proximoTurnoBox.innerHTML = `<p class="mensaje">No tenés turnos próximos.</p>`;
            return;
        }

        const fecha = new Date(proximo.fecha);

        el.proximoTurnoBox.innerHTML = `
            <div class="turno-fecha-box">
                <div class="hora">${formatoHora12(fecha)}</div>
            </div>
            <div class="turno-info">
                <h4>${formatoFechaLarga(fecha)}</h4>
                <p>${proximo.servicio_nombre}</p>
                <p>${proximo.empleado_nombre}</p>
            </div>
        `;
    }

    function pintarHistorialReciente(turnosCliente) {
        const recientes = [...turnosCliente]
            .filter(t => t.estado === "finalizado" || t.estado === "cancelado")
            .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
            .slice(0, 3);

        if (recientes.length === 0) {
            el.historialTbody.innerHTML = `<tr><td colspan="5">Todavía no tenés turnos en tu historial.</td></tr>`;
            return;
        }

        el.historialTbody.innerHTML = recientes.map(t => {
            const badge = badgeInfo(t.estado);
            const fecha = new Date(t.fecha).toLocaleDateString("es-AR", { timeZone: ZONA });

            return `
            <tr>
                <td class="persona">
                    <div class="avatar-initials avatar-xs">${iniciales(t.empleado_nombre)}</div>
                    ${t.servicio_nombre}
                </td>
                <td>${t.empleado_nombre}</td>
                <td>${fecha}</td>
                <td>${formatoMoneda(t.precio)}</td>
                <td><span class="badge ${badge.clase}">${badge.texto}</span></td>
            </tr>`;
        }).join("");
    }

    /* -------- helpers -------- */
    function iniciales(nombre) {
        if (!nombre) return "??";
        return nombre.trim().split(/\s+/).slice(0, 2).map(p => p[0].toUpperCase()).join("");
    }

    function formatoMoneda(valor) {
        return "$" + Math.round(valor || 0).toLocaleString("es-AR");
    }

    function formatoHora12(fecha) {
        return fecha.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: ZONA }) + " hs";
    }

    function formatoFechaLarga(fecha) {
        const texto = fecha.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: ZONA });
        return texto.charAt(0).toUpperCase() + texto.slice(1);
    }

    function badgeInfo(estado) {
        const mapa = {
            finalizado: { texto: "Completado", clase: "badge-completado" },
            cancelado: { texto: "Cancelado", clase: "badge-cancelado" },
            confirmado: { texto: "Confirmado", clase: "badge-confirmado" },
            pendiente: { texto: "Reservado", clase: "badge-pendiente" },
        };
        return mapa[estado] || { texto: estado, clase: "" };
    }
})();