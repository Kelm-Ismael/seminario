// Error del módulo turnos-cliente: trae el código HTTP y un código corto para el front
export type CodigoErrorTurno =
  | "DATOS_INVALIDOS"
  | "SERVICIO_NO_DISPONIBLE"
  | "PROFESIONAL_NO_DISPONIBLE"
  | "FECHA_PASADA"
  | "HORARIO_NO_DISPONIBLE"
  | "CLIENTE_OCUPADO";

export class ErrorTurno extends Error {
  constructor(
    public readonly codigo: CodigoErrorTurno,
    public readonly estadoHttp: number,
    mensaje: string
  ) {
    super(mensaje);
    this.name = "ErrorTurno";
  }
}
