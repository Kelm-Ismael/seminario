// Error del CU-05 Cambiar contraseña: trae el código HTTP y un código corto para el front
export type CodigoErrorCambioContrasena =
  | "DATOS_INVALIDOS"
  | "CONTRASENA_ACTUAL_INCORRECTA"
  | "CONTRASENA_DEBIL"
  | "MISMA_CONTRASENA"
  | "SIN_CONTRASENA_LOCAL"
  | "CUENTA_NO_ENCONTRADA";

export class ErrorCambioContrasena extends Error {
  constructor(
    public readonly codigo: CodigoErrorCambioContrasena,
    public readonly estadoHttp: number,
    mensaje: string
  ) {
    super(mensaje);
    this.name = "ErrorCambioContrasena";
  }
}
