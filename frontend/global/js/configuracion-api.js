
const RENDER_URL = "https://seminario-yito.onrender.com";   // ← pegá acá la URL de tu servicio en Render (sin "/" al final)
const LOCAL_URL  = "http://localhost:3000";

const esLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);
export const API_BASE = esLocal ? LOCAL_URL : RENDER_URL;

// Turnos, servicios, empleados y clientes
export const API_TURNOS    = `${API_BASE}/turnos`;
export const API_SERVICIOS = `${API_BASE}/servicios`;
export const API_EMPLEADOS = `${API_BASE}/empleados`;
export const API_CLIENTES  = `${API_BASE}/cliente/clientes`;

// Registro y verificación de cuenta
export const API_REGISTRO         = `${API_BASE}/registro`;
export const API_VERIFICAR_CUENTA = `${API_BASE}/verificar-cuenta`;
export const API_REENVIAR_CODIGO  = `${API_BASE}/reenviar-codigo`;

// Inicio de sesión (CU-02)
export const API_LOGIN        = `${API_BASE}/login`;
export const API_LOGIN_GOOGLE = `${API_BASE}/login/google`;
export const API_SESION       = `${API_BASE}/sesion`;

// Cerrar sesión (CU-06)
export const API_LOGOUT       = `${API_BASE}/logout`;
export const API_LOGOUT_TODOS = `${API_BASE}/logout/todos`;

// Recuperar contraseña (CU-03)
export const API_RECUPERAR_CONTRASENA   = `${API_BASE}/recuperar-contrasena`;
export const API_RESTABLECER_CONTRASENA = `${API_BASE}/restablecer-contrasena`;

// Cuenta del cliente (menú de usuario del panel cliente)
export const API_CUENTA_PERFIL     = `${API_BASE}/cuenta/perfil`;
export const API_CUENTA_CONTRASENA = `${API_BASE}/cuenta/contrasena`;
export const API_CUENTA_FOTO       = `${API_BASE}/cuenta/foto`;

// Turnos del cliente logueado (reservar, ver los suyos, horarios libres)
export const API_MIS_TURNOS        = `${API_BASE}/mis-turnos`;
export const API_DISPONIBILIDAD    = `${API_BASE}/mis-turnos/disponibilidad`;

// Registro con Google
export const API_REGISTRO_GOOGLE_VERIFICAR = `${API_BASE}/registro/google/verificar`;
export const API_REGISTRO_GOOGLE           = `${API_BASE}/registro/google`;

// Client ID de OAuth 2.0 (Google Cloud Console). Debe ser el mismo valor
// que la variable GOOGLE_CLIENT_ID del backend.
//export const GOOGLE_CLIENT_ID="27447655907-70iq8bc8382fc5tnctjh7n04mdnnr37l.apps.googleusercontent.com"
export const GOOGLE_CLIENT_ID="562581695923-mhrne6rbf3bkja43rks7a61qv5jp7985.apps.googleusercontent.com"

