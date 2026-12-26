// CU-02 RN5 — Tarea del proceso diario:
// 1) Avisa por email a los clientes que están por quedar inactivos.
// 2) Pasa a Inactivo a los que ya superaron el plazo sin actividad.
// Si el proceso no corre algún día, el login igual bloquea a tiempo (reglas-sesion.ts).
import { DIAS_AVISO_INACTIVIDAD, MESES_INACTIVIDAD } from "../../../configuracion/env.ts";
import {
  buscarCuentasParaAvisar,
  marcarAvisoEnviado,
  marcarVencidasComoInactivas
} from "../infraestructura/repositorios/inactividad.repositorio.ts";
import { registrarEventoAuditoria } from "../infraestructura/repositorios/log-auditoria.repositorio.ts";
import { enviarCorreo } from "../../../compartido/email/correo.servicio.ts";
import { asuntoAvisoInactividad, htmlAvisoInactividad } from "../infraestructura/email/aviso-inactividad.plantilla.ts";

const URL_LOGIN = (process.env.FRONTEND_URL || "https://seminario-yito.onrender.com").replace(/\/$/, "")
  + "/casos-de-uso/cu02-iniciar-sesion/login/login.html";

export const controlarInactividadCasoDeUso = async () => {
  let avisados = 0;
  let sinEnviar = 0;

  const porVencer = await buscarCuentasParaAvisar(MESES_INACTIVIDAD, DIAS_AVISO_INACTIVIDAD);
  for (const cuenta of porVencer) {
    try {
      const enviado = await enviarCorreo(
        cuenta.email,
        asuntoAvisoInactividad,
        htmlAvisoInactividad(cuenta.nombre, new Date(cuenta.fecha_bloqueo), MESES_INACTIVIDAD, URL_LOGIN)
      );
      if (!enviado) {
        sinEnviar++;
        continue;     // email sin configurar: se vuelve a intentar mañana
      }
      await marcarAvisoEnviado(cuenta.id_usuario);
      await registrarEventoAuditoria(cuenta.id_usuario, "aviso_inactividad");
      avisados++;
    } catch (error) {
      sinEnviar++;
      console.error(`🔴 No se pudo avisar la inactividad a ${cuenta.email}:`, error);
    }
  }

  const inactivadas = await marcarVencidasComoInactivas(MESES_INACTIVIDAD);
  for (const id of inactivadas) {
    await registrarEventoAuditoria(id, "bloqueo_por_inactividad");
  }

  return { avisados, sin_enviar: sinEnviar, inactivadas: inactivadas.length };
};
