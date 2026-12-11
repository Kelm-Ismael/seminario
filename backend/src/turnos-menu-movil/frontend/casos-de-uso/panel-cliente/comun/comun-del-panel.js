// casos-de-uso/panel-cliente/comun-del-panel.js

// ----- CU-02: el panel del cliente exige una sesión iniciada -----
// Se revisa antes que nada para que no se vea el panel sin estar logueado.
// La clave "sesionCliente" es la misma que usa global/js/sesion.js.
(function () {
    const LOGIN = new URL("../../cu02-iniciar-sesion/login/login.html", document.currentScript.src);
    try {
        const sesion = JSON.parse(localStorage.getItem("sesionCliente"));
        if (!sesion?.token || new Date(sesion.expira_en) <= new Date()) throw new Error("sin sesión");
    } catch {
        localStorage.removeItem("sesionCliente");
        window.location.replace(LOGIN);
        return;
    }

    // Menú de usuario (Mi perfil, foto, contraseña, cerrar sesión): ver menu-usuario.js
    const MENU = new URL("./menu-usuario.js", document.currentScript.src).href;
    import(MENU)
        .then(({ iniciarMenuUsuario }) => iniciarMenuUsuario())
        .catch((error) => console.error("No se pudo cargar el menú de usuario:", error));

    // Menú hamburguesa para celular: ver menu-lateral.js
    const MENU_LATERAL = new URL("./menu-lateral.js", document.currentScript.src).href;
    import(MENU_LATERAL)
        .then(({ iniciarMenuLateral }) => iniciarMenuLateral())
        .catch((error) => console.error("No se pudo cargar el menú lateral:", error));
})();
// Mantiene el sidebar y el topbar fijos: al navegar entre secciones,
// hace fetch de la página destino y reemplaza solo el contenido
// dentro de .panel-content, sin recargar el resto del layout.

document.addEventListener("DOMContentLoaded", () => {

    const links = document.querySelectorAll(".sidebar-menu a");
    const contenedor = document.querySelector(".panel-content");

    if (!contenedor) return;

    async function cargarSeccion(url, actualizarHistorial = true) {

        try {

            const respuesta = await fetch(url);

            if (!respuesta.ok) {
                throw new Error("No se pudo cargar la sección");
            }

            const html = await respuesta.text();

            const parser = new DOMParser();
            const doc = parser.parseFromString(html, "text/html");

            const nuevoContenido = doc.querySelector(".panel-content");
            const nuevoTitulo = doc.title;

            if (nuevoContenido) {
                contenedor.innerHTML = nuevoContenido.innerHTML;
            }

            if (nuevoTitulo) {
                document.title = nuevoTitulo;
            }

            if (actualizarHistorial) {
                history.pushState({ url }, "", url);
            }

            marcarLinkActivo(url);
            cargarEstilosDeSeccion(doc, url);
            ejecutarScriptsDeSeccion(doc);

        } catch (error) {

            console.error(error);
            // Si algo falla, navegamos normal como respaldo
            window.location.href = url;

        }

    }

    // Cada página tiene su propio CSS (ej. historial.css). Como acá solo se
    // reemplaza el contenido central, agregamos los estilos de la sección
    // destino que todavía no estén cargados.
    function cargarEstilosDeSeccion(doc, url) {

        const base = new URL(url, window.location.href);

        doc.querySelectorAll('link[rel="stylesheet"]').forEach(original => {

            const href = new URL(original.getAttribute("href"), base).href;
            const yaEsta = [...document.querySelectorAll('link[rel="stylesheet"]')]
                .some(link => link.href === href);

            if (yaEsta) return;

            const nuevo = document.createElement("link");
            nuevo.rel = "stylesheet";
            nuevo.href = href;
            document.head.appendChild(nuevo);

        });

    }

    // Los <script src="..."> de la página destino (ej. reservar-turno.js)
    // viven FUERA de .panel-content, así que nunca se copian ni se ejecutan
    // con el swap de innerHTML de arriba. Los volvemos a insertar acá para
    // que el navegador los corra de nuevo (evitando reinyectar comun-del-panel.js).
    function ejecutarScriptsDeSeccion(doc) {

        const scripts = doc.querySelectorAll("script[src]");

        scripts.forEach(original => {

            const src = original.getAttribute("src");

            if (!src || src.includes("comun-del-panel.js")) return;

            const nuevo = document.createElement("script");

            if (original.type) nuevo.type = original.type;
            nuevo.src = src;

            document.body.appendChild(nuevo);

        });

    }

    function marcarLinkActivo(url) {

        links.forEach(link => {

            const linkUrl = new URL(link.href).pathname;
            const destinoUrl = new URL(url, window.location.href).pathname;

            link.classList.toggle("active", linkUrl === destinoUrl);

        });

    }

    // Interceptar clicks del menú lateral
    links.forEach(link => {

        link.addEventListener("click", (e) => {

            const url = link.getAttribute("href");

            if (!url || url === "#" || link.target === "_blank") return;

            e.preventDefault();

            const destino = new URL(url, window.location.href).pathname;

            if (destino === window.location.pathname) return;

            cargarSeccion(url);

        });

    });

    // Soporte para los botones atrás / adelante del navegador
    window.addEventListener("popstate", () => {
        cargarSeccion(window.location.pathname, false);
    });

});