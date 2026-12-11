// Mis turnos (panel cliente): turnos del cliente logueado (GET /mis-turnos).
// Si se llega desde "Reservar turno", muestra un aviso y resalta el turno nuevo.
(async function () {
    const el = {
        tabs: document.getElementById("turnosTabs"),
        lista: document.getElementById("turnosLista"),
    };
    if (!el.tabs) return;

    const { API_MIS_TURNOS } = await import("../../../global/js/configuracion-api.js");
    const { obtenerSesion, cabeceraAutorizacion } = await import("../../../global/js/sesion.js");
    if (!obtenerSesion()) return;   // comun-del-panel.js ya redirige al login

    const ZONA = "America/Argentina/Buenos_Aires";
    const AVISO_MIS_TURNOS = "avisoTurnoReservado";

    let turnos = [];
    const aviso = leerAviso();
    if (aviso) mostrarAviso(aviso.mensaje);

    try {
        const respuesta = await fetch(API_MIS_TURNOS, { headers: { ...cabeceraAutorizacion() } });
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        turnos = await respuesta.json();

        // Siempre se abre en "Próximos" (ahí aparece el turno recién reservado)
        pintarTab("proximos");
        activarTabs();
    } catch (err) {
        console.error("Error cargando mis turnos:", err);
        el.lista.innerHTML = `<p class="mensaje">No se pudieron cargar tus turnos.</p>`;
    }

    function leerAviso() {
        try {
            const dato = JSON.parse(sessionStorage.getItem(AVISO_MIS_TURNOS));
            sessionStorage.removeItem(AVISO_MIS_TURNOS);
            return dato;
        } catch {
            return null;
        }
    }

    function mostrarAviso(texto) {
        const caja = document.createElement("div");
        caja.className = "aviso-turno";
        caja.setAttribute("role", "status");
        caja.innerHTML = `
            <span class="aviso-turno-icono">✓</span>
            <div>
                <strong>¡Turno reservado!</strong>
                <p></p>
            </div>
            <button type="button" class="aviso-turno-cerrar" aria-label="Cerrar aviso">×</button>
        `;
        caja.querySelector("p").textContent = texto || "Te enviamos la confirmación por email y WhatsApp.";
        caja.querySelector(".aviso-turno-cerrar").addEventListener("click", () => caja.remove());
        el.tabs.parentElement.prepend(caja);
    }

    function activarTabs() {
        el.tabs.addEventListener("click", (ev) => {
            const boton = ev.target.closest(".tab");
            if (!boton) return;
            el.tabs.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
            boton.classList.add("active");
            pintarTab(boton.dataset.tab);
        });
    }

    function pintarTab(tab) {
        el.tabs.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === tab));
        const ahora = new Date();
        const esProximo = (t) => new Date(t.fecha) >= ahora && t.estado !== "cancelado" && t.estado !== "finalizado";

        const filtrados = tab === "proximos"
            ? turnos.filter(esProximo).sort((a, b) => new Date(a.fecha) - new Date(b.fecha))
            : turnos.filter(t => !esProximo(t)).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

        if (filtrados.length === 0) {
            el.lista.innerHTML = tab === "proximos"
                ? `<p class="mensaje">No tenés turnos próximos. <a href="../reservar-turno/reservar-turno.html" class="link-reservar">Reservá uno</a></p>`
                : `<p class="mensaje">No tenés turnos pasados.</p>`;
            activarLinkReservar();
            return;
        }

        el.lista.innerHTML = filtrados.map(t => {
            const badge = badgeInfo(t.estado);
            const fecha = new Date(t.fecha);
            const nuevo = aviso && aviso.id_turnos === t.id_turnos;

            return `
            <div class="turno-item${nuevo ? " turno-nuevo" : ""}">
                <div class="fecha-box">
                    <div class="dia-semana">${fecha.toLocaleDateString("es-AR", { weekday: "short", timeZone: ZONA })}</div>
                    <div class="dia-num">${fecha.toLocaleDateString("es-AR", { day: "2-digit", timeZone: ZONA })}</div>
                    <div class="mes">${fecha.toLocaleDateString("es-AR", { month: "short", timeZone: ZONA })}</div>
                </div>
                <div class="info">
                    <h4>${formatoHora(fecha)} · ${escapar(t.servicio_nombre)}</h4>
                    <p>${escapar(t.empleado_nombre)} · ${t.duracion} min · ${formatoMoneda(t.precio)}</p>
                </div>
                <span class="badge ${badge.clase}">${badge.texto}</span>
            </div>`;
        }).join("");

        el.lista.querySelector(".turno-nuevo")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    // El link "Reservá uno" usa la navegación sin recarga del menú lateral
    function activarLinkReservar() {
        el.lista.querySelector(".link-reservar")?.addEventListener("click", (e) => {
            const link = [...document.querySelectorAll(".sidebar-menu a")]
                .find(a => new URL(a.href).pathname.endsWith("/reservar-turno/reservar-turno.html"));
            if (link) {
                e.preventDefault();
                link.click();
            }
        });
    }

    function formatoHora(fecha) {
        return fecha.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: ZONA }) + " hs";
    }

    function formatoMoneda(valor) {
        return "$" + Math.round(Number(valor) || 0).toLocaleString("es-AR");
    }

    function escapar(texto) {
        return String(texto ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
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
