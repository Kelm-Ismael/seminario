// Sección Perfil del panel cliente: muestra los datos reales de la cuenta
// (GET /cuenta/perfil, a través del menú de usuario) y se actualiza sola
// cuando el cliente cambia la foto desde el menú.
(async function () {
    const el = {
        avatar: document.getElementById("perfilAvatar"),
        avatarImg: document.getElementById("perfilAvatarImg"),
        nombreDestacado: document.getElementById("perfilNombre"),
        datoNombre: document.getElementById("datoNombre"),
        datoEmail: document.getElementById("datoEmail"),
        datoTelefono: document.getElementById("datoTelefono"),
        datoFechaNacimiento: document.getElementById("datoFechaNacimiento"),
    };
    if (!el.avatar) return;

    const { obtenerSesion, cabeceraAutorizacion } = await import("../../../global/js/sesion.js");
    const { API_CUENTA_PERFIL } = await import("../../../global/js/configuracion-api.js");

    const sesion = obtenerSesion();
    if (!sesion) return;

    // Mientras llega la respuesta, se muestra lo que ya hay en la sesión
    pintar({ ...sesion.cliente, foto_perfil: sessionStorage.getItem("fotoPerfilCliente") }, false);

    // Si la foto cambia desde el menú, se actualiza acá también
    window.addEventListener("perfil-actualizado", (e) => {
        if (document.body.contains(el.avatar) && e.detail) pintar(e.detail, true);
    });

    try {
        const respuesta = await fetch(API_CUENTA_PERFIL, { headers: { ...cabeceraAutorizacion() } });
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        pintar(await respuesta.json(), true);
    } catch (err) {
        console.error("Error cargando el perfil:", err);
        el.datoTelefono.textContent = "-";
        el.datoFechaNacimiento.textContent = "-";
    }

    function pintar(datos, completo) {
        const nombreCompleto = `${datos.nombre ?? ""} ${datos.apellido ?? ""}`.trim() || "Cliente";

        el.avatar.textContent = iniciales(nombreCompleto);
        el.avatarImg.hidden = !datos.foto_perfil;
        if (datos.foto_perfil) el.avatarImg.src = datos.foto_perfil;
        el.avatar.style.visibility = datos.foto_perfil ? "hidden" : "visible";

        el.nombreDestacado.textContent = nombreCompleto;
        el.datoNombre.textContent = nombreCompleto;
        el.datoEmail.textContent = datos.email || "Sin registrar";

        if (!completo) return;
        el.datoTelefono.textContent = datos.celular || "Sin registrar";
        el.datoFechaNacimiento.textContent = datos.fecha_nacimiento
            ? formatearFecha(datos.fecha_nacimiento)
            : "Sin registrar";
    }

    function formatearFecha(iso) {
        const [anio, mes, dia] = iso.split("-");
        return `${dia}/${mes}/${anio}`;
    }

    function iniciales(nombre) {
        if (!nombre) return "??";
        return nombre.trim().split(/\s+/).slice(0, 2).map(p => p[0].toUpperCase()).join("");
    }
})();
