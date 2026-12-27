// CU-02 Iniciar sesión: lógica de la pantalla login.html
// - Flujo normal: email + contraseña  → POST /login
// - FA1: botón de Google              → POST /login/google
// Si sale bien se guarda la sesión y se va al panel del cliente.
import { postDatos } from "../../../global/js/peticiones-api.js";
import { API_LOGIN, API_LOGIN_GOOGLE, GOOGLE_CLIENT_ID } from "../../../global/js/configuracion-api.js";
import { guardarSesion, obtenerSesion } from "../../../global/js/sesion.js";

const PANEL_CLIENTE = "../../panel-cliente/clientes/clientes.html";
const CONFIRMAR_CUENTA = "../../cu01-registrar-usuario/confirmar-cuenta/confirmar-cuenta.html";
const REGISTRO = "../../cu01-registrar-usuario/registro/registro.html";

const formulario = document.getElementById("formLogin");
const inputEmail = document.getElementById("email");
const inputPassword = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const botonSubmit = document.getElementById("btnIniciarSesion");
const mensaje = document.getElementById("mensaje");

// Si ya hay una sesión vigente, no tiene sentido volver a loguearse
if (obtenerSesion()) {
    window.location.replace(PANEL_CLIENTE);
}

// ----- Mensajes -----
// CU-06: el guardia de sesión manda acá con ?motivo=sesion cuando la sesión venció o se cerró
if (new URLSearchParams(window.location.search).get("motivo") === "sesion") {
    mensaje.className = "mensaje error";
    mensaje.textContent = "Tu sesión venció o se cerró. Iniciá sesión de nuevo.";
}

const limpiarMensaje = () => {
    mensaje.textContent = "";
    mensaje.className = "mensaje";
};

const mostrarError = (texto, link) => {
    mensaje.className = "mensaje error";
    mensaje.textContent = texto;
    if (link) {
        mensaje.append(" ");
        const a = document.createElement("a");
        a.href = link.href;
        a.textContent = link.texto;
        if (link.externo) {
            a.target = "_blank";
            a.rel = "noopener";
        }
        mensaje.append(a);
    }
};

// ----- Mostrar / ocultar contraseña -----
togglePassword.addEventListener("click", () => {
    const esPassword = inputPassword.type === "password";
    inputPassword.type = esPassword ? "text" : "password";
    togglePassword.textContent = esPassword ? "🙈" : "👁️";
    togglePassword.setAttribute("aria-label", esPassword ? "Ocultar contraseña" : "Mostrar contraseña");
});

// ----- Respuesta del backend (común a email y Google) -----
const procesarRespuesta = async (respuesta, email) => {
    let cuerpo = {};
    try {
        cuerpo = await respuesta.json();
    } catch {
        // respuesta sin JSON
    }

    // Paso 6: sesión iniciada
    if (respuesta.ok) {
        guardarSesion(cuerpo);
        window.location.href = PANEL_CLIENTE;
        return;
    }

    switch (cuerpo.codigo) {
        // 5c: cuenta pendiente → se ofrece ir a verificarla (ahí se puede reenviar el código)
        case "CUENTA_PENDIENTE":
            if (email) sessionStorage.setItem("emailVerificacion", email);
            mostrarError(cuerpo.message, { href: CONFIRMAR_CUENTA, texto: "Verificar mi cuenta" });
            break;

        // FA1-2f.a: correo de Google sin cuenta → se sugiere registrarse
        case "GOOGLE_NO_REGISTRADO":
            mostrarError(cuerpo.message, { href: REGISTRO, texto: "Crear cuenta" });
            break;

        // 5f (RN5): cuenta Inactiva por no tener actividad → escribir a la peluquería
        case "CUENTA_INACTIVA":
            mostrarError(cuerpo.message, cuerpo.whatsapp
                ? { href: cuerpo.whatsapp, texto: "Escribinos por WhatsApp", externo: true }
                : null);
            break;

        // 4a, 5a, 5b, 5d, 5e, RN4, FA1-2f.b
        default:
            mostrarError(cuerpo.message || "No se pudo iniciar sesión. Intentá de nuevo.");
    }
};

// ----- Flujo normal: email y contraseña -----
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

formulario.addEventListener("submit", async (e) => {
    e.preventDefault();
    limpiarMensaje();

    const email = inputEmail.value.trim();
    const password = inputPassword.value;

    // Paso 4 / 4a: validación de formato antes de llamar al servidor
    if (!REGEX_EMAIL.test(email)) {
        mostrarError("Ingresá un email válido.");
        inputEmail.focus();
        return;
    }
    if (!password) {
        mostrarError("Ingresá tu contraseña.");
        inputPassword.focus();
        return;
    }

    botonSubmit.disabled = true;
    botonSubmit.textContent = "Ingresando…";

    try {
        const respuesta = await postDatos(API_LOGIN, { email, password });
        await procesarRespuesta(respuesta, email);
    } catch (error) {
        console.error(error);
        mostrarError("No se pudo conectar con el servidor. Intentá de nuevo.");
    } finally {
        botonSubmit.disabled = false;
        botonSubmit.textContent = "Iniciar sesión";
    }
});

// ----- FA1: inicio de sesión con Google -----
const contenedorBotonGoogle = document.getElementById("googleBtnContainer");

const manejarRespuestaGoogle = async (respuestaGoogle) => {
    limpiarMensaje();
    try {
        const respuesta = await postDatos(API_LOGIN_GOOGLE, { idToken: respuestaGoogle.credential });
        await procesarRespuesta(respuesta, null);
    } catch (error) {
        console.error(error);
        mostrarError("No se pudo conectar con el servidor. Intentá de nuevo.");
    }
};

// El script de Google se carga con async: esperamos hasta 10 s a que esté listo
const esperarGoogle = (msMaximo = 10000) =>
    new Promise((resolve) => {
        const inicio = Date.now();
        const revisar = () => {
            if (window.google?.accounts?.id) return resolve(true);
            if (Date.now() - inicio > msMaximo) return resolve(false);
            setTimeout(revisar, 100);
        };
        revisar();
    });

// Google acepta anchos de 200 a 400 px
const anchoBoton = () => {
    const ancho = Math.floor(contenedorBotonGoogle.getBoundingClientRect().width);
    return Math.max(200, Math.min(400, ancho || 320));
};

const dibujarBoton = () => {
    contenedorBotonGoogle.innerHTML = "";
    google.accounts.id.renderButton(contenedorBotonGoogle, {
        theme: "outline",
        size: "large",
        shape: "rectangular",
        text: "continue_with",
        logo_alignment: "center",
        width: anchoBoton()
    });
};

const iniciarGoogle = async () => {
    if (!contenedorBotonGoogle) return;

    if (!GOOGLE_CLIENT_ID) {
        console.warn("Falta GOOGLE_CLIENT_ID en global/js/configuracion-api.js");
        return;
    }

    const cargado = await esperarGoogle();
    if (!cargado) {
        console.warn("No se pudo cargar https://accounts.google.com/gsi/client");
        return;
    }

    google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: manejarRespuestaGoogle
    });

    dibujarBoton();

    let temporizador;
    window.addEventListener("resize", () => {
        clearTimeout(temporizador);
        temporizador = setTimeout(dibujarBoton, 250);
    });
};

iniciarGoogle();
