// Error del módulo cuenta-cliente: trae el código HTTP y un código corto para el front
export type CodigoErrorCuenta =
  | "DATOS_INVALIDOS"
  | "CONTRASENA_ACTUAL_INCORRECTA"
  | "CONTRASENA_DEBIL"
  | "MISMA_CONTRASENA"
  | "SIN_CONTRASENA_LOCAL"
  | "FOTO_INVALIDA"
  | "CUENTA_NO_ENCONTRADA";

export class ErrorCuenta extends Error {
  constructor(
    public readonly codigo: CodigoErrorCuenta,
    public readonly estadoHttp: number,
    mensaje: string
  ) {
    super(mensaje);
    this.name = "ErrorCuenta";
  }
}
