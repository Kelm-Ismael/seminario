// Contenido (payload) que va dentro del token de sesión.
// Lo usan el CU-02 (crea el token) y el middleware verificarSesion (lo lee en cada pedido).
export interface ContenidoToken {
  id_cliente: number;
  email: string;
  rol: "cliente";
  iat: number;            // emitido (segundos desde 1970)
  exp: number;            // vence (segundos desde 1970)
}
