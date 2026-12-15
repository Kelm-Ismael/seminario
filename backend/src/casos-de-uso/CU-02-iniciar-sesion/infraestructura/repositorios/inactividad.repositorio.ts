// Consultas del proceso diario de inactividad (CU-02 RN5). Solo cuentas de clientes.
import { pool } from "../../../../configuracion/db.ts";
import { idEstadoCuenta } from "../../../../configuracion/catalogos.ts";

export interface CuentaPorVencer {
  id_usuario: number;
  email: string;
  nombre: string;
  fecha_bloqueo: Date;
}

// Clientes activos a los que les faltan "dias" o menos para quedar inactivos y todavía no se avisó
export const buscarCuentasParaAvisar = async (meses: number, dias: number) => {
  const r = await pool.query<CuentaPorVencer>(
    `
    SELECT u.id_usuario, u.email, c.nombre,
           u.ultima_actividad + make_interval(months => $1::int) AS fecha_bloqueo
    FROM usuarios u
    JOIN clientes c ON c.id_cliente = u.id_usuario
    WHERE u.id_estado_cuenta = ${idEstadoCuenta("activo")}
      AND u.aviso_inactividad_enviado IS NULL
      AND u.ultima_actividad + make_interval(months => $1::int) - make_interval(days => $2::int) <= NOW()
      AND u.ultima_actividad + make_interval(months => $1::int) > NOW()
    ORDER BY u.ultima_actividad
    LIMIT 300
    `,
    [meses, dias]
  );
  return r.rows;
};

export const marcarAvisoEnviado = async (id_usuario: number) => {
  await pool.query(`UPDATE usuarios SET aviso_inactividad_enviado = NOW() WHERE id_usuario = $1`, [id_usuario]);
};

// Pasa a Inactivo a los clientes activos que superaron el plazo. Devuelve sus id.
export const marcarVencidasComoInactivas = async (meses: number) => {
  const r = await pool.query<{ id_usuario: number }>(
    `
    UPDATE usuarios u
    SET id_estado_cuenta = ${idEstadoCuenta("inactivo")}
    FROM clientes c
    WHERE c.id_cliente = u.id_usuario
      AND u.id_estado_cuenta = ${idEstadoCuenta("activo")}
      AND u.ultima_actividad < NOW() - make_interval(months => $1::int)
    RETURNING u.id_usuario
    `,
    [meses]
  );
  return r.rows.map((f) => f.id_usuario);
};
