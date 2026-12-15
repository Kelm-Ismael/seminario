import { pool } from "../../../../configuracion/db.ts";
import { idEstadoCuenta, columnaEstadoCuenta, type EstadoCuenta } from "../../../../configuracion/catalogos.ts";
import { Usuario } from "../../dominio/usuario.entidad.ts";

// Función  para crear un usuario
export const crearUsuario = async (
  email: string,
  passwordHash: string | null,
  estadoCuenta: EstadoCuenta
) => {
  const result = await pool.query<Usuario>(
    `
    INSERT INTO usuarios (email, password_hash, id_estado_cuenta)
    VALUES ($1, $2, ${idEstadoCuenta(estadoCuenta)})
    RETURNING *, ${columnaEstadoCuenta()}
    `,
    [email, passwordHash]
  );

  return result.rows[0];
};

// Busca un usuario por email (Que NO est repetido)
export const buscarUsuarioPorEmail = async (email: string) => {
  const result = await pool.query<Usuario>(
    `SELECT *, ${columnaEstadoCuenta()} FROM usuarios WHERE email = $1`,
    [email]
  );

  return result.rows[0];
};

// Activa la cuenta (pendiente -> activo) cuando el código de verificación es correcto
export const activarUsuario = async (id_usuario: number) => {
  const result = await pool.query<Usuario>(
    `
    UPDATE usuarios
    SET id_estado_cuenta = ${idEstadoCuenta("activo")}
    WHERE id_usuario = $1
    RETURNING *, ${columnaEstadoCuenta()}
    `,
    [id_usuario]
  );

  return result.rows[0];
};