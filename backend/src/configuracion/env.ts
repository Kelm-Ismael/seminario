// Carga las variables del archivo .env dentro de process.env

import 'dotenv/config'

export const PORT = process.env.PORT || 3000

export const DB_URL = process.env.DB_URL || ''

export const host_db = process.env.host_db || "localhost"; // servidor db
export const usuario_db = process.env.usuario_db || "postgres"; // usuario db
export const contraseña_db = process.env.contraseña_db || "476235";
export const nombre_db = process.env.nombre_db || "bksoft"; //nombre db
export const puerto_db = process.env.puerto_db || "5432"; //puerto de PostgresSQL

// Variables de entorno para Google SSO
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
// CU-02 Iniciar sesión: clave para firmar el token de sesión y su duración en horas
export const SESION_SECRETO = process.env.SESION_SECRETO || '';
export const SESION_HORAS = Number(process.env.SESION_HORAS) || 8;

// CU-02 RN5: bloqueo por inactividad (medida de seguridad de la empresa)
// Meses sin actividad para que la cuenta pase a Inactivo, y días antes en que se avisa por email.
export const MESES_INACTIVIDAD = Math.max(1, Math.floor(Number(process.env.MESES_INACTIVIDAD) || 6));
export const DIAS_AVISO_INACTIVIDAD = Math.max(1, Math.floor(Number(process.env.DIAS_AVISO_INACTIVIDAD) || 30));
// WhatsApp de la peluquería (solo números, con código de país) para pedir el desbloqueo
export const WHATSAPP_NEGOCIO = (process.env.WHATSAPP_NEGOCIO || "5493764000000").replace(/\D/g, "");

// Procesos diarios (aviso de inactividad; más adelante, recordatorio de turnos)
export const HORA_PROCESOS_DIARIOS = process.env.HORA_PROCESOS_DIARIOS || "09:00";   // hora de Argentina
export const PROCESOS_SECRETO = process.env.PROCESOS_SECRETO || "";

// Twilio / WhatsApp
export const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID ?? "";
export const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN ?? "";
export const TWILIO_WHATSAPP_FROM = process.env.TWILIO_WHATSAPP_FROM ?? "";
