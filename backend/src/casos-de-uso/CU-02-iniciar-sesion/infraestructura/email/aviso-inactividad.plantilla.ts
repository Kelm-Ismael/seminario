// Email que se manda DIAS_AVISO_INACTIVIDAD días antes del bloqueo por inactividad (CU-02 RN5)
const escapar = (texto: string) =>
  texto.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const asuntoAvisoInactividad = "Tu cuenta se va a bloquear por inactividad - David Martinez Estilista";

export const htmlAvisoInactividad = (nombre: string, fechaBloqueo: Date, meses: number, urlLogin: string) => {
  const fecha = fechaBloqueo.toLocaleDateString("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires", weekday: "long", day: "numeric", month: "long", year: "numeric"
  });
  return `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;color:#1e2a27;">
    <h2 style="color:#b88a2a;margin-bottom:4px;">Te extrañamos, ${escapar(nombre)} ✂️</h2>
    <p>Hace un tiempo que no ingresás a tu cuenta. Por seguridad, las cuentas que pasan
       <strong>${meses} meses</strong> sin actividad se bloquean.</p>
    <p>Si no ingresás antes del <strong>${escapar(fecha)}</strong>, tu cuenta quedará bloqueada y
       vas a tener que escribirnos para reactivarla.</p>
    <p style="margin:24px 0;">
      <a href="${escapar(urlLogin)}" style="background:#b88a2a;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:bold;">
        Iniciar sesión
      </a>
    </p>
    <p style="color:#777;font-size:13px;">Con solo iniciar sesión tu cuenta sigue activa.</p>
    <p style="color:#777;font-size:13px;">David Martinez Estilista</p>
  </div>`;
};
