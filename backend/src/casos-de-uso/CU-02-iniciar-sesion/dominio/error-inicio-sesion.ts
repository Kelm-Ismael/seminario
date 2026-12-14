// Error del CU-02 que ya trae el código HTTP y un código corto para el front.
// Así el controlador no tiene que comparar textos de mensajes.
export type CodigoErrorSesion =
  | "DATOS_INVALIDOS"          // 4a
  | "CREDENCIALES_INVALIDAS"   // 5a, 5b, 5e (RN3: mensaje genérico)
  | "CUENTA_PENDIENTE"         // 5c
  | "CUENTA_NO_HABILITADA"     // 5d (Bloqueado)
  | "CUENTA_INACTIVA"          // 5f (Inactivo: RN5, sin actividad)
  | "DEMASIADOS_INTENTOS"      // RN4
  | "GOOGLE_NO_REGISTRADO"     // FA1-2f.a
  | "GOOGLE_TOKEN_INVALIDO";   // FA1-2f.b

export class ErrorInicioSesion extends Error {
  constructor(
    public readonly codigo: CodigoErrorSesion,
    public readonly estadoHttp: number,
    mensaje: string,
    public readonly datos: Record<string, unknown> = {}   // datos extra para el front (ej.: link de WhatsApp)
  ) {
    super(mensaje);
    this.name = "ErrorInicioSesion";
  }
}
