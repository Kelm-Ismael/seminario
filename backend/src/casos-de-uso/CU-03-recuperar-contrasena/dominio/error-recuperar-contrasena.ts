// Error del CU-03 Recuperar contraseña: trae el código HTTP y un código corto para el front
export type CodigoErrorRecuperarContrasena =
  | "EMAIL_INVALIDO"
  | "DATOS_INVALIDOS"
  | "CONTRASENA_DEBIL"
  | "CODIGO_INVALIDO"
  | "CODIGO_VENCIDO"
  | "INTENTOS_AGOTADOS"
  | "MISMA_CONTRASENA";

export class ErrorRecuperarContrasena extends Error {
  constructor(
    public readonly codigo: CodigoErrorRecuperarContrasena,
    public readonly estadoHttp: number,
    mensaje: string
  ) {
    super(mensaje);
    this.name = "ErrorRecuperarContrasena";
  }
}
