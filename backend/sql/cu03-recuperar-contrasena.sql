-- =====================================================================
-- CU-03 Recuperar contraseña
-- Los códigos de recuperación se guardan en la misma tabla que los de
-- activación (tokens_verificacion), diferenciados por un catálogo de tipos:
--
--   tipos_token (id_tipo_token PK, nombre)  ← tokens_verificacion.id_tipo_token
--     1 = activacion   (CU-01 Activar cuenta)
--     2 = recuperacion (CU-03 Recuperar contraseña)
--
-- Se ejecuta UNA sola vez (Supabase y base local), después de cu02-catalogos-estados.sql.
-- No pierde datos: los códigos que ya existen quedan como "activacion".
-- =====================================================================
BEGIN;

CREATE TABLE IF NOT EXISTS tipos_token (
    id_tipo_token  SMALLINT    PRIMARY KEY,
    nombre         VARCHAR(20) NOT NULL UNIQUE
);
INSERT INTO tipos_token (id_tipo_token, nombre) VALUES
    (1, 'activacion'), (2, 'recuperacion')
ON CONFLICT (id_tipo_token) DO NOTHING;

ALTER TABLE tokens_verificacion
    ADD COLUMN IF NOT EXISTS id_tipo_token SMALLINT NOT NULL DEFAULT 1;   -- 1 = activacion

ALTER TABLE tokens_verificacion
    DROP CONSTRAINT IF EXISTS fk_tokens_tipo_token,
    ADD CONSTRAINT fk_tokens_tipo_token
        FOREIGN KEY (id_tipo_token) REFERENCES tipos_token (id_tipo_token);

CREATE INDEX IF NOT EXISTS ix_tokens_usuario_tipo ON tokens_verificacion (usuario_id, id_tipo_token);

ALTER TABLE tipos_token ENABLE ROW LEVEL SECURITY;   -- Supabase (en local no afecta)

COMMIT;

-- Consulta de control:
-- SELECT t.id_token, u.email, tt.nombre AS tipo, e.nombre AS estado, t.token_expira
-- FROM tokens_verificacion t
-- JOIN usuarios u ON u.id_usuario = t.usuario_id
-- JOIN tipos_token tt USING (id_tipo_token)
-- JOIN estados_token e USING (id_estado_token)
-- ORDER BY t.id_token DESC;
