import { randomInt } from "crypto";
import bcrypt from "bcryptjs";
import { REGLAS_RECUPERACION } from "../../dominio/codigo-recuperacion.entidad.ts";

const SALT_ROUNDS = 10;

export const generarCodigo = (): string => randomInt(0, 1_000_000).toString().padStart(6, "0");

export const calcularVencimiento = (desde = new Date()): Date =>
  new Date(desde.getTime() + REGLAS_RECUPERACION.MINUTOS_VALIDEZ * 60 * 1000);

export const encriptarPassword = (password: string) => bcrypt.hash(password, SALT_ROUNDS);

export const verificarPassword = (password: string, hash: string) => bcrypt.compare(password, hash);
