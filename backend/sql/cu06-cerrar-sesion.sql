-- ============================================================================
-- CU-06 Cerrar sesión — migración (correr UNA vez en Supabase, SQL Editor)
--  - usuarios.version_sesion: al subirla se cierran todas las sesiones del usuario
--    (cerrar en todos los dispositivos, cambiar y recuperar contraseña).
--  - sesiones_revocadas: tokens cerrados con "Cerrar sesión" hasta que vencen.
-- Se puede correr más de una vez sin error.
-- ============================================================================
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS version_sesion INT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS sesiones_revocadas (
    id_sesion_revocada  VARCHAR(36)  PRIMARY KEY,         -- identificador del token (jti)
    id_cliente          INT          NOT NULL,
    expira_en           TIMESTAMP    NOT NULL,            -- vencimiento del token
    revocada_en         TIMESTAMP    NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_sesion_revocada_cliente
        FOREIGN KEY (id_cliente) REFERENCES clientes (id_cliente) ON DELETE CASCADE
);

-- Si la tabla se creó con la versión anterior (columna jti), se renombra
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_name = 'sesiones_revocadas' AND column_name = 'jti') THEN
        ALTER TABLE sesiones_revocadas RENAME COLUMN jti TO id_sesion_revocada;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS ix_sesiones_revocadas_expira ON sesiones_revocadas (expira_en);
ALTER TABLE sesiones_revocadas ENABLE ROW LEVEL SECURITY;

-- Verificación
SELECT column_name FROM information_schema.columns WHERE table_name = 'usuarios' AND column_name = 'version_sesion';
SELECT COUNT(*) AS sesiones_revocadas FROM sesiones_revocadas;
