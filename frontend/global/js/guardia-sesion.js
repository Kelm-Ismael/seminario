// Guardia de sesión (CU-06 Cerrar sesión, RN10 a RN13).
// Va en el <head> de TODAS las páginas protegidas, antes que los estilos, para que
// el navegador no llegue a mostrar nada si no corresponde:
//   <script src="../../../global/js/guardia-sesion.js" data-rol="cliente"></script>
//
// data-rol: quién puede ver la página ("cliente", "admin", "secretaria", "barbero",
// "peluquero", "colorista"; se pueden poner varios separados por espacio).
//
// Qué hace:
//   1. Sin sesión válida → no muestra la página y va al login (también si se escribe la URL a mano).
//   2. Un cliente logueado no puede entrar a los paneles de empleados (ni al revés, desde el CU-07).
//   3. Atrás / adelante del navegador: si la página vuelve desde la caché y la sesión ya
//      se cerró, no se muestra.
//   4. Pregunta al servidor si la sesión sigue abierta (se pudo cerrar en otro dispositivo).
//   5. Si cualquier pedido con la sesión responde 401, se cierra la sesión acá también.
//   6. Si se cierra la sesión en otra pestaña, o vence el token, esta pestaña también sale.
(function () {
    const script = document.currentScript;
    const RAIZ = new URL("../../", script.src);                     // carpeta frontend/
    const LOGIN = new URL("casos-de-uso/cu02-iniciar-sesion/login/login.html", RAIZ).href;
    const PANEL_CLIENTE = new URL("casos-de-uso/panel-cliente/clientes/clientes.html", RAIZ).href;
    const CONFIG_API = new URL("configuracion-api.js", script.src).href;
    const CLAVE = "sesionCliente";                                    // la misma de global/js/sesion.js
    const ROLES = (script.dataset.rol || "cliente").split(/\s+/);
    const PARA_CLIENTE = ROLES.includes("cliente");

    // CU-07: cuando exista el login de empleados, pasar a true para que sus paneles exijan sesión
    const EMPLEADOS_EXIGEN_SESION = false;

    const ocultar = () => {
        const estilo = document.createElement("style");
        estilo.textContent = "html{visibility:hidden!important}";
        (document.head || document.documentElement).appendChild(estilo);
    };

    const leerSesion = () => {
        try {
            const sesion = JSON.parse(localStorage.getItem(CLAVE));
            if (sesion?.token && new Date(sesion.expira_en) > new Date()) return sesion;
        } catch { /* dato roto */ }
        localStorage.removeItem(CLAVE);
        return null;
    };

    const irA = (destino) => {
        ocultar();
        window.location.replace(destino);      // replace: la página protegida no queda en el historial
    };

    const salirAlLogin = () => {
        localStorage.removeItem(CLAVE);
        sessionStorage.clear();
        irA(`${LOGIN}?motivo=sesion`);
    };

    // Revisión sin esperar al servidor: decide si la página se puede ver
    const revisar = () => {
        const sesion = leerSesion();
        const rolSesion = sesion ? (sesion.rol || "cliente") : null;

        if (!sesion) {
            if (PARA_CLIENTE || EMPLEADOS_EXIGEN_SESION) { irA(LOGIN); return false; }
            return true;                                   // paneles de empleados: abiertos hasta el CU-07
        }
        if (!ROLES.includes(rolSesion)) {                  // RN12: no se puede saltar a otro panel
            irA(rolSesion === "cliente" ? PANEL_CLIENTE : LOGIN);
            return false;
        }
        return true;
    };

    // RN11: el servidor confirma que la sesión no se cerró (por ejemplo, desde otro dispositivo)
    const confirmarConServidor = () => {
        const sesion = leerSesion();
        if (!sesion) return;
        import(CONFIG_API)
            .then(({ API_SESION }) => fetch(API_SESION, { headers: { Authorization: `Bearer ${sesion.token}` }, cache: "no-store" }))
            .then((respuesta) => { if (respuesta.status === 401) salirAlLogin(); })
            .catch(() => { /* sin conexión: se vuelve a revisar en el próximo pedido */ });
    };

    if (!revisar()) return;

    if (leerSesion()) {
        // RN13: cualquier pedido con la sesión que responda 401 cierra la sesión acá también
        const fetchOriginal = window.fetch.bind(window);
        window.fetch = async (recurso, opciones = {}) => {
            const respuesta = await fetchOriginal(recurso, opciones);
            const cabeceras = new Headers(opciones.headers || (recurso instanceof Request ? recurso.headers : undefined));
            if (respuesta.status === 401 && cabeceras.has("Authorization")) salirAlLogin();
            return respuesta;
        };

        confirmarConServidor();

        // Cuando vence el token, la pestaña sale sola
        const restante = new Date(leerSesion().expira_en) - new Date();
        if (restante < 2 ** 31) setTimeout(() => { if (!leerSesion()) salirAlLogin(); }, restante + 1000);
    }

    // RN10: atrás / adelante. Si la página vuelve desde la caché del navegador, se revisa de nuevo
    window.addEventListener("pageshow", (evento) => {
        if (evento.persisted && revisar()) confirmarConServidor();
    });

    // Sesión cerrada (o abierta con otra cuenta) en otra pestaña
    window.addEventListener("storage", (evento) => {
        if (evento.key === CLAVE || evento.key === null) {
            if (!revisar()) return;
            if (PARA_CLIENTE && evento.newValue && evento.oldValue &&
                JSON.parse(evento.newValue).cliente?.id_cliente !== JSON.parse(evento.oldValue).cliente?.id_cliente) {
                window.location.reload();
            }
        }
    });
})();
