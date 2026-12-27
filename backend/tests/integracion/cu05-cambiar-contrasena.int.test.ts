// CU-05 Cambiar contraseña — TEST DE INTEGRACIÓN (HTTP → sesión → caso de uso → repositorios → PostgreSQL).
// Ejecutar:  TEST_DATABASE_URL=postgresql://postgres:CLAVE@localhost:5432/bksoft npm run test:integracion
import request from "supertest";
import bcrypt from "bcryptjs";
import { app } from "../../src/app.ts";
import { pool } from "../../src/configuracion/db.ts";
import { generarTokenSesion } from "../../src/compartido/sesion/token-sesion.util.ts";

const describeConBase = process.env.TEST_DATABASE_URL ? describe : describe.skip;
const SUF = Date.now();
const EMAIL = `ana.cu05.${SUF}@prueba.local`;
const GOOGLE = `google.cu05.${SUF}@prueba.local`;
const ACTUAL = "Clave1234";
const NUEVA = "Nueva5678";

const crear = async (email: string, password: string | null) => {
  const { rows } = await pool.query(
    `INSERT INTO usuarios (email, password_hash, id_estado_cuenta) VALUES ($1, $2, 2) RETURNING id_usuario`,
    [email, password ? bcrypt.hashSync(password, 4) : null]
  );
  const id = rows[0].id_usuario;
  await pool.query(`INSERT INTO clientes (id_cliente, nombre, apellido, fecha_nacimiento, celular) VALUES ($1, 'Ana', 'Paz', '1990-05-05', $2)`,
    [id, `+549379${String(id).padStart(7, "0")}`]);
  return id;
};

describeConBase("CU-05 Cambiar contraseña (integración con PostgreSQL)", () => {
  let id = 0, idGoogle = 0, token = "", tokenAnterior = "", otroDispositivo = "";
  const cambiar = (actual: string, nueva: string, t = token) =>
    request(app).put("/cuenta/contrasena").set({ Authorization: `Bearer ${t}` }).send({ actual, nueva });
  const login = (password: string) => request(app).post("/login").send({ email: EMAIL, password });

  beforeAll(async () => {
    id = await crear(EMAIL, ACTUAL);
    idGoogle = await crear(GOOGLE, null);
    token = (await login(ACTUAL)).body.token;
  });
  afterAll(async () => {
    await pool.query(`DELETE FROM usuarios WHERE id_usuario = ANY($1)`, [[id, idGoogle]]);
    await pool.end();
  });

  test("1. Sin sesión → 401 (RN1)", async () => {
    expect((await request(app).put("/cuenta/contrasena").send({ actual: ACTUAL, nueva: NUEVA })).status).toBe(401);
  });

  test("2. Contraseña actual incorrecta → 400 CONTRASENA_ACTUAL_INCORRECTA y la base no cambia (RN2)", async () => {
    const r = await cambiar("Otra1234", NUEVA);
    expect([r.status, r.body.codigo]).toEqual([400, "CONTRASENA_ACTUAL_INCORRECTA"]);
    expect((await login(ACTUAL)).status).toBe(200);
    token = (await login(ACTUAL)).body.token;
  });

  test("3. Contraseña nueva débil → 400 CONTRASENA_DEBIL (RN3)", async () => {
    expect((await cambiar(ACTUAL, "debil")).body.codigo).toBe("CONTRASENA_DEBIL");
  });

  test("4. Nueva igual a la actual → 400 MISMA_CONTRASENA (RN4)", async () => {
    expect((await cambiar(ACTUAL, ACTUAL)).body.codigo).toBe("MISMA_CONTRASENA");
  });

  test("5. Flujo normal: 200, guarda el hash nuevo, reinicia el bloqueo del login y audita (RN3, RN6, RN7)", async () => {
    await pool.query(`UPDATE usuarios SET intentos_fallidos = 3, bloqueado_hasta = NOW() - interval '1 minute' WHERE id_usuario = $1`, [id]);
    otroDispositivo = (await login(ACTUAL)).body.token;
    const r = await cambiar(ACTUAL, NUEVA);
    expect(r.status).toBe(200);
    expect(r.body.token).toBeDefined();
    tokenAnterior = token;
    token = r.body.token;
    const { rows } = await pool.query(`SELECT password_hash, intentos_fallidos, bloqueado_hasta FROM usuarios WHERE id_usuario = $1`, [id]);
    expect(rows[0].password_hash).not.toBe(NUEVA);
    expect(bcrypt.compareSync(NUEVA, rows[0].password_hash)).toBe(true);
    expect([rows[0].intentos_fallidos, rows[0].bloqueado_hasta]).toEqual([0, null]);
    const ev = await pool.query(`SELECT evento FROM log_auditoria WHERE cliente_id = $1`, [id]);
    expect(ev.rows.map((e) => e.evento)).toContain("cambio_contrasena");
  });

  test("6. Después del cambio: entra con la nueva y no con la anterior (CU-02)", async () => {
    expect((await login(ACTUAL)).status).toBe(401);
    expect((await login(NUEVA)).status).toBe(200);
  });

  test("7. Esta sesión sigue con el token nuevo; las de otros dispositivos se cierran (RN8, CU-06 RN9)", async () => {
    const perfil = (t: string) => request(app).get("/cuenta/perfil").set({ Authorization: `Bearer ${t}` });
    expect((await perfil(token)).status).toBe(200);
    expect((await perfil(tokenAnterior)).status).toBe(401);
    expect((await perfil(otroDispositivo)).status).toBe(401);
  });

  test("8. Cuenta creada con Google → 400 SIN_CONTRASENA_LOCAL y sigue sin contraseña (RN5)", async () => {
    const tokenGoogle = generarTokenSesion(idGoogle, GOOGLE).token;
    const r = await cambiar("cualquiera", NUEVA, tokenGoogle);
    expect([r.status, r.body.codigo]).toEqual([400, "SIN_CONTRASENA_LOCAL"]);
    const { rows } = await pool.query(`SELECT password_hash FROM usuarios WHERE id_usuario = $1`, [idGoogle]);
    expect(rows[0].password_hash).toBeNull();
  });
});

if (!process.env.TEST_DATABASE_URL) test.skip("Test de integración salteado: falta TEST_DATABASE_URL", () => {});
