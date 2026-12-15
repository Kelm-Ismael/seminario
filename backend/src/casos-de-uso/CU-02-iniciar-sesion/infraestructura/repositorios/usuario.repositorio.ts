import { pool } from "../../../../configuracion/db.ts";
import { MESES_INACTIVIDAD } from "../../../../configuracion/env.ts";
import { idEstadoCuenta, columnaEstadoCuenta } from "../../../../configuracion/catalogos.ts";
import type { Usuario } from "../../dominio/usuario.entidad.ts";

// El tiempo que falta del bloqueo se calcula en la base con NOW(), así no
// importa si el servidor de Node y la base están en distinta zona horaria.
// Lo mismo con la inactividad (RN5): se compara con NOW() en la base.
const COLUMNAS = `*, ${columnaEstadoCuenta()},
  GREATEST(0, CEIL(EXTRACT(EPOCH FROM (bloqueado_hasta - NOW()))))::int AS segundos_bloqueo,
  (ultima_actividad < NOW() - make_interval(months => ${MESES_INACTIVIDAD})) AS inactiva_por_tiempo`;

// Busca un usuario por email sin distinguir mayúsculas/minúsculas
export const buscarUsuarioPorEmail = async (email: string) => {
  const result = await pool.query<Usuario>(
    `SELECT ${COLUMNAS} FROM usuarios WHERE LOWER(email) = LOWER($1)`,
    [email]
  );

  return result.rows[0];
};

export const buscarUsuarioPorId = async (id_usuario: number) => {
  const result = await pool.query<Usuario>(
    `SELECT ${COLUMNAS} FROM usuarios WHERE id_usuario = $1`,
    [id_usuario]
  );

  return result.rows[0];
};

// RN4: suma un intento fallido. Si llega al máximo, bloquea por unos minutos
// y vuelve el contador a 0. Devuelve el usuario actualizado.
export const registrarIntentoFallido = async (
  id_usuario: number,
  maximoIntentos: number,
  minutosBloqueo: number
) => {
  const result = await pool.query<Usuario>(
    `
    UPDATE usuarios
    SET intentos_fallidos = CASE
          WHEN intentos_fallidos + 1 >= $2 THEN 0
          ELSE intentos_fallidos + 1
        END,
        bloqueado_hasta = CASE
          WHEN intentos_fallidos + 1 >= $2 THEN NOW() + make_interval(mins => $3::int)
          ELSE bloqueado_hasta
        END
    WHERE id_usuario = $1
    RETURNING ${COLUMNAS}
    `,
    [id_usuario, maximoIntentos, minutosBloqueo]
  );

  return result.rows[0];
};

// Login correcto: se limpian los intentos y el bloqueo temporal, y se registra
// la actividad (RN5: vuelve a contar el plazo de inactividad desde hoy).
export const registrarInicioSesionExitoso = async (id_usuario: number) => {
  await pool.query(
    `UPDATE usuarios
     SET intentos_fallidos = 0, bloqueado_hasta = NULL,
         ultima_actividad = NOW(), aviso_inactividad_enviado = NULL
     WHERE id_usuario = $1`,
    [id_usuario]
  );
};

// RN5: la cuenta superó el plazo sin actividad → pasa a Inactivo
export const marcarInactivaPorInactividad = async (id_usuario: number) => {
  await pool.query(
    `UPDATE usuarios SET id_estado_cuenta = ${idEstadoCuenta("inactivo")}
     WHERE id_usuario = $1 AND id_estado_cuenta = ${idEstadoCuenta("activo")}`,
    [id_usuario]
  );
};

// RN5: uso del panel con la sesión abierta. Se escribe como mucho una vez por día.
export const registrarActividadDiaria = async (id_usuario: number) => {
  await pool.query(
    `UPDATE usuarios
     SET ultima_actividad = NOW(), aviso_inactividad_enviado = NULL
     WHERE id_usuario = $1 AND id_estado_cuenta = ${idEstadoCuenta("activo")}
       AND ultima_actividad < NOW() - INTERVAL '1 day'`,
    [id_usuario]
  );
};
