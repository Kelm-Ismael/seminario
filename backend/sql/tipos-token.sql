BEGIN;

CREATE TABLE IF NOT EXISTS tipos_token (
    id_tipo_token  SMALLINT    PRIMARY KEY,
    nombre         VARCHAR(20) NOT NULL UNIQUE
);
INSERT INTO tipos_token (id_tipo_token, nombre) VALUES
    (1, 'activacion'), (2, 'recuperacion')
ON CONFLICT (id_tipo_token) DO NOTHING;

ALTER TABLE tokens_verificacion
    ADD COLUMN IF NOT EXISTS id_tipo_token SMALLINT NOT NULL DEFAULT 1;

ALTER TABLE tokens_verificacion
    DROP CONSTRAINT IF EXISTS fk_tokens_tipo_token,
    ADD CONSTRAINT fk_tokens_tipo_token
        FOREIGN KEY (id_tipo_token) REFERENCES tipos_token (id_tipo_token);

CREATE INDEX IF NOT EXISTS ix_tokens_usuario_tipo ON tokens_verificacion (usuario_id, id_tipo_token);

ALTER TABLE tipos_token ENABLE ROW LEVEL SECURITY;

COMMIT;

-- ============================================================================
--  BKSOFT — Sistema Web Peluquería & Barbería
--  BASE DE DATOS POR CASOS DE USO (acumulativa)
--  Motor: PostgreSQL (Supabase o local)
--
--  Contiene SOLO lo que piden los casos de uso hechos hasta ahora:
--    CU-01 Registrarse
--    CU-02 Iniciar sesión
--    CU-03 Recuperar contraseña
--    CU-04 Modificar perfil (foto de perfil)
--
--  Ejecutar una sola vez sobre una base VACÍA, de arriba hacia abajo.
--
--  CÓMO SEGUIR: cada caso de uso nuevo se agrega como una sección más al final
--  (antes de "ÍNDICES"), con el mismo formato:
--      -- CU-0X <nombre>: qué agrega y para qué regla de negocio
--  Si un caso de uso cambia una tabla existente, se agrega la columna dentro
--  de la tabla y se marca con el comentario "-- CU-0X".
-- ============================================================================

BEGIN;

-- ============================================================================
-- CU-01 REGISTRARSE
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Catálogo de estados de la cuenta (CU-02: pedido del profesor, los estados
-- se guardan como número). Ids fijos: el backend los busca por nombre.
-- ----------------------------------------------------------------------------
CREATE TABLE estados_cuenta (
    id_estado_cuenta  SMALLINT    PRIMARY KEY,
    nombre            VARCHAR(20) NOT NULL UNIQUE
);
INSERT INTO estados_cuenta (id_estado_cuenta, nombre) VALUES
    (1, 'pendiente'), (2, 'activo'), (3, 'inactivo'), (4, 'bloqueado');

-- ----------------------------------------------------------------------------
-- Catálogo de estados del código de verificación (CU-02, mismo criterio)
-- ----------------------------------------------------------------------------
CREATE TABLE estados_token (
    id_estado_token  SMALLINT    PRIMARY KEY,
    nombre           VARCHAR(20) NOT NULL UNIQUE
);
INSERT INTO estados_token (id_estado_token, nombre) VALUES
    (1, 'activo'), (2, 'expirado'), (3, 'utilizado');

-- ----------------------------------------------------------------------------
-- CU-03 Catálogo de tipos de código: para qué sirve cada código de 6 dígitos
-- ----------------------------------------------------------------------------
CREATE TABLE tipos_token (
    id_tipo_token  SMALLINT    PRIMARY KEY,
    nombre         VARCHAR(20) NOT NULL UNIQUE
);
INSERT INTO tipos_token (id_tipo_token, nombre) VALUES
    (1, 'activacion'), (2, 'recuperacion');

-- ----------------------------------------------------------------------------
-- USUARIOS: datos de acceso a la cuenta (base de todos los roles)
-- ----------------------------------------------------------------------------
CREATE TABLE usuarios (
    id_usuario                 INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email                      VARCHAR(100) NOT NULL UNIQUE,
    password_hash              VARCHAR(255),                 -- NULL en cuentas creadas con Google
    fecha_registro             TIMESTAMP    NOT NULL DEFAULT NOW(),
    id_estado_cuenta           SMALLINT     NOT NULL DEFAULT 1,       -- 1 = pendiente
    intentos_fallidos          INT          NOT NULL DEFAULT 0,       -- CU-02 RN4
    bloqueado_hasta            TIMESTAMP    NULL,                     -- CU-02 RN4
    ultima_actividad           TIMESTAMP    NOT NULL DEFAULT NOW(),   -- CU-02 RN5
    aviso_inactividad_enviado  TIMESTAMP    NULL,                     -- CU-02 RN5

    CONSTRAINT fk_usuarios_estado_cuenta
        FOREIGN KEY (id_estado_cuenta) REFERENCES estados_cuenta (id_estado_cuenta),
    CONSTRAINT ck_usuarios_intentos
        CHECK (intentos_fallidos >= 0)
);

-- ----------------------------------------------------------------------------
-- CLIENTES: especialización de usuarios (1 a 1). id_cliente ES el id_usuario.
-- ----------------------------------------------------------------------------
CREATE TABLE clientes (
    id_cliente        INT          PRIMARY KEY,
    nombre            VARCHAR(100) NOT NULL,
    apellido          VARCHAR(100) NOT NULL,
    fecha_nacimiento  DATE         NOT NULL,                  -- mayor de 18 (se valida en el backend)
    celular           VARCHAR(20)  NOT NULL,
    id_google_sso     VARCHAR(100) UNIQUE,                    -- solo en registro con Google
    foto_perfil       TEXT,                                   -- CU-04 (imagen como data URL)

    CONSTRAINT fk_clientes_usuario
        FOREIGN KEY (id_cliente) REFERENCES usuarios (id_usuario) ON DELETE CASCADE,
    CONSTRAINT ck_clientes_celular
        CHECK (celular ~ '^\+[0-9]{8,19}$'),                  -- "+" + código de país + número
    CONSTRAINT ck_clientes_fecha_nacimiento
        CHECK (fecha_nacimiento > DATE '1900-01-01')
);

-- ----------------------------------------------------------------------------
-- TOKENS_VERIFICACION: códigos de 6 dígitos (activar cuenta y recuperar contraseña)
-- ----------------------------------------------------------------------------
CREATE TABLE tokens_verificacion (
    id_token           INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id         INT         NOT NULL,
    token_validacion   VARCHAR(64) NOT NULL,                  -- código de 6 dígitos
    token_expira       TIMESTAMP   NOT NULL,                  -- 24 h (activación) / 15 min (recuperación)
    id_estado_token    SMALLINT    NOT NULL DEFAULT 1,        -- 1 = activo
    intentos_fallidos  INT         NOT NULL DEFAULT 0,
    creado_en          TIMESTAMP   NOT NULL DEFAULT NOW(),
    id_tipo_token      SMALLINT    NOT NULL DEFAULT 1,        -- CU-03 (1 = activacion, 2 = recuperacion)

    CONSTRAINT fk_tokens_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id_usuario) ON DELETE CASCADE,
    CONSTRAINT fk_tokens_estado_token
        FOREIGN KEY (id_estado_token) REFERENCES estados_token (id_estado_token),
    CONSTRAINT fk_tokens_tipo_token                           -- CU-03
        FOREIGN KEY (id_tipo_token) REFERENCES tipos_token (id_tipo_token),
    CONSTRAINT ck_tokens_intentos
        CHECK (intentos_fallidos BETWEEN 0 AND 5),            -- máximo 5 intentos
    CONSTRAINT ck_tokens_vencimiento
        CHECK (token_expira > creado_en)
);

-- ----------------------------------------------------------------------------
-- ACEPTACIONES_TERMINOS: constancia de Términos y Política de Privacidad
-- ----------------------------------------------------------------------------
CREATE TABLE aceptaciones_terminos (
    id_aceptacion     INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id        INT         NOT NULL,
    fecha_hora        TIMESTAMP   NOT NULL DEFAULT NOW(),
    version_terminos  VARCHAR(20) NOT NULL,
    version_politica  VARCHAR(20) NOT NULL,

    CONSTRAINT fk_aceptaciones_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id_usuario) ON DELETE CASCADE,
    CONSTRAINT uq_aceptaciones_version
        UNIQUE (usuario_id, version_terminos, version_politica)
);

-- ----------------------------------------------------------------------------
-- LOG_AUDITORIA: un registro por cada evento del cliente
--   CU-01: registro, verificación de la cuenta
--   CU-02: inicio_sesion, inicio_sesion_fallido, bloqueo_temporal_login,
--          aviso_inactividad, bloqueo_por_inactividad, reactivacion_cuenta
-- ----------------------------------------------------------------------------
CREATE TABLE log_auditoria (
    id_log        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cliente_id    INT          NOT NULL,
    evento        VARCHAR(100) NOT NULL,
    fecha_evento  TIMESTAMP    NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_log_cliente
        FOREIGN KEY (cliente_id) REFERENCES clientes (id_cliente) ON DELETE CASCADE
);

-- ============================================================================
-- CU-02 INICIAR SESIÓN
--   Tablas: estados_cuenta, estados_token (arriba).
--   Columnas en usuarios: intentos_fallidos, bloqueado_hasta (RN4),
--                         ultima_actividad, aviso_inactividad_enviado (RN5).
--   Función: reactivar_cuenta (RN5).
-- ============================================================================

-- Reactiva una cuenta Inactiva o Bloqueada a pedido del cliente.
-- Uso: SELECT reactivar_cuenta('cliente@correo.com');   → TRUE si la reactivó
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

-- ============================================================================
-- CU-03 RECUPERAR CONTRASEÑA
--   Tabla tipos_token y columna tokens_verificacion.id_tipo_token (arriba).
--   El código de recuperación vence a los 15 minutos (RN2) y admite 5 intentos (RN3).
-- ============================================================================

-- ============================================================================
-- CU-04 MODIFICAR PERFIL
--   Columna en clientes: foto_perfil (arriba).
-- ============================================================================

-- ============================================================================
-- (Acá van los próximos casos de uso: CU-05, CU-06, ...)
-- ============================================================================

-- ============================================================================
-- ÍNDICES
-- ============================================================================
CREATE INDEX ix_usuarios_estado_cuenta     ON usuarios (id_estado_cuenta);
CREATE INDEX ix_usuarios_ultima_actividad  ON usuarios (ultima_actividad);
CREATE INDEX ix_tokens_usuario             ON tokens_verificacion (usuario_id);
CREATE INDEX ix_tokens_estado_token        ON tokens_verificacion (id_estado_token);
CREATE INDEX ix_tokens_usuario_tipo        ON tokens_verificacion (usuario_id, id_tipo_token);   -- CU-03
CREATE INDEX ix_aceptaciones_usuario       ON aceptaciones_terminos (usuario_id);
CREATE INDEX ix_log_cliente                ON log_auditoria (cliente_id);

-- ============================================================================
-- SEGURIDAD PARA SUPABASE (en una base local no afecta)
-- ============================================================================
ALTER TABLE estados_cuenta        ENABLE ROW LEVEL SECURITY;
ALTER TABLE estados_token         ENABLE ROW LEVEL SECURITY;
ALTER TABLE tipos_token           ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios              ENABLE ROW LEVEL SECURITY;
ALTER TABLE clientes              ENABLE ROW LEVEL SECURITY;
ALTER TABLE tokens_verificacion   ENABLE ROW LEVEL SECURITY;
ALTER TABLE aceptaciones_terminos ENABLE ROW LEVEL SECURITY;
ALTER TABLE log_auditoria         ENABLE ROW LEVEL SECURITY;

COMMIT;


-- ============================================================================
--  REINICIAR (borra todo lo de este script). Descomentá, ejecutá, y después
--  ejecutá el script completo de nuevo.
-- ============================================================================
/*
DROP TABLE IF EXISTS log_auditoria, aceptaciones_terminos, tokens_verificacion,
    clientes, usuarios, tipos_token, estados_token, estados_cuenta CASCADE;
DROP FUNCTION IF EXISTS reactivar_cuenta CASCADE;
*/