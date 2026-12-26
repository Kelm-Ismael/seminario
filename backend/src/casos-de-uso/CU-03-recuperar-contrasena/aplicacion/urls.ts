import { WHATSAPP_NEGOCIO } from "../../../configuracion/env.ts";

const FRONT = (process.env.FRONTEND_URL || "https://seminario-yito.onrender.com").replace(/\/$/, "");

export const URL_LOGIN = `${FRONT}/casos-de-uso/cu02-iniciar-sesion/login/login.html`;
export const URL_ACTIVAR = `${FRONT}/casos-de-uso/cu01-registrar-usuario/confirmar-cuenta/confirmar-cuenta.html`;
export const URL_WHATSAPP = `https://wa.me/${WHATSAPP_NEGOCIO}`;
