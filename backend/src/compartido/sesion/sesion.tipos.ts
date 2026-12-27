// Contenido (payload) que va dentro del token de sesión.
// Lo usan el CU-02 (crea el token), el CU-06 (lo invalida) y el middleware verificarSesion (lo lee en cada pedido).
export interface ContenidoToken {
  id_cliente: number;
  email: string;
  rol: "cliente";
  jti: string;            // CU-06: identificador único de esta sesión (para cerrarla)
  ver: number;            // CU-06: versión de sesión del usuario al emitirlo (cerrar en todos los dispositivos)
  iat: number;            // emitido (segundos desde 1970)
  exp: number;            // vence (segundos desde 1970)
}
