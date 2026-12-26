// CU-03 Recuperar contraseña — lógica de recuperar-contrasena.html
// Paso 1: pide el código por email. Paso 2: código + contraseña nueva.
import { postDatos } from "../../../global/js/peticiones-api.js";
import { API_RECUPERAR_CONTRASENA, API_RESTABLECER_CONTRASENA } from "../../../global/js/configuracion-api.js";

const SEGUNDOS_REENVIO = 60;                                  // RN4
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGEX_PASSWORD = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}$/;   // misma política que el CU-01
const LOGIN = "../../cu02-iniciar-sesion/login/login.html";

const paso1 = document.getElementById("paso1");
const paso2 = document.getElementById("paso2");
const formSolicitar = document.getElementById("formSolicitar");
const formRestablecer = document.getElementById("formRestablecer");
const inputEmail = document.getElementById("email");
const emailMostrado = document.getElementById("emailMostrado");
const inputNueva = document.getElementById("nueva");
const inputRepetir = document.getElementById("repetir");
const casilleros = Array.from(document.querySelectorAll(".casillero"));
const mensaje1 = document.getElementById("mensaje1");
const mensaje2 = document.getElementById("mensaje2");
const btnSolicitar = document.getElementById("btnSolicitar");
const btnRestablecer = document.getElementById("btnRestablecer");
const btnReenviar = document.getElementById("btnReenviar");
const textoCooldown = document.getElementById("cooldown");

let intervaloCooldown = null;

const mostrar = (elemento, texto, tipo) => {
    elemento.textContent = texto;
    elemento.className = `mensaje ${tipo}`;
};
const limpiar = (elemento) => { elemento.textContent = ""; elemento.className = "mensaje"; };
const email = () => inputEmail.value.trim();

const irAlPaso2 = () => {
    emailMostrado.textContent = email();
    paso1.hidden = true;
    paso2.hidden = false;
    casilleros[0].focus();
};

const irAlPaso1 = () => {
    paso2.hidden = true;
    paso1.hidden = false;
    limpiar(mensaje2);
    inputEmail.focus();
};

// Envía el pedido de código. Devuelve true si el servidor lo aceptó.
const pedirCodigo = async (mensaje, boton) => {
    boton.disabled = true;
    try {
        const respuesta = await postDatos(API_RECUPERAR_CONTRASENA, { email: email() });
        const cuerpo = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok) {
            mostrar(mensaje, cuerpo.message || "No se pudo enviar el código.", "error");
            return false;
        }
        return true;
    } catch (error) {
        console.error(error);
        mostrar(mensaje, "No se pudo conectar con el servidor. Intentá de nuevo.", "error");
        return false;
    } finally {
        boton.disabled = false;
    }
};

const iniciarCooldown = (segundos) => {
    let restante = segundos;
    btnReenviar.disabled = true;
    textoCooldown.textContent = `Disponible en ${restante} seg`;
    clearInterval(intervaloCooldown);
    intervaloCooldown = setInterval(() => {
        restante--;
        if (restante <= 0) {
            clearInterval(intervaloCooldown);
            btnReenviar.disabled = false;
            textoCooldown.textContent = "";
            return;
        }
        textoCooldown.textContent = `Disponible en ${restante} seg`;
    }, 1000);
};

// ── Paso 1 ──
formSolicitar.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    limpiar(mensaje1);

    if (!REGEX_EMAIL.test(email())) {
        mostrar(mensaje1, "Ingresá un email válido.", "error");
        inputEmail.focus();
        return;
    }

    if (await pedirCodigo(mensaje1, btnSolicitar)) {
        irAlPaso2();
        iniciarCooldown(SEGUNDOS_REENVIO);
    }
});

document.getElementById("btnTengoCodigo").addEventListener("click", () => {
    limpiar(mensaje1);
    if (!REGEX_EMAIL.test(email())) {
        mostrar(mensaje1, "Ingresá primero el email de tu cuenta.", "error");
        inputEmail.focus();
        return;
    }
    irAlPaso2();
});

document.getElementById("btnCambiarEmail").addEventListener("click", irAlPaso1);

// ── Casilleros de 6 dígitos (igual que en confirmar cuenta) ──
casilleros.forEach((casillero, indice) => {
    casillero.addEventListener("input", () => {
        casillero.value = casillero.value.replace(/\D/g, "").slice(0, 1);
        if (casillero.value && indice < casilleros.length - 1) casilleros[indice + 1].focus();
    });
    casillero.addEventListener("keydown", (evento) => {
        if (evento.key === "Backspace" && !casillero.value && indice > 0) casilleros[indice - 1].focus();
    });
    casillero.addEventListener("paste", (evento) => {
        evento.preventDefault();
        const texto = (evento.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 6);
        texto.split("").forEach((digito, i) => { if (casilleros[i]) casilleros[i].value = digito; });
        const siguiente = casilleros[Math.min(texto.length, casilleros.length - 1)];
        if (siguiente) siguiente.focus();
    });
});

const codigo = () => casilleros.map((c) => c.value).join("");

// Mostrar u ocultar contraseña
document.querySelectorAll(".toggle-visibility").forEach((boton) => {
    boton.addEventListener("click", () => {
        const input = document.getElementById(boton.dataset.para);
        const oculta = input.type === "password";
        input.type = oculta ? "text" : "password";
        boton.textContent = oculta ? "🙈" : "👁️";
        boton.setAttribute("aria-label", oculta ? "Ocultar contraseña" : "Mostrar contraseña");
    });
});

// ── Paso 2 ──
formRestablecer.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    limpiar(mensaje2);

    if (codigo().length !== 6) return mostrar(mensaje2, "Completá los 6 dígitos del código.", "error");
    if (!REGEX_PASSWORD.test(inputNueva.value)) {
        inputNueva.focus();
        return mostrar(mensaje2, "La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número.", "error");
    }
    if (inputNueva.value !== inputRepetir.value) {
        inputRepetir.focus();
        return mostrar(mensaje2, "Las contraseñas no coinciden.", "error");
    }

    btnRestablecer.disabled = true;
    try {
        const respuesta = await postDatos(API_RESTABLECER_CONTRASENA, {
            email: email(), codigo: codigo(), nueva: inputNueva.value
        });
        const cuerpo = await respuesta.json().catch(() => ({}));

        if (!respuesta.ok) {
            mostrar(mensaje2, cuerpo.message || "No se pudo cambiar la contraseña.", "error");
            // Código vencido o anulado: hay que pedir otro, se vacían los casilleros
            if (cuerpo.codigo === "CODIGO_VENCIDO" || cuerpo.codigo === "INTENTOS_AGOTADOS") {
                casilleros.forEach((c) => (c.value = ""));
            }
            return;
        }

        mostrar(mensaje2, cuerpo.mensaje || "Tu contraseña se cambió correctamente.", "exito");
        formRestablecer.querySelectorAll("input, button").forEach((el) => (el.disabled = true));
        setTimeout(() => window.location.href = LOGIN, 2000);
    } catch (error) {
        console.error(error);
        mostrar(mensaje2, "No se pudo conectar con el servidor. Intentá de nuevo.", "error");
    } finally {
        if (!mensaje2.classList.contains("exito")) btnRestablecer.disabled = false;
    }
});

btnReenviar.addEventListener("click", async () => {
    limpiar(mensaje2);
    if (await pedirCodigo(mensaje2, btnReenviar)) {
        mostrar(mensaje2, "Te enviamos un código nuevo. El anterior ya no sirve.", "exito");
        casilleros.forEach((c) => (c.value = ""));
        casilleros[0].focus();
        iniciarCooldown(SEGUNDOS_REENVIO);
    }
});

// Si viene del login con el email cargado (?email=...), se completa solo
const emailUrl = new URLSearchParams(window.location.search).get("email");
if (emailUrl) inputEmail.value = emailUrl;
