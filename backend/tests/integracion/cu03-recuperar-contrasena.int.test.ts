// CU-03 Recuperar contraseña — TEST DE INTEGRACIÓN.
// A diferencia de la prueba unitaria, acá NO se simulan los repositorios: la petición HTTP pasa por
// rutas → controlador → caso de uso → repositorios → PostgreSQL real, y se revisa lo que quedó en la base.
// Lo único simulado es el envío de emails (servicio externo): así se puede leer el código enviado.
//
// Ejecutar (con una base LOCAL que ya tenga bksoft-casos-de-uso.sql):
//   TEST_DATABASE_URL=postgresql://postgres:CLAVE@localhost:5432/bksoft npm run test:integracion
// Crea sus propios usuarios de prueba y los borra al terminar.
import request from "supertest";
import bcrypt from "bcryptjs";
import { app } from "../../src/app.ts";
import { generarTokenSesion } from "../../src/compartido/sesion/token-sesion.util.ts";
import { pool } from "../../src/configuracion/db.ts";
import * as correo from "../../src/compartido/email/correo.servicio.ts";

jest.mock("../../src/compartido/email/correo.servicio.ts");
const email = jest.mocked(correo);

const hayBase = Boolean(process.env.TEST_DATABASE_URL);
const describeConBase = hayBase ? describe : describe.skip;

const SUFIJO = Date.now();
const ANA = `ana.cu03.${SUFIJO}@prueba.local`;
const GOOGLE = `google.cu03.${SUFIJO}@prueba.local`;
const ANTERIOR = "Clave1234";
const NUEVA = "Nueva5678";

// Crea usuario + cliente activos directamente en la base
const crearCliente = async (correoUsuario: string, password: string | null) => {
  const hash = password ? bcrypt.hashSync(password, 4) : null;
  const { rows } = await pool.query<{ id_usuario: number }>(
    `INSERT INTO usuarios (email, password_hash, id_estado_cuenta, intentos_fallidos, bloqueado_hasta)
     VALUES ($1, $2, 2, 3, NOW() + interval '10 minutes') RETURNING id_usuario`,
    [correoUsuario, hash]
  );
  const id = rows[0]!.id_usuario;
  await pool.query(
    `INSERT INTO clientes (id_cliente, nombre, apellido, fecha_nacimiento, celular)
     VALUES ($1, 'Prueba', 'Integracion', '1990-01-01', $2)`,
    [id, `+549379${String(id).padStart(7, "0")}`]
  );
  return id;
};

const codigos = (id: number) =>
  pool.query<{ id_token: number; token_validacion: string; estado: string; intentos_fallidos: number; minutos: number }>(
    `SELECT t.id_token, t.token_validacion, e.nombre AS estado, t.intentos_fallidos,
            EXTRACT(EPOCH FROM (t.token_expira - t.creado_en)) / 60 AS minutos
     FROM tokens_verificacion t
     JOIN estados_token e USING (id_estado_token)
     JOIN tipos_token tt USING (id_tipo_token)
     WHERE t.usuario_id = $1 AND tt.nombre = 'recuperacion'
     ORDER BY t.id_token`,
    [id]
  ).then((r) => r.rows);

const ultimoCodigo = <T>(filas: T[]) => filas[filas.length - 1]!;

// El código que "llegó" en el último email
const codigoDelEmail = () => {
  const html = email.enviarCorreo.mock.lastCall![2];
  return /(\d{6})/.exec(html)![1]!;
};

// Simula que pasó 1 minuto (RN4) para poder pedir otro código
const pasarUnMinuto = (id: number) =>
  pool.query(
    `UPDATE tokens_verificacion SET creado_en = creado_en - interval '2 minutes',
            token_expira = token_expira - interval '2 minutes' WHERE usuario_id = $1`,
    [id]
  );

const solicitar = (correoUsuario: string) => request(app).post("/recuperar-contrasena").send({ email: correoUsuario });
const restablecer = (codigo: string, nueva = NUEVA) =>
  request(app).post("/restablecer-contrasena").send({ email: ANA, codigo, nueva });

describeConBase("CU-03 Recuperar contraseña (integración con PostgreSQL)", () => {
  let idAna = 0;
  let idGoogle = 0;

  beforeAll(async () => {
    idAna = await crearCliente(ANA, ANTERIOR);
    idGoogle = await crearCliente(GOOGLE, null);
  });

  beforeEach(() => {
    email.enviarCorreo.mockResolvedValue(true);
  });

  afterAll(async () => {
    // ON DELETE CASCADE borra clientes, tokens y auditoría de estos usuarios
    await pool.query(`DELETE FROM usuarios WHERE id_usuario = ANY($1)`, [[idAna, idGoogle]]);
    await pool.end();
  });

  test("1. Email con formato inválido → 400 EMAIL_INVALIDO", async () => {
    const r = await solicitar("no-es-un-email");
    expect(r.status).toBe(400);
    expect(r.body.codigo).toBe("EMAIL_INVALIDO");
  });

  test("2. Email no registrado → 200 con el mensaje genérico y sin email (RN1)", async () => {
    const r = await solicitar(`nadie.${SUFIJO}@prueba.local`);
    expect(r.status).toBe(200);
    expect(r.body.mensaje).toMatch(/Si el email está registrado/);
    expect(email.enviarCorreo).not.toHaveBeenCalled();
  });

  test("3. Cuenta activa → guarda un código de recuperación de 15 minutos y lo manda por email (RN2)", async () => {
    const r = await solicitar(ANA.toUpperCase());
    expect(r.status).toBe(200);

    const filas = await codigos(idAna);
    expect(filas).toHaveLength(1);
    expect(filas[0]!.estado).toBe("activo");
    expect(Math.round(Number(filas[0]!.minutos))).toBe(15);
    expect(codigoDelEmail()).toBe(filas[0]!.token_validacion);
  });

  test("4. Pedir otro antes de 60 segundos no genera un código nuevo (RN4)", async () => {
    await solicitar(ANA);
    expect(await codigos(idAna)).toHaveLength(1);
    expect(email.enviarCorreo).not.toHaveBeenCalled();
  });

  test("5. Código incorrecto → 400 CODIGO_INVALIDO y suma un intento en la base (RN3)", async () => {
    const r = await restablecer("000000");
    expect(r.status).toBe(400);
    expect(r.body.codigo).toBe("CODIGO_INVALIDO");
    expect((await codigos(idAna))[0]!.intentos_fallidos).toBe(1);
  });

  test("6. Misma contraseña que la anterior → 400 MISMA_CONTRASENA y el código sigue activo (RN8)", async () => {
    const [fila] = await codigos(idAna);
    const r = await restablecer(fila!.token_validacion, ANTERIOR);
    expect(r.body.codigo).toBe("MISMA_CONTRASENA");
    expect((await codigos(idAna))[0]!.estado).toBe("activo");
  });

  test("7. Pedir un código nuevo anula el anterior (RN5)", async () => {
    await pasarUnMinuto(idAna);
    await solicitar(ANA);
    const filas = await codigos(idAna);
    expect(filas.map((f) => f.estado)).toEqual(["expirado", "activo"]);
  });

  test("8. Flujo normal: cambia la contraseña, gasta el código, limpia el bloqueo, audita, avisa y cierra las sesiones (RN5, RN7, CU-06 RN8)", async () => {
    const codigo = ultimoCodigo(await codigos(idAna)).token_validacion;   // el que llegó por email en la prueba 7
    // Una sesión abierta antes de recuperar la contraseña (por ejemplo, en un celular perdido)
    const sesionPrevia = { Authorization: `Bearer ${generarTokenSesion(idAna, ANA, 0).token}` };
    expect((await request(app).get("/sesion").set(sesionPrevia)).status).toBe(200);

    const r = await restablecer(codigo);
    expect(r.status).toBe(200);
    // CU-06 RN8: al recuperar la contraseña se cierran todas las sesiones
    expect((await request(app).get("/sesion").set(sesionPrevia)).status).toBe(401);

    const { rows } = await pool.query(
      `SELECT password_hash, intentos_fallidos, bloqueado_hasta FROM usuarios WHERE id_usuario = $1`, [idAna]
    );
    expect(bcrypt.compareSync(NUEVA, rows[0].password_hash)).toBe(true);
    expect(rows[0].intentos_fallidos).toBe(0);
    expect(rows[0].bloqueado_hasta).toBeNull();
    expect(ultimoCodigo(await codigos(idAna)).estado).toBe("utilizado");

    const auditoria = await pool.query(`SELECT evento FROM log_auditoria WHERE cliente_id = $1 ORDER BY id_log`, [idAna]);
    expect(auditoria.rows.map((a) => a.evento)).toContain("recuperacion_contrasena");
    expect(email.enviarCorreo.mock.calls[0]![1]).toMatch(/contraseña fue cambiada/);

    // Usar el mismo código otra vez ya no sirve
    expect((await restablecer(codigo, "Otra56789")).body.codigo).toBe("CODIGO_INVALIDO");
  });

  test("9. Con la contraseña nueva se puede iniciar sesión (CU-02); con la anterior no", async () => {
    expect((await request(app).post("/login").send({ email: ANA, password: ANTERIOR })).status).toBe(401);
    const r = await request(app).post("/login").send({ email: ANA, password: NUEVA });
    expect(r.status).toBe(200);
    expect(r.body.token).toBeDefined();
  });

  test("10. Código vencido → 400 CODIGO_VENCIDO y queda expirado (RN2)", async () => {
    await pasarUnMinuto(idAna);
    await solicitar(ANA);
    await pool.query(
      `UPDATE tokens_verificacion SET token_expira = creado_en + interval '1 second'
       WHERE usuario_id = $1 AND id_estado_token = 1`, [idAna]
    );
    await new Promise((listo) => setTimeout(listo, 1100));
    const r = await restablecer(codigoDelEmail(), "Distinta77");
    expect(r.body.codigo).toBe("CODIGO_VENCIDO");
    expect(ultimoCodigo(await codigos(idAna)).estado).toBe("expirado");
  });

  test("11. Al 5.º código incorrecto → 400 INTENTOS_AGOTADOS y el código se anula (RN3)", async () => {
    await pasarUnMinuto(idAna);
    await solicitar(ANA);
    const respuestas = [];
    for (let i = 0; i < 5; i++) respuestas.push((await restablecer("000000", "Distinta77")).body.codigo);
    expect(respuestas).toEqual([
      "CODIGO_INVALIDO", "CODIGO_INVALIDO", "CODIGO_INVALIDO", "CODIGO_INVALIDO", "INTENTOS_AGOTADOS"
    ]);
    const ultimo = ultimoCodigo(await codigos(idAna));
    expect(ultimo.estado).toBe("expirado");
    expect(ultimo.intentos_fallidos).toBe(5);
  });

  test("12. Cuenta creada con Google → no se guarda código y el email le indica entrar con Google (RN6)", async () => {
    const r = await solicitar(GOOGLE);
    expect(r.status).toBe(200);
    expect(await codigos(idGoogle)).toHaveLength(0);
    expect(email.enviarCorreo.mock.calls[0]![1]).toMatch(/Google/);
  });
});

if (!hayBase) {
  test.skip("Test de integración salteado: falta TEST_DATABASE_URL", () => {});
}
