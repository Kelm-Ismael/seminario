// Emails del CU-03 Recuperar contraseña
const escapar = (texto: string) =>
  texto.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const saludo = (nombre: string): string => (nombre ? `Hola, ${escapar(nombre)}` : "Hola");

const marco = (titulo: string, cuerpo: string) => `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;color:#1e2a27;">
    <h2 style="color:#b88a2a;margin-bottom:4px;">${titulo}</h2>
    ${cuerpo}
    <p style="color:#777;font-size:13px;">David Martinez Estilista</p>
  </div>`;

const boton = (texto: string, url: string) => `
    <p style="margin:24px 0;">
      <a href="${escapar(url)}" style="background:#b88a2a;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:bold;">${texto}</a>
    </p>`;

export const asuntoCodigo = "Código para recuperar tu contraseña - David Martinez Estilista";
export const htmlCodigo = (nombre: string, codigo: string, minutos: number) => marco(
  saludo(nombre),
  `<p>Recibimos un pedido para restablecer la contraseña de tu cuenta. Tu código es:</p>
    <p style="font-size:32px;font-weight:bold;letter-spacing:8px;margin:20px 0;">${codigo}</p>
    <p>Vence en <strong>${minutos} minutos</strong> y se puede usar una sola vez.</p>
    <p style="color:#777;font-size:13px;">Si no lo pediste vos, ignorá este correo: tu contraseña no cambia.</p>`
);

export const asuntoCuentaGoogle = "Tu cuenta usa Google - David Martinez Estilista";
export const htmlCuentaGoogle = (nombre: string, urlLogin: string) => marco(
  saludo(nombre),
  `<p>Pediste recuperar tu contraseña, pero tu cuenta fue creada con <strong>Google</strong> y no tiene una contraseña propia.</p>
    <p>Para ingresar, usá el botón <strong>"Continuar con Google"</strong> en la pantalla de inicio de sesión.</p>
    ${boton("Ir a iniciar sesión", urlLogin)}`
);

export const asuntoCuentaPendiente = "Primero activá tu cuenta - David Martinez Estilista";
export const htmlCuentaPendiente = (nombre: string, urlActivar: string) => marco(
  saludo(nombre),
  `<p>Pediste recuperar tu contraseña, pero tu cuenta todavía <strong>no está activada</strong>.</p>
    <p>Activala con el código que te mandamos al registrarte (o pedí uno nuevo desde la pantalla de activación).</p>
    ${boton("Activar mi cuenta", urlActivar)}`
);

export const asuntoCuentaNoDisponible = "No pudimos recuperar tu contraseña - David Martinez Estilista";
export const htmlCuentaNoDisponible = (nombre: string, urlWhatsapp: string) => marco(
  saludo(nombre),
  `<p>Pediste recuperar tu contraseña, pero tu cuenta está <strong>bloqueada o dada de baja</strong>.</p>
    <p>Escribinos por WhatsApp y te ayudamos a reactivarla.</p>
    ${boton("Escribir por WhatsApp", urlWhatsapp)}`
);

export const asuntoAvisoCambio = "Tu contraseña fue cambiada - David Martinez Estilista";
export const htmlAvisoCambio = (nombre: string, urlWhatsapp: string) => {
  const fecha = new Date().toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" });
  return marco(
    saludo(nombre),
    `<p>La contraseña de tu cuenta se cambió el <strong>${escapar(fecha)}</strong>.</p>
    <p>Si fuiste vos, no tenés que hacer nada.</p>
    <p>Si <strong>no</strong> fuiste vos, avisanos enseguida:</p>
    ${boton("Escribir por WhatsApp", urlWhatsapp)}`
  );
};
