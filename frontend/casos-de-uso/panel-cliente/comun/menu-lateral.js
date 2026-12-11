// Menú hamburguesa del panel cliente.
// En celular/tablet (hasta 900px) agrega un botón "☰ Menú" en la barra
// superior que abre el menú lateral (#sidebar) como un cajón.
// Se cierra al elegir una opción, al tocar el fondo oscuro o con Esc.
// Lo carga comun-del-panel.js en todas las páginas del panel.

const CSS = new URL("./menu-lateral.css", import.meta.url).href;
const PANTALLA_CHICA = window.matchMedia("(max-width: 900px)");

export function iniciarMenuLateral() {
    const sidebar = document.getElementById("sidebar");
    const topbar = document.querySelector(".panel-topbar");
    if (!sidebar || !topbar || document.getElementById("menuLateralToggle")) return;

    if (!document.querySelector(`link[href="${CSS}"]`)) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = CSS;
        document.head.appendChild(link);
    }

    sidebar.setAttribute("aria-label", "Menú principal");

    const boton = document.createElement("button");
    boton.type = "button";
    boton.id = "menuLateralToggle";
    boton.className = "menu-lateral-toggle";
    boton.setAttribute("aria-controls", "sidebar");
    boton.setAttribute("aria-expanded", "false");
    boton.setAttribute("aria-label", "Abrir menú");
    boton.innerHTML = `
        <span class="menu-lateral-icono" aria-hidden="true"><span></span><span></span><span></span></span>
        <span class="menu-lateral-texto">Menú</span>
    `;
    topbar.prepend(boton);

    const fondo = document.createElement("div");
    fondo.className = "menu-lateral-fondo";
    document.body.appendChild(fondo);

    const abrir = (si) => {
        sidebar.classList.toggle("active", si);
        document.body.classList.toggle("menu-lateral-abierto", si);
        boton.setAttribute("aria-expanded", String(si));
        boton.setAttribute("aria-label", si ? "Cerrar menú" : "Abrir menú");
    };

    boton.addEventListener("click", () => abrir(!sidebar.classList.contains("active")));
    fondo.addEventListener("click", () => abrir(false));

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && sidebar.classList.contains("active")) {
            abrir(false);
            boton.focus();
        }
    });

    // Al elegir una sección (o el link de WhatsApp) se cierra el cajón
    sidebar.addEventListener("click", (e) => {
        if (e.target.closest("a")) abrir(false);
    });

    // Si se agranda la pantalla con el cajón abierto, se cierra
    PANTALLA_CHICA.addEventListener("change", (e) => {
        if (!e.matches) abrir(false);
    });
}
