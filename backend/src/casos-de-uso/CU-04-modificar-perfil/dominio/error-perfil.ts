// Error del CU-04 Modificar perfil: trae el código HTTP y un código corto para el front
export type CodigoErrorPerfil =
  | "FOTO_INVALIDA"
  | "CUENTA_NO_ENCONTRADA";

export class ErrorPerfil extends Error {
  constructor(
    public readonly codigo: CodigoErrorPerfil,
    public readonly estadoHttp: number,
    mensaje: string
  ) {
    super(mensaje);
    this.name = "ErrorPerfil";
  }
}
