// Token de sesión con formato JWT (HS256) firmado con el módulo `crypto` de Node.
// No hace falta instalar `jsonwebtoken`: el front lo guarda y lo manda en
// cada pedido como "Authorization: Bearer <token>".
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { SESION_SECRETO, SESION_HORAS } from "../../configuracion/env.ts";
import type { ContenidoToken } from "./sesion.tipos.ts";

const aBase64Url = (texto: string | Buffer) => Buffer.from(texto).toString("base64url");

const firmar = (datos: string) =>
  createHmac("sha256", obtenerSecreto()).update(datos).digest("base64url");

const obtenerSecreto = () => {
  if (!SESION_SECRETO) {
    throw new Error("Falta la variable SESION_SECRETO en el .env");
  }
  return SESION_SECRETO;
};

// version = usuarios.version_sesion en el momento del login (CU-06 RN4)
export const generarTokenSesion = (id_cliente: number, email: string, version = 0) => {
  const ahora = Math.floor(Date.now() / 1000);
  const contenido: ContenidoToken = {
    id_cliente,
    email,
    rol: "cliente",
    jti: randomUUID(),
    ver: version,
    iat: ahora,
    exp: ahora + SESION_HORAS * 60 * 60
  };

  const cabecera = aBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const cuerpo = aBase64Url(JSON.stringify(contenido));
  const firma = firmar(`${cabecera}.${cuerpo}`);

  return {
    token: `${cabecera}.${cuerpo}.${firma}`,
    expiraEn: new Date(contenido.exp * 1000)
  };
};

// Devuelve el contenido si el token es válido y no venció; si no, null.
// Solo revisa la firma y el vencimiento; si fue cerrado (CU-06) lo revisa verificarSesion contra la base.
export const verificarTokenSesion = (token: string): ContenidoToken | null => {
  const partes = token.split(".");
  if (partes.length !== 3) return null;
  const [cabecera, cuerpo, firma] = partes as [string, string, string];

  const esperada = Buffer.from(firmar(`${cabecera}.${cuerpo}`));
  const recibida = Buffer.from(firma);
  if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) {
    return null;
  }

  try {
    const contenido = JSON.parse(Buffer.from(cuerpo, "base64url").toString("utf8")) as ContenidoToken;
    if (!contenido.exp || contenido.exp < Math.floor(Date.now() / 1000)) return null;
    // Tokens viejos (anteriores al CU-06) no traen jti ni versión: se rechazan
    if (typeof contenido.jti !== "string" || !contenido.jti || typeof contenido.ver !== "number") return null;
    return contenido;
  } catch {
    return null;
  }
};
