// Reservar turno (panel cliente).
// 1) Servicio  2) Profesional  3) Fecha y hora  4) Confirmación
// Los horarios salen del backend (GET /mis-turnos/disponibilidad): solo se
// muestran los libres de ese profesional para ese día y ese servicio.
// Al confirmar (POST /mis-turnos) se va a "Mis turnos", y el backend manda
// la confirmación por email y WhatsApp.
(async function () {
    const { getDatos } = await import("../../../global/js/peticiones-api.js");
    const { API_SERVICIOS, API_EMPLEADOS, API_MIS_TURNOS, API_DISPONIBILIDAD } =
        await import("../../../global/js/configuracion-api.js");
    const { obtenerSesion, cabeceraAutorizacion } = await import("../../../global/js/sesion.js");

    const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    const DIAS_SEMANA = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
    const DIAS_MAXIMOS = 60;   // igual que el backend
    const AVISO_MIS_TURNOS = "avisoTurnoReservado";

    const el = {
        servicios: document.getElementById("serviciosContainer"),
        profesionales: document.getElementById("profesionalesContainer"),
        calendarioTitulo: document.getElementById("calendarioMesAno"),
        calendarioGrid: document.getElementById("calendarioGrid"),
        timeSlots: document.getElementById("timeSlotsContainer"),
        resumenServicio: document.getElementById("resumenServicio"),
        resumenProfesional: document.getElementById("resumenProfesional"),
        resumenFecha: document.getElementById("resumenFecha"),
        resumenHora: document.getElementById("resumenHora"),
        resumenPrecio: document.getElementById("resumenPrecio"),
        btnContinuar: document.getElementById("btnContinuar"),
        mensaje: document.getElementById("mensajeReserva"),
        stepperSteps: document.querySelectorAll(".stepper-full .step"),
    };

    // Si esta página no está montada en el DOM ahora mismo, no seguimos
    // (pasa si comun-del-panel.js ya navegó a otra sección).
    if (!el.servicios) return;
    if (!obtenerSesion()) return;   // comun-del-panel.js ya redirige al login

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const ultimoDia = new Date(hoy);
    ultimoDia.setDate(ultimoDia.getDate() + DIAS_MAXIMOS);

    const estado = {
        servicios: [],
        empleados: [],
        servicioSeleccionado: null,
        empleadoSeleccionado: null,
        fechaMostrada: new Date(hoy.getFullYear(), hoy.getMonth(), 1),
        diaSeleccionado: null,       // "2026-12-17"
        horaSeleccionada: null,      // "16:00"
        consultaHorarios: 0,         // para descartar respuestas viejas
        enviando: false,
    };

    el.btnContinuar.textContent = "Confirmar turno";
    activarCalendarioNav();
    el.btnContinuar.addEventListener("click", confirmarReserva);
    el.timeSlots.addEventListener("click", onSeleccionarHorario);
    pintarCalendario();
    pintarHorarios();
    actualizarResumen();

    try {
        const [servicios, empleados] = await Promise.all([
            getDatos(API_SERVICIOS),
            getDatos(API_EMPLEADOS),
        ]);
        estado.servicios = servicios.filter(s => s.activo !== false);
        estado.empleados = empleados.filter(e => e.activo !== false);
        pintarServicios();
        pintarProfesionales();
    } catch (err) {
        console.error("Error cargando servicios/profesionales:", err);
        el.servicios.innerHTML = `<p class="mensaje">No se pudieron cargar los servicios.</p>`;
        el.profesionales.innerHTML = `<p class="mensaje">No se pudieron cargar los profesionales.</p>`;
    }

    /* ================= SERVICIOS ================= */
    function pintarServicios() {
        if (estado.servicios.length === 0) {
            el.servicios.innerHTML = `<p class="mensaje">Todavía no hay servicios cargados.</p>`;
            return;
        }
        el.servicios.innerHTML = estado.servicios.map(s => `
            <div class="service-card" data-id="${s.id_servicios}" role="button" tabindex="0">
                <div class="icon">✂️</div>
                <h4>${escapar(s.nombre)}</h4>
                <p>${s.duracion} min · ${formatoMoneda(s.precio)}</p>
            </div>
        `).join("");
        el.servicios.addEventListener("click", onSeleccionarServicio);
        el.servicios.addEventListener("keydown", (e) => { if (e.key === "Enter") onSeleccionarServicio(e); });
    }

    function onSeleccionarServicio(ev) {
        const card = ev.target.closest(".service-card");
        if (!card) return;
        el.servicios.querySelectorAll(".service-card").forEach(c => c.classList.remove("selected"));
        card.classList.add("selected");
        const id = Number(card.dataset.id);
        estado.servicioSeleccionado = estado.servicios.find(s => s.id_servicios === id) || null;
        actualizarResumen();
        cargarHorarios();
    }

    /* ================= PROFESIONALES ================= */
    function pintarProfesionales() {
        if (estado.empleados.length === 0) {
            el.profesionales.innerHTML = `<p class="mensaje">Todavía no hay profesionales cargados.</p>`;
            return;
        }
        el.profesionales.innerHTML = estado.empleados.map(e => `
            <div class="professional-card" data-id="${e.id_empleados}" role="button" tabindex="0">
                <div class="avatar-initials avatar-sm">${iniciales(e.nombre)}</div>
                <h4>${escapar(e.nombre)}</h4>
                <p>Estilista</p>
            </div>
        `).join("");
        el.profesionales.addEventListener("click", onSeleccionarProfesional);
        el.profesionales.addEventListener("keydown", (e) => { if (e.key === "Enter") onSeleccionarProfesional(e); });
    }

    function onSeleccionarProfesional(ev) {
        const card = ev.target.closest(".professional-card");
        if (!card) return;
        el.profesionales.querySelectorAll(".professional-card").forEach(c => c.classList.remove("selected"));
        card.classList.add("selected");
        const id = Number(card.dataset.id);
        estado.empleadoSeleccionado = estado.empleados.find(e => e.id_empleados === id) || null;
        actualizarResumen();
        cargarHorarios();
    }

    /* ================= CALENDARIO ================= */
    function activarCalendarioNav() {
        const botones = document.querySelectorAll(".calendar-header button");
        if (botones[0]) botones[0].addEventListener("click", () => cambiarMes(-1));
        if (botones[1]) botones[1].addEventListener("click", () => cambiarMes(1));
    }

    function cambiarMes(delta) {
        const nueva = new Date(estado.fechaMostrada.getFullYear(), estado.fechaMostrada.getMonth() + delta, 1);
        const primerMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        const ultimoMes = new Date(ultimoDia.getFullYear(), ultimoDia.getMonth(), 1);
        if (nueva < primerMes || nueva > ultimoMes) return;
        estado.fechaMostrada = nueva;
        pintarCalendario();
    }

    function pintarCalendario() {
        const anio = estado.fechaMostrada.getFullYear();
        const mes = estado.fechaMostrada.getMonth();
        el.calendarioTitulo.textContent = `${MESES[mes]} ${anio}`;

        const primerDiaMes = new Date(anio, mes, 1);
        const offsetLunes = (primerDiaMes.getDay() + 6) % 7;
        const diasEnMes = new Date(anio, mes + 1, 0).getDate();
        const diasMesAnterior = new Date(anio, mes, 0).getDate();

        let celdas = DIAS_SEMANA.slice(1).concat(DIAS_SEMANA[0]).map(d => `<div class="weekday">${d}</div>`).join("");

        for (let i = offsetLunes; i > 0; i--) {
            celdas += `<div class="day muted">${diasMesAnterior - i + 1}</div>`;
        }

        for (let dia = 1; dia <= diasEnMes; dia++) {
            const fecha = new Date(anio, mes, dia);
            const clave = claveFecha(fecha);
            const fueraDeRango = fecha < hoy || fecha > ultimoDia;
            const clases = ["day"];
            if (fueraDeRango) clases.push("muted");
            if (clave === estado.diaSeleccionado) clases.push("selected");
            celdas += `<div class="${clases.join(" ")}" ${fueraDeRango ? "" : `data-fecha="${clave}"`}>${dia}</div>`;
        }

        const sobrantes = (7 - ((offsetLunes + diasEnMes) % 7)) % 7;
        for (let i = 1; i <= sobrantes; i++) {
            celdas += `<div class="day muted">${i}</div>`;
        }

        el.calendarioGrid.innerHTML = celdas;
        el.calendarioGrid.querySelectorAll(".day[data-fecha]").forEach(dia => {
            dia.addEventListener("click", onSeleccionarDia);
        });
    }

    function onSeleccionarDia(ev) {
        const celda = ev.currentTarget;
        estado.diaSeleccionado = celda.dataset.fecha;
        el.calendarioGrid.querySelectorAll(".day").forEach(d => d.classList.remove("selected"));
        celda.classList.add("selected");
        actualizarResumen();
        cargarHorarios();
    }

    /* ================= HORARIOS (desde el backend) ================= */
    async function cargarHorarios() {
        const { servicioSeleccionado: s, empleadoSeleccionado: e, diaSeleccionado: fecha } = estado;
        if (!s || !e || !fecha) {
            pintarHorarios();
            return;
        }

        const consulta = ++estado.consultaHorarios;
        el.timeSlots.innerHTML = `<p class="mensaje">Buscando horarios libres…</p>`;

        try {
            const url = `${API_DISPONIBILIDAD}?empleado_id=${e.id_empleados}&servicio_id=${s.id_servicios}&fecha=${fecha}`;
            const respuesta = await fetch(url, { headers: { ...cabeceraAutorizacion() } });
            const cuerpo = await respuesta.json().catch(() => ({}));
            if (consulta !== estado.consultaHorarios) return;   // llegó una respuesta más nueva

            if (!respuesta.ok) throw new Error(cuerpo.message || "No se pudieron cargar los horarios");

            if (estado.horaSeleccionada && !cuerpo.horarios.includes(estado.horaSeleccionada)) {
                estado.horaSeleccionada = null;
                actualizarResumen();
            }
            pintarHorarios(cuerpo.horarios);
        } catch (err) {
            if (consulta !== estado.consultaHorarios) return;
            console.error("Error cargando horarios:", err);
            el.timeSlots.innerHTML = `<p class="mensaje">${escapar(err.message)}</p>`;
        }
    }

    function pintarHorarios(horarios) {
        if (!horarios) {
            el.timeSlots.innerHTML = `<p class="mensaje">Elegí servicio, profesional y día para ver los horarios libres.</p>`;
            return;
        }
        if (horarios.length === 0) {
            el.timeSlots.innerHTML = `<p class="mensaje">No hay horarios libres ese día. Probá con otra fecha u otro profesional.</p>`;
            return;
        }
        el.timeSlots.innerHTML = horarios.map(h => `
            <div class="time-slot${h === estado.horaSeleccionada ? " selected" : ""}" data-hora="${h}" role="button" tabindex="0">${formatoHora12(h)}</div>
        `).join("");
    }

    function onSeleccionarHorario(ev) {
        const slot = ev.target.closest(".time-slot");
        if (!slot) return;
        el.timeSlots.querySelectorAll(".time-slot").forEach(s => s.classList.remove("selected"));
        slot.classList.add("selected");
        estado.horaSeleccionada = slot.dataset.hora;
        actualizarResumen();
    }

    /* ================= RESUMEN + STEPPER ================= */
    function actualizarResumen() {
        const { servicioSeleccionado: s, empleadoSeleccionado: e, diaSeleccionado: d, horaSeleccionada: h } = estado;
        el.resumenServicio.textContent = s ? s.nombre : "-";
        el.resumenProfesional.textContent = e ? e.nombre : "-";
        el.resumenFecha.textContent = d ? formatoFechaCorta(d) : "-";
        el.resumenHora.textContent = h ? formatoHora12(h) : "-";
        el.resumenPrecio.textContent = s ? formatoMoneda(s.precio) : "-";

        const hechos = [!!s, !!e, !!(d && h)];
        el.stepperSteps.forEach((paso, i) => {
            const hecho = i < 3 ? hechos[i] : false;
            const actual = !hecho && hechos.slice(0, i).every(Boolean);
            paso.classList.toggle("done", hecho);
            paso.classList.toggle("current", actual);
        });
    }

    /* ================= ENVÍO ================= */
    async function confirmarReserva() {
        if (estado.enviando) return;
        limpiarMensaje();

        if (!estado.servicioSeleccionado) return mostrarMensaje("Elegí un servicio para continuar.", "error");
        if (!estado.empleadoSeleccionado) return mostrarMensaje("Elegí un profesional para continuar.", "error");
        if (!estado.diaSeleccionado) return mostrarMensaje("Elegí una fecha para continuar.", "error");
        if (!estado.horaSeleccionada) return mostrarMensaje("Elegí un horario para continuar.", "error");

        const datos = {
            empleado_id: estado.empleadoSeleccionado.id_empleados,
            servicio_id: estado.servicioSeleccionado.id_servicios,
            fecha: estado.diaSeleccionado,
            hora: estado.horaSeleccionada,
        };

        try {
            estado.enviando = true;
            el.btnContinuar.disabled = true;
            el.btnContinuar.textContent = "Reservando…";

            const respuesta = await fetch(API_MIS_TURNOS, {
                method: "POST",
                headers: { "Content-Type": "application/json", ...cabeceraAutorizacion() },
                body: JSON.stringify(datos),
            });
            const cuerpo = await respuesta.json().catch(() => ({}));

            if (!respuesta.ok) {
                // Si el horario se ocupó mientras elegía, se actualiza la lista
                if (cuerpo.codigo === "HORARIO_NO_DISPONIBLE") {
                    estado.horaSeleccionada = null;
                    actualizarResumen();
                    cargarHorarios();
                }
                throw new Error(cuerpo.message || "No se pudo reservar el turno. Probá de nuevo.");
            }

            el.stepperSteps.forEach(paso => { paso.classList.remove("current"); paso.classList.add("done"); });
            mostrarMensaje("¡Turno reservado! Te llevamos a Mis turnos…", "exito");
            el.btnContinuar.textContent = "Turno reservado ✓";

            // Aviso que muestra "Mis turnos" al llegar
            sessionStorage.setItem(AVISO_MIS_TURNOS, JSON.stringify({
                id_turnos: cuerpo.turno?.id_turnos,
                mensaje: cuerpo.mensaje,
            }));
            setTimeout(irAMisTurnos, 900);

        } catch (err) {
            console.error("Error creando el turno:", err);
            mostrarMensaje(err.message, "error");
            el.btnContinuar.disabled = false;
            el.btnContinuar.textContent = "Confirmar turno";
        } finally {
            estado.enviando = false;
        }
    }

    // Usa el link del menú lateral para navegar sin recargar (comun-del-panel.js)
    function irAMisTurnos() {
        const link = [...document.querySelectorAll(".sidebar-menu a")]
            .find(a => new URL(a.href).pathname.endsWith("/mis-turnos/mis-turnos.html"));
        if (link) link.click();
        else window.location.href = new URL("../mis-turnos/mis-turnos.html", location.href).href;
    }

    /* ================= HELPERS ================= */
    function claveFecha(fecha) {
        const yyyy = fecha.getFullYear();
        const mm = String(fecha.getMonth() + 1).padStart(2, "0");
        const dd = String(fecha.getDate()).padStart(2, "0");
        return `${yyyy}-${mm}-${dd}`;
    }

    function formatoHora12(hora24) {
        const [h, m] = hora24.split(":").map(Number);
        const periodo = h >= 12 ? "PM" : "AM";
        const h12 = h % 12 === 0 ? 12 : h % 12;
        return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${periodo}`;
    }

    function formatoFechaCorta(clave) {
        const [a, m, d] = clave.split("-").map(Number);
        const texto = new Date(a, m - 1, d).toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" });
        return texto.charAt(0).toUpperCase() + texto.slice(1);
    }

    function formatoMoneda(valor) {
        return "$" + Math.round(Number(valor) || 0).toLocaleString("es-AR");
    }

    function iniciales(nombre) {
        if (!nombre) return "??";
        return nombre.trim().split(/\s+/).slice(0, 2).map(p => p[0].toUpperCase()).join("");
    }

    function escapar(texto) {
        return String(texto ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    }

    function mostrarMensaje(texto, tipo) {
        el.mensaje.textContent = texto;
        el.mensaje.style.color = tipo === "error" ? "var(--danger)" : "var(--success)";
    }

    function limpiarMensaje() {
        el.mensaje.textContent = "";
    }
})();
