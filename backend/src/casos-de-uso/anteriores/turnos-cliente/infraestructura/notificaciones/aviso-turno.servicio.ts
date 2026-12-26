// Aviso de turno reservado: email + WhatsApp.
// Se llama DESPUÉS de responder al front: si falla un envío, el turno igual queda
// reservado (solo se informa en consola / logs de Render).
import type { DetalleTurnoNotificacion } from "../../dominio/turno-cliente.entidad.ts";
import { ZONA_NOMBRE } from "../validacion/turno.validaciones.ts";
import { enviarCorreo } from "../../../../../compartido/email/correo.servicio.ts";
// Se reutiliza el cliente de Twilio que ya existe en el módulo de turnos
import { enviarWhatsApp } from "../../../../../compartido/whatsapp/whatsapp.servicio.ts";

const NEGOCIO = "David Martinez Estilista";
const DIRECCION = "López y Planes 3072, Posadas";

const escapar = (texto: string) =>
  texto.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const formatear = (fecha: string | Date) => {
  const f = new Date(fecha);
  const dia = f.toLocaleDateString("es-AR", { timeZone: ZONA_NOMBRE, weekday: "long", day: "numeric", month: "long" });
  const hora = f.toLocaleTimeString("es-AR", { timeZone: ZONA_NOMBRE, hour: "2-digit", minute: "2-digit", hour12: false });
  return { dia: dia.charAt(0).toUpperCase() + dia.slice(1), hora };
};

const formatoPrecio = (precio: string) => `$${Math.round(Number(precio)).toLocaleString("es-AR")}`;

export const htmlCorreo = (t: DetalleTurnoNotificacion) => {
  const { dia, hora } = formatear(t.fecha);
  const fila = (etiqueta: string, valor: string) => `
    <tr>
      <td style="padding:8px 0;color:#777;">${etiqueta}</td>
      <td style="padding:8px 0;text-align:right;font-weight:bold;color:#1e2a27;">${escapar(valor)}</td>
    </tr>`;

  return `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;color:#1e2a27;">
    <h2 style="color:#b88a2a;margin-bottom:4px;">¡Tu turno está reservado!</h2>
    <p>Hola ${escapar(t.cliente_nombre)}, estos son los datos de tu turno:</p>
    <table style="width:100%;border-collapse:collapse;border-top:1px solid #e3d8c3;border-bottom:1px solid #e3d8c3;">
      ${fila("Servicio", t.servicio_nombre)}
      ${fila("Profesional", t.empleado_nombre)}
      ${fila("Fecha", dia)}
      ${fila("Hora", `${hora} hs`)}
      ${fila("Duración", `${t.duracion} min`)}
      ${fila("Precio", formatoPrecio(t.precio))}
    </table>
    <p style="margin-top:16px;">📍 ${escapar(DIRECCION)}</p>
    <p style="color:#777;font-size:13px;">Podés ver tus turnos en tu panel, en la sección <strong>Mis turnos</strong>.
      Si no podés venir, avisanos con tiempo (hasta 3 horas antes).</p>
    <p style="color:#777;font-size:13px;">${escapar(NEGOCIO)}</p>
  </div>`;
};

export const textoWhatsApp = (t: DetalleTurnoNotificacion) => {
  const { dia, hora } = formatear(t.fecha);
  return [
    `¡Hola ${t.cliente_nombre}! ✂️ Tu turno quedó reservado.`,
    ``,
    `• Servicio: ${t.servicio_nombre}`,
    `• Profesional: ${t.empleado_nombre}`,
    `• Fecha: ${dia}`,
    `• Hora: ${hora} hs`,
    `• Precio: ${formatoPrecio(t.precio)}`,
    ``,
    `📍 ${DIRECCION}`,
    `Si no podés venir, avisanos con tiempo. ¡Te esperamos! 💈`
  ].join("\n");
};

export const avisarTurnoReservado = async (turno: DetalleTurnoNotificacion) => {
  const envios: Promise<unknown>[] = [];

  if (turno.cliente_email) {
    envios.push(
      enviarCorreo(turno.cliente_email, `Turno reservado - ${NEGOCIO}`, htmlCorreo(turno))
        .then((enviado) => {
          if (enviado) console.log(`🟢 Email de turno ${turno.id_turnos} enviado a ${turno.cliente_email}`);
        })
        .catch((error) => console.error(`🔴 No se pudo enviar el email del turno ${turno.id_turnos}:`, error))
    );
  }

  if (turno.cliente_celular) {
    // enviarWhatsApp ya captura sus propios errores
    envios.push(enviarWhatsApp(turno.cliente_celular, textoWhatsApp(turno)));
  }

  await Promise.all(envios);
};
