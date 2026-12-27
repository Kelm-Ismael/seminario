# Compartido

Lo que usan varios casos de uso. Si algo lo usa un solo caso de uso, va dentro de su carpeta.

- `catalogos.ts` — estados de cuenta y de código (tablas estados_cuenta y estados_token).
- `sesion/` — token de sesión, middleware `verificarSesion` (rutas que exigen estar logueado; desde el CU-06 revisa en la base que la sesión no se haya cerrado) y `sesiones.repositorio.ts` (versión de sesión: cerrar todas las sesiones de un usuario)
  y registro de la actividad diaria (RN5 del CU-02).
- `email/` — envío de correos (Brevo o Gmail).
- `whatsapp/` — envío de mensajes por WhatsApp (Twilio).
