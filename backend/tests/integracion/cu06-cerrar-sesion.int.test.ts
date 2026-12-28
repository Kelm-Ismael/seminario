// CU-06 Cerrar sesión — TEST DE INTEGRACIÓN (HTTP → middleware de sesión → caso de uso → PostgreSQL).
// Ejecutar:  TEST_DATABASE_URL=postgresql://postgres:CLAVE@localhost:5432/bksoft npm run test:integracion
import request from "supertest";
import bcrypt from "bcryptjs";
import { app } from "../../src/app.ts";
import { pool } from "../../src/configuracion/db.ts";
import { verificarTokenSesion } from "../../src/compartido/sesion/token-sesion.util.ts";
import { depurarSesionesRevocadasCasoDeUso } from "../../src/casos-de-uso/CU-06-cerrar-sesion/aplicacion/depurar-sesiones-revocadas.ts";

const describeConBase = process.env.TEST_DATABASE_URL ? describe : describe.skip;
const EMAIL = `ana.cu06.${Date.now()}@prueba.local`;
const CLAVE = "Clave1234";

describeConBase("CU-06 Cerrar sesión (integración con PostgreSQL)", () => {
  let id = 0;
  const login = async () => (await request(app).post("/login").send({ email: EMAIL, password: CLAVE })).body.token as string;
  const con = (t: string) => ({ Authorization: `Bearer ${t}` });
  const eventos = async () => (await pool.query(`SELECT evento FROM log_auditoria WHERE cliente_id = $1`, [id])).rows.map((e) => e.evento);

  beforeAll(async () => {
    const { rows } = await pool.query(
      `INSERT INTO usuarios (email, password_hash, id_estado_cuenta) VALUES ($1, $2, 2) RETURNING id_usuario`,
      [EMAIL, bcrypt.hashSync(CLAVE, 4)]
    );
    id = rows[0].id_usuario;
    await pool.query(`INSERT INTO clientes (id_cliente, nombre, apellido, fecha_nacimiento, celular) VALUES ($1, 'Ana', 'Paz', '1990-05-05', $2)`,
      [id, `+549379${String(id).padStart(7, "0")}`]);
  });
  afterAll(async () => {
    await pool.query(`DELETE FROM usuarios WHERE id_usuario = $1`, [id]);
    await pool.end();
  });

  test("1. Sin sesión → 401 en /logout y /logout/todos (RN1)", async () => {
    expect((await request(app).post("/logout")).status).toBe(401);
    expect((await request(app).post("/logout/todos")).status).toBe(401);
  });

  test("2. Flujo normal: 200, el token queda cerrado hasta que vence y se audita (RN2, RN7)", async () => {
    const token = await login();
    expect((await request(app).get("/sesion").set(con(token))).status).toBe(200);

    const r = await request(app).post("/logout").set(con(token));
    expect(r.status).toBe(200);

    const { jti, exp } = verificarTokenSesion(token)!;
    const { rows } = await pool.query(`SELECT id_cliente, EXTRACT(EPOCH FROM expira_en::timestamptz)::bigint AS exp FROM sesiones_revocadas WHERE id_sesion_revocada = $1`, [jti]);
    expect(rows[0].id_cliente).toBe(id);
    expect(Math.abs(Number(rows[0].exp) - exp)).toBeLessThanOrEqual(1);
    expect(await eventos()).toContain("cierre_sesion");
  });

  test("3. El token cerrado ya no sirve en ninguna ruta protegida, aunque no haya vencido (RN2, RN3)", async () => {
    const token = await login();
    await request(app).post("/logout").set(con(token));
    for (const [metodo, ruta] of [["get", "/sesion"], ["get", "/cuenta/perfil"], ["get", "/mis-turnos"], ["put", "/cuenta/contrasena"], ["post", "/logout"]] as const) {
      const r = await (request(app) as any)[metodo](ruta).set(con(token));
      expect([ruta, r.status, r.body.codigo]).toEqual([ruta, 401, "SESION_INVALIDA"]);
    }
  });

  test("4. Cerrar sesión en un dispositivo no cierra la de otro", async () => {
    const celular = await login();
    const compu = await login();
    await request(app).post("/logout").set(con(compu));
    expect((await request(app).get("/sesion").set(con(celular))).status).toBe(200);
  });

  test("5. FA2: cerrar en todos los dispositivos invalida todas las sesiones y se audita (RN4, RN7)", async () => {
    const celular = await login();
    const compu = await login();
    const antes = (await pool.query(`SELECT version_sesion FROM usuarios WHERE id_usuario = $1`, [id])).rows[0].version_sesion;

    expect((await request(app).post("/logout/todos").set(con(compu))).status).toBe(200);
    expect((await request(app).get("/sesion").set(con(celular))).status).toBe(401);
    expect((await request(app).get("/sesion").set(con(compu))).status).toBe(401);
    const despues = (await pool.query(`SELECT version_sesion FROM usuarios WHERE id_usuario = $1`, [id])).rows[0].version_sesion;
    expect(despues).toBe(antes + 1);
    expect(await eventos()).toContain("cierre_sesion_todos");
  });

  test("6. Después de cerrar en todos los dispositivos se puede volver a iniciar sesión", async () => {
    const token = await login();
    expect((await request(app).get("/cuenta/perfil").set(con(token))).status).toBe(200);
  });

  test("7. Si la cuenta deja de estar activa, la sesión abierta se corta (RN5)", async () => {
    const token = await login();
    await pool.query(`UPDATE usuarios SET id_estado_cuenta = 4 WHERE id_usuario = $1`, [id]);
    expect((await request(app).get("/sesion").set(con(token))).status).toBe(401);
    await pool.query(`UPDATE usuarios SET id_estado_cuenta = 2 WHERE id_usuario = $1`, [id]);
  });

  test("8. El proceso diario borra los tokens cerrados vencidos y deja los vigentes (RN6)", async () => {
    await pool.query(
      `INSERT INTO sesiones_revocadas (id_sesion_revocada, id_cliente, expira_en) VALUES ('vencido-${id}', $1, NOW() - interval '1 hour'), ('vigente-${id}', $1, NOW() + interval '1 hour')`,
      [id]
    );
    const r = await depurarSesionesRevocadasCasoDeUso();
    expect(r.borradas).toBeGreaterThanOrEqual(1);
    const { rows } = await pool.query(`SELECT id_sesion_revocada FROM sesiones_revocadas WHERE id_cliente = $1 AND id_sesion_revocada LIKE '%-${id}'`, [id]);
    expect(rows.map((f) => f.id_sesion_revocada)).toEqual([`vigente-${id}`]);
  });
});

if (!process.env.TEST_DATABASE_URL) test.skip("Test de integración salteado: falta TEST_DATABASE_URL", () => {});
