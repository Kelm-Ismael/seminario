
// import { transporter } from "./nodemailer.transporte.ts";

// // Envía el mail de verificación de cuenta con el código de 6 dígitos.
// export const enviarCorreoVerificacion = async (
//   destinatario: string,
//   codigo: string
// ): Promise<void> => {
//   await transporter.sendMail({
//     from: process.env.EMAIL_USER,
//     to: destinatario,
//     subject: "Confirmá tu cuenta - Peluquería&Barbería",
//     html: `
//       <p>¡Gracias por registrarte!</p>
//       <p>Tu código de verificación es:</p>
//       <p style="font-size: 28px; font-weight: bold; letter-spacing: 4px;">${codigo}</p>
//       <p>Ingresalo en la pantalla de confirmación para activar tu cuenta (válido por 24 horas).</p>
//       <p>Si no fuiste vos quien se registró, podés ignorar este mensaje.</p>
//     `,
//   });
// };


import { transporter } from "./nodemailer.transporte.ts";

// Envía el mail de verificación de cuenta con el código de 6 dígitos.
// En Render (plan gratis) el SMTP está bloqueado, así que si existe
// BREVO_API_KEY se envía por la API HTTPS de Brevo; si no, por Gmail (SMTP).
export const enviarCorreoVerificacion = async (
  destinatario: string,
  codigo: string
): Promise<void> => {
  const asunto = "Confirmá tu cuenta - Peluquería&Barbería";
  const html = `
      <p>¡Gracias por registrarte!</p>
      <p>Tu código de verificación es:</p>
      <p style="font-size: 28px; font-weight: bold; letter-spacing: 4px;">${codigo}</p>
      <p>Ingresalo en la pantalla de confirmación para activar tu cuenta (válido por 24 horas).</p>
      <p>Si no fuiste vos quien se registró, podés ignorar este mensaje.</p>
    `;

  const claveBrevo = process.env.BREVO_API_KEY;

  if (claveBrevo) {
    const respuesta = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": claveBrevo,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: "David Martinez Estilista", email: process.env.EMAIL_USER },
        to: [{ email: destinatario }],
        subject: asunto,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(15000), // si Brevo no responde en 15 s, corta con error
    });

    if (!respuesta.ok) {
      throw new Error(`Brevo respondió ${respuesta.status}: ${await respuesta.text()}`);
    }
    return;
  }

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: destinatario,
    subject: asunto,
    html,
  });
};