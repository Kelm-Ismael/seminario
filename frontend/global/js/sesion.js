// Manejo de la sesión del cliente en el navegador (CU-02 Iniciar sesión).
// El backend devuelve { token, expira_en, cliente }; se guarda en localStorage
// para que siga activa aunque se cierre la pestaña, hasta que venza el token.

const CLAVE_SESION = "sesionCliente";

export function guardarSesion({ token, expira_en, cliente }) {
    localStorage.setItem(CLAVE_SESION, JSON.stringify({ token, expira_en, cliente }));
}

// Devuelve la sesión guardada o null si no hay o ya venció
export function obtenerSesion() {
    try {
        const sesion = JSON.parse(localStorage.getItem(CLAVE_SESION));
        if (!sesion?.token || !sesion?.expira_en) return null;

        if (new Date(sesion.expira_en) <= new Date()) {
            cerrarSesion();
            return null;
        }
        return sesion;
    } catch {
        return null;
    }
}

export function cerrarSesion() {
    localStorage.removeItem(CLAVE_SESION);
}

// Cabecera para llamar a rutas protegidas del backend:
// fetch(url, { headers: { ...cabeceraAutorizacion() } })
export function cabeceraAutorizacion() {
    const sesion = obtenerSesion();
    return sesion ? { Authorization: `Bearer ${sesion.token}` } : {};
}
