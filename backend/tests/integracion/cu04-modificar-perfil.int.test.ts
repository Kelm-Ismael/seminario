// CU-04 Modificar perfil — TEST DE INTEGRACIÓN (HTTP → rutas → caso de uso → repositorios → PostgreSQL).
// Inicia sesión de verdad con el CU-02 y usa ese token para los endpoints del CU-04.
// Ejecutar:  TEST_DATABASE_URL=postgresql://postgres:CLAVE@localhost:5432/bksoft npm run test:integracion
import request from "supertest";
import bcrypt from "bcryptjs";
import { app } from "../../src/app.ts";
import { pool } from "../../src/configuracion/db.ts";

const describeConBase = process.env.TEST_DATABASE_URL ? describe : describe.skip;
const EMAIL = `ana.cu04.${Date.now()}@prueba.local`;
const CLAVE = "Clave1234";
const FOTO = "data:image/jpeg;base64," + "A".repeat(400);

describeConBase("CU-04 Modificar perfil (integración con PostgreSQL)", () => {
  let id = 0;
  let token = "";
  const auth = () => ({ Authorization: `Bearer ${token}` });
  const eventos = async () =>
    (await pool.query(`SELECT evento FROM log_auditoria WHERE cliente_id = $1 ORDER BY id_log`, [id])).rows.map((r) => r.evento);
  const fila = async () =>
    (await pool.query(`SELECT nombre, apellido, celular, foto_perfil FROM clientes WHERE id_cliente = $1`, [id])).rows[0];

  beforeAll(async () => {
    const { rows } = await pool.query(
      `INSERT INTO usuarios (email, password_hash, id_estado_cuenta) VALUES ($1, $2, 2) RETURNING id_usuario`,
      [EMAIL, bcrypt.hashSync(CLAVE, 4)]
    );
    id = rows[0].id_usuario;
    await pool.query(
      `INSERT INTO clientes (id_cliente, nombre, apellido, fecha_nacimiento, celular) VALUES ($1, 'Ana', 'Paz', '1990-05-05', '+5493794123456')`,
      [id]
    );
    const login = await request(app).post("/login").send({ email: EMAIL, password: CLAVE });
    token = login.body.token;
  });

  afterAll(async () => {
    await pool.query(`DELETE FROM usuarios WHERE id_usuario = $1`, [id]);
    await pool.end();
  });

  test("1. Sin sesión → 401 (RN1)", async () => {
    expect((await request(app).get("/cuenta/perfil")).status).toBe(401);
    expect((await request(app).put("/cuenta/perfil").send({ nombre: "X" })).status).toBe(401);
  });

  test("2. Consultar perfil → 200 con los datos de la base", async () => {
    const r = await request(app).get("/cuenta/perfil").set(auth());
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ nombre: "Ana", apellido: "Paz", email: EMAIL, celular: "+5493794123456", fecha_nacimiento: "1990-05-05" });
  });

  test("3. Modificar datos → 200, se guardan normalizados y se audita (RN6)", async () => {
    const r = await request(app).put("/cuenta/perfil").set(auth())
      .send({ nombre: "  María   José ", apellido: "Gómez", celular: "+54 9 3794 999888" });
    expect(r.status).toBe(200);
    expect(r.body.cambio).toBe(true);
    expect(await fila()).toMatchObject({ nombre: "María José", apellido: "Gómez", celular: "+5493794999888" });
    expect(await eventos()).toContain("modificacion_datos_personales");
  });

  test("4. Mismos datos otra vez → 200 sin cambios y sin nueva auditoría (RN7)", async () => {
    const antes = (await eventos()).length;
    const r = await request(app).put("/cuenta/perfil").set(auth()).send({ nombre: "María José", apellido: "Gómez", celular: "+5493794999888" });
    expect(r.body.cambio).toBe(false);
    expect((await eventos()).length).toBe(antes);
  });

  test("5. Celular inválido → 400 CELULAR_INVALIDO y la base no cambia (RN3)", async () => {
    const r = await request(app).put("/cuenta/perfil").set(auth()).send({ nombre: "Otro", apellido: "Gómez", celular: "3794" });
    expect([r.status, r.body.codigo]).toEqual([400, "CELULAR_INVALIDO"]);
    expect((await fila()).nombre).toBe("María José");
  });

  test("6. Nombre con números → 400 NOMBRE_INVALIDO (RN2)", async () => {
    const r = await request(app).put("/cuenta/perfil").set(auth()).send({ nombre: "Ana2", apellido: "Gómez", celular: "+5493794999888" });
    expect(r.body.codigo).toBe("NOMBRE_INVALIDO");
  });

  test("7. El email y la fecha de nacimiento no se modifican aunque se manden (RN4)", async () => {
    await request(app).put("/cuenta/perfil").set(auth())
      .send({ nombre: "Ana", apellido: "Gómez", celular: "+5493794999888", email: "otro@x.com", fecha_nacimiento: "2010-01-01" });
    const { rows } = await pool.query(
      `SELECT u.email, TO_CHAR(c.fecha_nacimiento, 'YYYY-MM-DD') AS f FROM usuarios u JOIN clientes c ON c.id_cliente = u.id_usuario WHERE u.id_usuario = $1`, [id]);
    expect(rows[0]).toEqual({ email: EMAIL, f: "1990-05-05" });
  });

  test("8. Cambiar foto → 200, se guarda y se audita (RN5)", async () => {
    const r = await request(app).put("/cuenta/foto").set(auth()).send({ foto: FOTO });
    expect(r.status).toBe(200);
    expect((await fila()).foto_perfil).toBe(FOTO);
    expect(await eventos()).toContain("cambio_foto_perfil");
  });

  test("9. Foto con formato inválido → 400 FOTO_INVALIDA y queda la anterior (RN5)", async () => {
    const r = await request(app).put("/cuenta/foto").set(auth()).send({ foto: "data:image/gif;base64,AAAA" });
    expect([r.status, r.body.codigo]).toEqual([400, "FOTO_INVALIDA"]);
    expect((await fila()).foto_perfil).toBe(FOTO);
  });

  test("10. Quitar foto → 200, queda en NULL y se audita", async () => {
    const r = await request(app).delete("/cuenta/foto").set(auth());
    expect(r.status).toBe(200);
    expect((await fila()).foto_perfil).toBeNull();
    expect(await eventos()).toContain("eliminacion_foto_perfil");
  });
});

if (!process.env.TEST_DATABASE_URL) test.skip("Test de integración salteado: falta TEST_DATABASE_URL", () => {});
