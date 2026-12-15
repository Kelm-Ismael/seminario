-- =====================================================================
-- CU-02: catálogos de estados (pedido del profesor)
-- Las enumeraciones Estado y EstadoToken pasan a ser tablas de catálogo.
-- usuarios y tokens_verificacion guardan el NÚMERO del estado (FK).
--
--   estados_cuenta (id_estado_cuenta PK, nombre)  ← usuarios.id_estado_cuenta
--   estados_token  (id_estado_token  PK, nombre)  ← tokens_verificacion.id_estado_token
--
-- Se ejecuta UNA sola vez en el SQL Editor de Supabase, después de cu02-inactividad.sql.
-- No pierde datos: copia el estado actual (texto) al número y recién ahí borra la columna vieja.
-- =====================================================================
BEGIN;

-- 1) Tablas de catálogo (ids fijos: el código los busca por nombre)
CREATE TABLE IF NOT EXISTS estados_cuenta (
    id_estado_cuenta SMALLINT PRIMARY KEY,
    nombre           VARCHAR(20) NOT NULL UNIQUE
);
INSERT INTO estados_cuenta (id_estado_cuenta, nombre) VALUES
    (1, 'pendiente'), (2, 'activo'), (3, 'inactivo'), (4, 'bloqueado')
ON CONFLICT (id_estado_cuenta) DO NOTHING;

CREATE TABLE IF NOT EXISTS estados_token (
    id_estado_token SMALLINT PRIMARY KEY,
    nombre          VARCHAR(20) NOT NULL UNIQUE
);
INSERT INTO estados_token (id_estado_token, nombre) VALUES
    (1, 'activo'), (2, 'expirado'), (3, 'utilizado')
ON CONFLICT (id_estado_token) DO NOTHING;

-- 2) usuarios: estado_cuenta (texto) → id_estado_cuenta (número, FK)
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS id_estado_cuenta SMALLINT;

UPDATE usuarios u
SET id_estado_cuenta = e.id_estado_cuenta
FROM estados_cuenta e
WHERE e.nombre = u.estado_cuenta;

ALTER TABLE usuarios
    ALTER COLUMN id_estado_cuenta SET DEFAULT 1,          -- 1 = pendiente
    ALTER COLUMN id_estado_cuenta SET NOT NULL,
    ADD CONSTRAINT fk_usuarios_estado_cuenta
        FOREIGN KEY (id_estado_cuenta) REFERENCES estados_cuenta (id_estado_cuenta);

ALTER TABLE usuarios DROP COLUMN estado_cuenta;          -- también borra su CHECK
CREATE INDEX IF NOT EXISTS ix_usuarios_estado_cuenta ON usuarios (id_estado_cuenta);

-- 3) tokens_verificacion: estado_token (texto) → id_estado_token (número, FK)
ALTER TABLE tokens_verificacion ADD COLUMN IF NOT EXISTS id_estado_token SMALLINT;

UPDATE tokens_verificacion t
SET id_estado_token = e.id_estado_token
FROM estados_token e
WHERE e.nombre = t.estado_token;

ALTER TABLE tokens_verificacion
    ALTER COLUMN id_estado_token SET DEFAULT 1,           -- 1 = activo
    ALTER COLUMN id_estado_token SET NOT NULL,
    ADD CONSTRAINT fk_tokens_estado_token
        FOREIGN KEY (id_estado_token) REFERENCES estados_token (id_estado_token);

ALTER TABLE tokens_verificacion DROP COLUMN estado_token; -- también borra su CHECK
CREATE INDEX IF NOT EXISTS ix_tokens_estado_token ON tokens_verificacion (id_estado_token);

-- 4) reactivar_cuenta (RN5) ahora trabaja con el número del estado
CREATE OR REPLACE FUNCTION reactivar_cuenta(p_email VARCHAR)
RETURNS BOOLEAN AS $$
DECLARE
    v_id INT;
BEGIN
    UPDATE usuarios
    SET id_estado_cuenta = (SELECT id_estado_cuenta FROM estados_cuenta WHERE nombre = 'activo'),
        ultima_actividad = NOW(),
        aviso_inactividad_enviado = NULL,
        intentos_fallidos = 0,
        bloqueado_hasta = NULL
    WHERE LOWER(email) = LOWER(p_email)
      AND id_estado_cuenta IN (SELECT id_estado_cuenta FROM estados_cuenta
                               WHERE nombre IN ('inactivo', 'bloqueado'))
    RETURNING id_usuario INTO v_id;

    IF v_id IS NULL THEN
        RETURN FALSE;
    END IF;

    IF EXISTS (SELECT 1 FROM clientes WHERE id_cliente = v_id) THEN
        INSERT INTO log_auditoria (cliente_id, evento) VALUES (v_id, 'reactivacion_cuenta');
    END IF;
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

COMMIT;

-- Consulta de control (estado con nombre):
-- SELECT u.id_usuario, u.email, u.id_estado_cuenta, e.nombre AS estado
-- FROM usuarios u JOIN estados_cuenta e USING (id_estado_cuenta);
