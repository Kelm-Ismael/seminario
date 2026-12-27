// Menú de usuario del panel cliente (arriba a la derecha).
// Se arma en todas las páginas del panel desde comun-del-panel.js:
//   - Mi perfil
//   - Cambiar foto de perfil   → PUT/DELETE /cuenta/foto
//   - Cambiar contraseña       → PUT /cuenta/contrasena
//   - Editar datos personales  → PUT /cuenta/perfil (desde el botón "Editar" de la página Perfil)
//   - Cerrar sesión            → POST /logout o /logout/todos (CU-06, con confirmación)
// Cualquier botón o link de la página con data-accion="cambiar-foto",
// "cambiar-contrasena" o "editar-datos" abre el modal correspondiente.
// Cuando cambia la foto se dispara el evento "perfil-actualizado" en window.

import { obtenerSesion, guardarSesion, cerrarSesion, cabeceraAutorizacion } from "../../../global/js/sesion.js";
import {
    API_CUENTA_PERFIL,
    API_CUENTA_CONTRASENA,
    API_CUENTA_FOTO,
    API_LOGOUT,
    API_LOGOUT_TODOS
} from "../../../global/js/configuracion-api.js";

const URL_BASE = import.meta.url;
const RUTA = {
    perfil: new URL("../perfil/perfil.html", URL_BASE).href,
    inicio: new URL("../../../index.html", URL_BASE).href,
    login: new URL("../../cu02-iniciar-sesion/login/login.html", URL_BASE).href,
    css: new URL("./menu-usuario.css", URL_BASE).href
};

const CLAVE_FOTO = "fotoPerfilCliente";        // copia en sessionStorage para mostrarla al instante
const REGEX_PASSWORD = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}$/;   // misma política que el CU-01
const REGEX_NOMBRE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?:[ '-][A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*$/;   // CU-04 RN2
const REGEX_CELULAR = /^\+[1-9]\d{7,14}$/;                         // CU-04 RN3 (igual que el CU-01)
const LADO_FOTO = 256;                         // la foto se guarda en 256 x 256
const MAXIMO_FOTO = 90 * 1024;                 // mismo límite que el backend
const MAXIMO_ARCHIVO = 8 * 1024 * 1024;        // archivo original: hasta 8 MB

let perfil = null;   // datos de GET /cuenta/perfil

/* ================= utilidades ================= */

const iniciales = (nombre = "", apellido = "") => {
    const partes = `${nombre} ${apellido}`.trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return "??";
    return partes.slice(0, 2).map(p => p[0].toUpperCase()).join("");
};

const crear = (html) => {
    const plantilla = document.createElement("template");
    plantilla.innerHTML = html.trim();
    return plantilla.content.firstElementChild;
};

// Borra la sesión del navegador y sale. replace: el panel no queda en el historial,
// así con la flecha "atrás" no se vuelve a ver (CU-06 RN10).
const salir = (destino = RUTA.inicio) => {
    cerrarSesion();
    sessionStorage.clear();
    window.location.replace(destino);
};

// CU-06: avisa al servidor para que el token deje de servir (RN2) y después sale.
// Si el servidor no responde, la sesión se cierra igual en este dispositivo (excepción 4a).
const cerrarSesionEnServidor = async (todos = false) => {
    const control = new AbortController();
    const espera = setTimeout(() => control.abort(), 8000);
    try {
        await fetch(todos ? API_LOGOUT_TODOS : API_LOGOUT, {
            method: "POST",
            headers: { ...cabeceraAutorizacion() },
            signal: control.signal
        });
    } catch {
        /* sin conexión: se cierra igual en el navegador */
    } finally {
        clearTimeout(espera);
    }
};

// fetch con el token de sesión. Si el backend dice que la sesión venció, vuelve al login.
const pedir = async (url, opciones = {}) => {
    const respuesta = await fetch(url, {
        ...opciones,
        headers: {
            "Content-Type": "application/json",
            ...cabeceraAutorizacion(),
            ...(opciones.headers || {})
        }
    });

    let cuerpo = {};
    try { cuerpo = await respuesta.json(); } catch { /* sin JSON */ }

    if (respuesta.status === 401 && cuerpo.codigo === "SESION_INVALIDA") {
        salir(RUTA.login);
        throw new Error(cuerpo.message);
    }
    return { ok: respuesta.ok, cuerpo };
};

const cargarEstilos = () => {
    if (document.querySelector(`link[href="${RUTA.css}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = RUTA.css;
    document.head.appendChild(link);
};

/* ================= avatar (topbar + quien escuche el evento) ================= */

const pintarAvatar = () => {
    const sesion = obtenerSesion();
    const nombre = perfil?.nombre ?? sesion?.cliente.nombre ?? "";
    const apellido = perfil?.apellido ?? sesion?.cliente.apellido ?? "";
    const foto = perfil ? perfil.foto_perfil : sessionStorage.getItem(CLAVE_FOTO);

    const img = document.getElementById("avatarFoto");
    const ini = document.getElementById("avatarIniciales");
    const nom = document.getElementById("nombreUsuario");

    if (ini) ini.textContent = iniciales(nombre, apellido);
    if (nom) nom.textContent = `${nombre} ${apellido}`.trim() || "Cliente";
    if (img) {
        img.hidden = !foto;
        if (foto) img.src = foto;
        if (ini) ini.style.visibility = foto ? "hidden" : "visible";
    }

    const cabNombre = document.getElementById("menuNombreCompleto");
    const cabEmail = document.getElementById("menuEmail");
    if (cabNombre) cabNombre.textContent = `${nombre} ${apellido}`.trim();
    if (cabEmail) cabEmail.textContent = perfil?.email ?? sesion?.cliente.email ?? "";
};

const avisarCambioPerfil = () => {
    if (perfil?.foto_perfil) sessionStorage.setItem(CLAVE_FOTO, perfil.foto_perfil);
    else sessionStorage.removeItem(CLAVE_FOTO);

    pintarAvatar();
    window.dispatchEvent(new CustomEvent("perfil-actualizado", { detail: perfil }));
};

/* ================= menú desplegable ================= */

const armarMenu = () => {
    const contenedor = document.querySelector(".panel-topbar .panel-user");
    if (!contenedor) return;

    contenedor.innerHTML = `
        <div class="avatar-wrap">
            <div class="avatar-initials avatar-sm" id="avatarIniciales">--</div>
            <img class="user-avatar-img" id="avatarFoto" alt="Foto de perfil" hidden>
        </div>
        <span id="nombreUsuario">Cargando…</span>
        <span class="chevron-down">▾</span>

        <div class="user-dropdown" id="menuUsuario" role="menu">
            <div class="user-dropdown-header">
                <strong id="menuNombreCompleto"></strong>
                <span id="menuEmail"></span>
            </div>
            <a class="user-dropdown-item" role="menuitem" data-accion="ir-perfil" href="${RUTA.perfil}">
                <span class="icono">👤</span> Mi perfil
            </a>
            <button type="button" class="user-dropdown-item" role="menuitem" data-accion="cambiar-foto">
                <span class="icono">📷</span> Cambiar foto de perfil
            </button>
            <button type="button" class="user-dropdown-item" role="menuitem" data-accion="cambiar-contrasena">
                <span class="icono">🔒</span> Cambiar contraseña
            </button>
            <div class="user-dropdown-separador"></div>
            <button type="button" class="user-dropdown-item danger" role="menuitem" data-accion="cerrar-sesion">
                <span class="icono">↪</span> Cerrar sesión
            </button>
        </div>
    `;
    contenedor.tabIndex = 0;
    contenedor.setAttribute("aria-haspopup", "true");
    contenedor.setAttribute("aria-expanded", "false");

    const menu = contenedor.querySelector("#menuUsuario");

    const abrir = (si) => {
        menu.classList.toggle("open", si);
        contenedor.setAttribute("aria-expanded", String(si));
        if (si) acomodarEnPantalla();
    };

    // En pantallas angostas el avatar queda a la izquierda y el menú (alineado a
    // la derecha del avatar) se saldría de la pantalla: se corre lo necesario.
    const acomodarEnPantalla = () => {
        menu.style.right = "";
        const margen = 8;
        const { left, right } = menu.getBoundingClientRect();
        if (left < margen) {
            menu.style.right = `${left - margen}px`;
        } else if (right > window.innerWidth - margen) {
            menu.style.right = `${right - (window.innerWidth - margen)}px`;
        }
    };

    contenedor.addEventListener("click", (e) => {
        if (e.target.closest(".user-dropdown")) return;   // clicks dentro del menú se manejan aparte
        abrir(!menu.classList.contains("open"));
    });

    contenedor.addEventListener("keydown", (e) => {
        if ((e.key === "Enter" || e.key === " ") && e.target === contenedor) {
            e.preventDefault();
            abrir(!menu.classList.contains("open"));
        }
    });

    document.addEventListener("click", (e) => {
        if (!contenedor.contains(e.target)) abrir(false);
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") abrir(false);
    });

    // "Mi perfil": si existe el link del menú lateral, se usa ese
    // (así la navegación sin recarga de comun-del-panel.js sigue funcionando).
    menu.querySelector('[data-accion="ir-perfil"]').addEventListener("click", (e) => {
        abrir(false);
        const linkLateral = [...document.querySelectorAll(".sidebar-menu a")]
            .find(a => a.href === RUTA.perfil);
        if (linkLateral) {
            e.preventDefault();
            linkLateral.click();
        }
    });

    menu.addEventListener("click", (e) => {
        if (e.target.closest("[data-accion]")) abrir(false);
    });
};

/* ================= modales ================= */

const crearModal = (id, titulo, contenido) => {
    const modal = crear(`
        <div class="cuenta-modal" id="${id}" role="dialog" aria-modal="true" aria-labelledby="${id}-titulo">
            <div class="cuenta-modal-caja">
                <div class="cuenta-modal-cabecera">
                    <h3 id="${id}-titulo">${titulo}</h3>
                    <button type="button" class="cuenta-modal-cerrar" aria-label="Cerrar">×</button>
                </div>
                ${contenido}
            </div>
        </div>
    `);
    document.body.appendChild(modal);

    const cerrar = () => modal.classList.remove("abierto");
    modal.querySelector(".cuenta-modal-cerrar").addEventListener("click", cerrar);
    modal.addEventListener("click", (e) => { if (e.target === modal) cerrar(); });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal.classList.contains("abierto")) cerrar();
    });

    return { modal, cerrar, abrir: () => modal.classList.add("abierto") };
};

const mostrarMensaje = (el, texto, tipo = "error") => {
    el.textContent = texto;
    el.className = `cuenta-mensaje ${tipo}`;
};

const limpiarMensaje = (el) => {
    el.textContent = "";
    el.className = "cuenta-mensaje";
};

/* ----- Foto de perfil ----- */

// Recorta la imagen al centro (cuadrada) y la achica a 256 x 256 en JPEG
const prepararFoto = (archivo) => new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
        const lado = Math.min(img.naturalWidth, img.naturalHeight);
        const x = (img.naturalWidth - lado) / 2;
        const y = (img.naturalHeight - lado) / 2;

        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = LADO_FOTO;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";                     // fondo blanco para PNG con transparencia
        ctx.fillRect(0, 0, LADO_FOTO, LADO_FOTO);
        ctx.drawImage(img, x, y, lado, lado, 0, 0, LADO_FOTO, LADO_FOTO);
        URL.revokeObjectURL(url);

        let calidad = 0.88;
        let dataUrl = canvas.toDataURL("image/jpeg", calidad);
        while (dataUrl.length > MAXIMO_FOTO && calidad > 0.4) {
            calidad -= 0.1;
            dataUrl = canvas.toDataURL("image/jpeg", calidad);
        }
        dataUrl.length > MAXIMO_FOTO ? reject(new Error("La imagen es demasiado pesada")) : resolve(dataUrl);
    };
    img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("No se pudo leer la imagen"));
    };
    img.src = url;
});

const armarModalFoto = () => {
    const { modal, abrir, cerrar } = crearModal("modalFotoPerfil", "Foto de perfil", `
        <div class="foto-preview">
            <div class="foto-preview-circulo" id="fotoPreview"></div>
            <p class="foto-ayuda">JPG, PNG o WEBP. Se recorta al centro en formato cuadrado.</p>
            <button type="button" class="btn-outline" id="btnElegirFoto">Elegir imagen</button>
            <input type="file" id="inputFoto" accept="image/jpeg,image/png,image/webp" hidden>
        </div>
        <div class="cuenta-mensaje" id="mensajeFoto"></div>
        <div class="cuenta-modal-acciones">
            <button type="button" class="btn-texto danger" id="btnQuitarFoto">Quitar foto</button>
            <button type="button" class="btn-outline" id="btnCancelarFoto">Cancelar</button>
            <button type="button" class="btn-primary" id="btnGuardarFoto" disabled>Guardar</button>
        </div>
    `);

    const preview = modal.querySelector("#fotoPreview");
    const input = modal.querySelector("#inputFoto");
    const mensaje = modal.querySelector("#mensajeFoto");
    const btnGuardar = modal.querySelector("#btnGuardarFoto");
    const btnQuitar = modal.querySelector("#btnQuitarFoto");
    let fotoNueva = null;

    const mostrarPreview = (foto) => {
        preview.innerHTML = "";
        if (foto) {
            const img = document.createElement("img");
            img.src = foto;
            img.alt = "Vista previa";
            preview.appendChild(img);
        } else {
            preview.textContent = iniciales(perfil?.nombre, perfil?.apellido);
        }
    };

    modal.querySelector("#btnElegirFoto").addEventListener("click", () => input.click());
    modal.querySelector("#btnCancelarFoto").addEventListener("click", cerrar);

    input.addEventListener("change", async () => {
        const archivo = input.files[0];
        input.value = "";
        if (!archivo) return;
        limpiarMensaje(mensaje);

        if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) {
            mostrarMensaje(mensaje, "Elegí una imagen JPG, PNG o WEBP.");
            return;
        }
        if (archivo.size > MAXIMO_ARCHIVO) {
            mostrarMensaje(mensaje, "La imagen supera los 8 MB. Elegí una más liviana.");
            return;
        }

        try {
            fotoNueva = await prepararFoto(archivo);
            mostrarPreview(fotoNueva);
            btnGuardar.disabled = false;
        } catch (error) {
            mostrarMensaje(mensaje, error.message);
        }
    });

    btnGuardar.addEventListener("click", async () => {
        if (!fotoNueva) return;
        btnGuardar.disabled = true;
        btnGuardar.textContent = "Guardando…";
        try {
            const { ok, cuerpo } = await pedir(API_CUENTA_FOTO, {
                method: "PUT",
                body: JSON.stringify({ foto: fotoNueva })
            });
            if (!ok) throw new Error(cuerpo.message || "No se pudo guardar la foto");

            perfil = { ...perfil, foto_perfil: cuerpo.foto_perfil };
            avisarCambioPerfil();
            cerrar();
        } catch (error) {
            mostrarMensaje(mensaje, error.message);
            btnGuardar.disabled = false;
        } finally {
            btnGuardar.textContent = "Guardar";
        }
    });

    btnQuitar.addEventListener("click", async () => {
        btnQuitar.disabled = true;
        try {
            const { ok, cuerpo } = await pedir(API_CUENTA_FOTO, { method: "DELETE" });
            if (!ok) throw new Error(cuerpo.message || "No se pudo quitar la foto");

            perfil = { ...perfil, foto_perfil: null };
            avisarCambioPerfil();
            cerrar();
        } catch (error) {
            mostrarMensaje(mensaje, error.message);
            btnQuitar.disabled = false;
        }
    });

    return () => {
        fotoNueva = null;
        btnGuardar.disabled = true;
        btnQuitar.disabled = !perfil?.foto_perfil;
        limpiarMensaje(mensaje);
        mostrarPreview(perfil?.foto_perfil);
        abrir();
    };
};

/* ----- Cambio de contraseña ----- */

const campoPassword = (id, etiqueta, autocomplete) => `
    <div class="cuenta-campo">
        <label for="${id}">${etiqueta}</label>
        <div class="cuenta-input-wrap">
            <input type="password" id="${id}" autocomplete="${autocomplete}" maxlength="100" required>
            <button type="button" class="cuenta-ojo" data-ojo="${id}" aria-label="Mostrar contraseña">👁️</button>
        </div>
    </div>
`;

const armarModalContrasena = () => {
    const { modal, abrir, cerrar } = crearModal("modalContrasena", "Cambiar contraseña", `
        <form id="formContrasena" novalidate>
            ${campoPassword("passActual", "Contraseña actual", "current-password")}
            ${campoPassword("passNueva", "Nueva contraseña", "new-password")}
            <ul class="cuenta-requisitos" id="requisitosPass">
                <li data-regla="largo">8 caracteres o más</li>
                <li data-regla="mayuscula">Una mayúscula</li>
                <li data-regla="minuscula">Una minúscula</li>
                <li data-regla="numero">Un número</li>
            </ul>
            <div style="height:14px"></div>
            ${campoPassword("passRepetir", "Repetí la nueva contraseña", "new-password")}
            <div class="cuenta-mensaje" id="mensajeContrasena"></div>
            <div class="cuenta-modal-acciones">
                <button type="button" class="btn-outline" id="btnCancelarPass">Cancelar</button>
                <button type="submit" class="btn-primary" id="btnGuardarPass">Guardar</button>
            </div>
        </form>
        <div id="avisoGoogle" hidden>
            <p class="cuenta-aviso">
                Tu cuenta fue creada con <strong>Google</strong>, así que no tiene una contraseña propia.
                Para ingresar usá siempre el botón <strong>“Continuar con Google”</strong>.
            </p>
            <div class="cuenta-modal-acciones">
                <button type="button" class="btn-primary" id="btnEntendido">Entendido</button>
            </div>
        </div>
    `);

    const form = modal.querySelector("#formContrasena");
    const aviso = modal.querySelector("#avisoGoogle");
    const actual = modal.querySelector("#passActual");
    const nueva = modal.querySelector("#passNueva");
    const repetir = modal.querySelector("#passRepetir");
    const mensaje = modal.querySelector("#mensajeContrasena");
    const btnGuardar = modal.querySelector("#btnGuardarPass");

    modal.querySelector("#btnCancelarPass").addEventListener("click", cerrar);
    modal.querySelector("#btnEntendido").addEventListener("click", cerrar);

    modal.querySelectorAll("[data-ojo]").forEach(boton => {
        boton.addEventListener("click", () => {
            const input = modal.querySelector(`#${boton.dataset.ojo}`);
            const ver = input.type === "password";
            input.type = ver ? "text" : "password";
            boton.textContent = ver ? "🙈" : "👁️";
            boton.setAttribute("aria-label", ver ? "Ocultar contraseña" : "Mostrar contraseña");
        });
    });

    const reglas = {
        largo: (v) => v.length >= 8,
        mayuscula: (v) => /[A-Z]/.test(v),
        minuscula: (v) => /[a-z]/.test(v),
        numero: (v) => /\d/.test(v)
    };
    nueva.addEventListener("input", () => {
        modal.querySelectorAll("#requisitosPass li").forEach(li => {
            li.classList.toggle("cumple", reglas[li.dataset.regla](nueva.value));
        });
    });

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        limpiarMensaje(mensaje);

        if (!actual.value) return mostrarMensaje(mensaje, "Ingresá tu contraseña actual.");
        if (!REGEX_PASSWORD.test(nueva.value)) {
            return mostrarMensaje(mensaje, "La nueva contraseña no cumple los requisitos.");
        }
        if (nueva.value !== repetir.value) return mostrarMensaje(mensaje, "Las contraseñas nuevas no coinciden.");
        if (nueva.value === actual.value) {
            return mostrarMensaje(mensaje, "La nueva contraseña tiene que ser distinta de la actual.");
        }

        btnGuardar.disabled = true;
        btnGuardar.textContent = "Guardando…";
        try {
            const { ok, cuerpo } = await pedir(API_CUENTA_CONTRASENA, {
                method: "PUT",
                body: JSON.stringify({ actual: actual.value, nueva: nueva.value })
            });
            if (!ok) throw new Error(cuerpo.message || "No se pudo cambiar la contraseña");

            // CU-06 RN9: las otras sesiones se cerraron; esta sigue con el token nuevo
            if (cuerpo.token) guardarSesion({ ...obtenerSesion(), token: cuerpo.token, expira_en: cuerpo.expira_en });

            form.reset();
            mostrarMensaje(mensaje, cuerpo.mensaje || "Tu contraseña se actualizó correctamente.", "ok");
            setTimeout(cerrar, 1800);
        } catch (error) {
            mostrarMensaje(mensaje, error.message);
        } finally {
            btnGuardar.disabled = false;
            btnGuardar.textContent = "Guardar";
        }
    });

    return () => {
        const esGoogle = perfil && !perfil.tiene_contrasena;
        form.hidden = esGoogle;
        aviso.hidden = !esGoogle;
        form.reset();
        modal.querySelectorAll("#requisitosPass li").forEach(li => li.classList.remove("cumple"));
        limpiarMensaje(mensaje);
        abrir();
        if (!esGoogle) setTimeout(() => actual.focus(), 50);
    };
};

/* ----- Cerrar sesión (CU-06) ----- */

const armarModalCerrarSesion = () => {
    const { modal, abrir, cerrar } = crearModal("modalCerrarSesion", "Cerrar sesión", `
        <p class="cuenta-texto">¿Querés cerrar sesión?</p>
        <label class="cuenta-check">
            <input type="checkbox" id="cerrarTodos">
            <span>Cerrar también en todos mis dispositivos</span>
        </label>
        <div class="cuenta-mensaje" id="mensajeCerrarSesion"></div>
        <div class="cuenta-modal-acciones">
            <button type="button" class="btn-outline" id="btnCancelarCierre">Cancelar</button>
            <button type="button" class="btn-primary btn-peligro" id="btnConfirmarCierre">Cerrar sesión</button>
        </div>
    `);

    const todos = modal.querySelector("#cerrarTodos");
    const mensaje = modal.querySelector("#mensajeCerrarSesion");
    const confirmar = modal.querySelector("#btnConfirmarCierre");

    modal.querySelector("#btnCancelarCierre").addEventListener("click", cerrar);   // FA1

    confirmar.addEventListener("click", async () => {
        confirmar.disabled = true;
        confirmar.textContent = "Cerrando…";
        mostrarMensaje(mensaje, "Cerrando sesión…", "ok");
        await cerrarSesionEnServidor(todos.checked);
        salir(RUTA.inicio);
    });

    return (enTodos = false) => {
        todos.checked = enTodos;
        confirmar.disabled = false;
        confirmar.textContent = "Cerrar sesión";
        limpiarMensaje(mensaje);
        abrir();
        setTimeout(() => confirmar.focus(), 50);
    };
};

/* ----- Datos personales (CU-04) ----- */

const campoTexto = (id, etiqueta, autocomplete, extra = "") => `
    <div class="cuenta-campo">
        <label for="${id}">${etiqueta}</label>
        <div class="cuenta-input-wrap">
            <input type="text" id="${id}" autocomplete="${autocomplete}" maxlength="100" ${extra}>
        </div>
        <span class="cuenta-error" id="${id}Error"></span>
    </div>
`;

const armarModalDatos = () => {
    const { modal, abrir, cerrar } = crearModal("modalDatos", "Editar datos personales", `
        <form id="formDatos" novalidate>
            ${campoTexto("datosNombre", "Nombre *", "given-name")}
            ${campoTexto("datosApellido", "Apellido *", "family-name")}
            ${campoTexto("datosCelular", "Celular *", "tel", 'inputmode="tel" placeholder="+5493794123456"')}
            <p class="cuenta-ayuda">Con “+” y código de país, entre 8 y 15 dígitos.</p>
            <div class="cuenta-campo">
                <label>Email</label>
                <div class="cuenta-dato-fijo" id="datosEmail"></div>
            </div>
            <div class="cuenta-campo">
                <label>Fecha de nacimiento</label>
                <div class="cuenta-dato-fijo" id="datosFecha"></div>
            </div>
            <p class="cuenta-ayuda">El email y la fecha de nacimiento no se pueden modificar.</p>
            <div class="cuenta-mensaje" id="mensajeDatos"></div>
            <div class="cuenta-modal-acciones">
                <button type="button" class="btn-outline" id="btnCancelarDatos">Cancelar</button>
                <button type="submit" class="btn-primary" id="btnGuardarDatos">Guardar</button>
            </div>
        </form>
    `);

    const form = modal.querySelector("#formDatos");
    const campos = {
        nombre: modal.querySelector("#datosNombre"),
        apellido: modal.querySelector("#datosApellido"),
        celular: modal.querySelector("#datosCelular")
    };
    const mensaje = modal.querySelector("#mensajeDatos");
    const btnGuardar = modal.querySelector("#btnGuardarDatos");
    modal.querySelector("#btnCancelarDatos").addEventListener("click", cerrar);

    const marcar = (input, texto) => {
        input.classList.toggle("con-error", Boolean(texto));
        modal.querySelector(`#${input.id}Error`).textContent = texto || "";
    };
    const limpio = (v) => v.trim().replace(/\s+/g, " ");

    const validar = () => {
        const nombre = limpio(campos.nombre.value);
        const apellido = limpio(campos.apellido.value);
        const celular = campos.celular.value.replace(/\s/g, "");
        let ok = true;
        const regla = (input, valido, texto) => { marcar(input, valido ? "" : texto); ok = ok && valido; };
        regla(campos.nombre, REGEX_NOMBRE.test(nombre), "Ingresá un nombre válido: solo letras.");
        regla(campos.apellido, REGEX_NOMBRE.test(apellido), "Ingresá un apellido válido: solo letras.");
        regla(campos.celular, REGEX_CELULAR.test(celular), "Formato inválido. Ingresá “+”, código de país y número, entre 8 y 15 dígitos.");
        return ok ? { nombre, apellido, celular } : null;
    };

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        limpiarMensaje(mensaje);
        const datos = validar();
        if (!datos) return;

        btnGuardar.disabled = true;
        btnGuardar.textContent = "Guardando…";
        try {
            const { ok, cuerpo } = await pedir(API_CUENTA_PERFIL, { method: "PUT", body: JSON.stringify(datos) });
            if (!ok) {
                const campo = { NOMBRE_INVALIDO: "nombre", APELLIDO_INVALIDO: "apellido", CELULAR_INVALIDO: "celular" }[cuerpo.codigo];
                if (campo) return marcar(campos[campo], cuerpo.message);
                throw new Error(cuerpo.message || "No se pudieron guardar tus datos");
            }

            perfil = { ...perfil, ...cuerpo.perfil };
            // El nombre también se muestra desde la sesión guardada: se actualiza
            const sesion = obtenerSesion();
            if (sesion) guardarSesion({ ...sesion, cliente: { ...sesion.cliente, nombre: perfil.nombre, apellido: perfil.apellido } });
            avisarCambioPerfil();

            mostrarMensaje(mensaje, cuerpo.mensaje || "Tus datos se actualizaron correctamente.", "ok");
            setTimeout(cerrar, 1500);
        } catch (error) {
            mostrarMensaje(mensaje, error.message);
        } finally {
            btnGuardar.disabled = false;
            btnGuardar.textContent = "Guardar";
        }
    });

    const formatearFecha = (iso) => iso ? iso.split("-").reverse().join("/") : "Sin registrar";

    return () => {
        const sesion = obtenerSesion();
        campos.nombre.value = perfil?.nombre ?? sesion?.cliente.nombre ?? "";
        campos.apellido.value = perfil?.apellido ?? sesion?.cliente.apellido ?? "";
        campos.celular.value = perfil?.celular ?? "";
        modal.querySelector("#datosEmail").textContent = perfil?.email ?? sesion?.cliente.email ?? "";
        modal.querySelector("#datosFecha").textContent = formatearFecha(perfil?.fecha_nacimiento);
        Object.values(campos).forEach(i => marcar(i, ""));
        limpiarMensaje(mensaje);
        abrir();
        setTimeout(() => campos.nombre.focus(), 50);
    };
};

/* ================= inicio ================= */

export async function iniciarMenuUsuario() {
    if (!obtenerSesion()) return;

    cargarEstilos();
    armarMenu();
    pintarAvatar();      // con los datos de la sesión, sin esperar al servidor

    const abrirFoto = armarModalFoto();
    const abrirContrasena = armarModalContrasena();
    const abrirDatos = armarModalDatos();
    const abrirCerrarSesion = armarModalCerrarSesion();

    // Acciones desde el menú o desde cualquier parte de la página (por ej. la sección Perfil)
    document.addEventListener("click", (e) => {
        const disparador = e.target.closest("[data-accion]");
        if (!disparador) return;

        switch (disparador.dataset.accion) {
            case "cambiar-foto":
                e.preventDefault();
                abrirFoto();
                break;
            case "cambiar-contrasena":
                e.preventDefault();
                abrirContrasena();
                break;
            case "editar-datos":
                e.preventDefault();
                abrirDatos();
                break;
            case "cerrar-sesion":
                e.preventDefault();
                abrirCerrarSesion(false);
                break;
            case "cerrar-sesion-todos":
                e.preventDefault();
                abrirCerrarSesion(true);
                break;
        }
    });

    try {
        const { ok, cuerpo } = await pedir(API_CUENTA_PERFIL);
        if (ok) {
            perfil = cuerpo;
            avisarCambioPerfil();
        }
    } catch (error) {
        console.error("No se pudo cargar el perfil:", error);
    }
}

// Para las páginas que quieran los datos ya cargados (por ej. perfil.js)
export const obtenerPerfilCargado = () => perfil;
