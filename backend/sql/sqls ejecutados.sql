-- ============================================================================
--  BKSOFT — CU-02 RN5: bloqueo de cuentas por inactividad
--  Se corre sobre la base actual. Conserva todos los datos.
--  Se puede correr más de una vez sin romper nada.
--
--  · ultima_actividad: último inicio de sesión o uso del panel.
--    A las cuentas que ya existen se les pone la fecha de hoy, para que
--    nadie quede bloqueado de golpe al aplicar este cambio.
--  · aviso_inactividad_enviado: cuándo se le avisó por email que su cuenta
--    se va a bloquear (evita mandar el aviso dos veces).
--  · reactivar_cuenta(email): la usa el administrador cuando el cliente
--    escribe a la peluquería para pedir el desbloqueo.
-- ============================================================================

BEGIN;

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS ultima_actividad TIMESTAMP NOT NULL DEFAULT NOW();
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS aviso_inactividad_enviado TIMESTAMP NULL;

CREATE INDEX IF NOT EXISTS ix_usuarios_ultima_actividad ON usuarios (ultima_actividad);

-- Reactivar una cuenta Inactiva (o Bloqueada) a pedido del cliente.
-- Uso en el SQL Editor de Supabase:   SELECT reactivar_cuenta('cliente@correo.com');
-- Devuelve TRUE si encontró la cuenta y la reactivó.
CREATE OR REPLACE FUNCTION reactivar_cuenta(p_email VARCHAR)
RETURNS BOOLEAN AS $$
DECLARE
    v_id INT;
BEGIN
    UPDATE usuarios
    SET estado_cuenta = 'activo',
        ultima_actividad = NOW(),
        aviso_inactividad_enviado = NULL,
        intentos_fallidos = 0,
        bloqueado_hasta = NULL
    WHERE LOWER(email) = LOWER(p_email)
      AND estado_cuenta IN ('inactivo', 'bloqueado')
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
