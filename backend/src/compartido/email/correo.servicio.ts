// Servicio de email compartido (CU-02 aviso de inactividad, avisos de turnos, ...).
// Envío de emails (mismo mecanismo que el CU-01):
// si existe BREVO_API_KEY se usa la API HTTPS de Brevo (Render gratis bloquea SMTP);
// si no, Gmail por SMTP con EMAIL_USER / EMAIL_PASS.
import nodemailer from "nodemailer";

let transporteGmail: ReturnType<typeof nodemailer.createTransport> | null = null;

// Devuelve true si se envió y false si el email no está configurado
export const enviarCorreo = async (destinatario: string, asunto: string, html: string): Promise<boolean> => {
  const claveBrevo = process.env.BREVO_API_KEY;

  if (claveBrevo) {
    const respuesta = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": claveBrevo,
        "content-type": "application/json",
        accept: "application/json"
      },
      body: JSON.stringify({
        sender: { name: "David Martinez Estilista", email: process.env.EMAIL_USER },
        to: [{ email: destinatario }],
        subject: asunto,
        htmlContent: html
      }),
      signal: AbortSignal.timeout(15000)
    });

    if (!respuesta.ok) {
      throw new Error(`Brevo respondió ${respuesta.status}: ${await respuesta.text()}`);
    }
    return true;
  }

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn("⚠️ Email no configurado (falta BREVO_API_KEY o EMAIL_USER/EMAIL_PASS):", asunto);
    return false;
  }

  transporteGmail ??= nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
  });

  await transporteGmail.sendMail({ from: process.env.EMAIL_USER, to: destinatario, subject: asunto, html });
  return true;
};
