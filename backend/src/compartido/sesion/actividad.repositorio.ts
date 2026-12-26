// RN5 (CU-02): usar el panel con la sesión abierta cuenta como actividad.
// Se escribe como mucho una vez por día para no cargar la base en cada pedido.
import { pool } from "../../configuracion/db.ts";
import { idEstadoCuenta } from "../catalogos.ts";

export const registrarActividadDiaria = async (id_usuario: number) => {
  await pool.query(
    `UPDATE usuarios
     SET ultima_actividad = NOW(), aviso_inactividad_enviado = NULL
     WHERE id_usuario = $1 AND id_estado_cuenta = ${idEstadoCuenta("activo")}
       AND ultima_actividad < NOW() - INTERVAL '1 day'`,
    [id_usuario]
  );
};
