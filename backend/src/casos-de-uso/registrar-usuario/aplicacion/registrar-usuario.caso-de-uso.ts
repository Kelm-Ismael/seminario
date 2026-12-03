// Archivo NUEVO — issue #20 (modificado en #21 para el envío real del mail)
// Orquesta el Escenario 2 completo por canal EMAIL (WhatsApp y Google SSO
// quedan fuera de este sprint: no están entre los issues #19-22).
import { crearUsuario, buscarUsuarioPorEmail } from "../infraestructura/repositorios/usuario.repositorio";
import { crearClienteDesdeRegistro } from "../../../compartido/clientes/infraestructura/repositorios/cliente.repositorio";
import { crearToken } from "../infraestructura/repositorios/token-verificacion.repositorio";
import { registrarEvento } from "../../../compartido/auditoria/infraestructura/repositorios/log-auditoria.repositorio";
import { hashPassword } from "../infraestructura/seguridad/contrasena.util";
import { generarTokenAleatorio, calcularExpiracion24h } from "../infraestructura/seguridad/token.util";
// NUEVO (issue #21) — envío real del mail de verificación
import { enviarCorreoVerificacion } from "../infraestructura/email/correo-verificacion.servicio";
import {
  formatoCelularValido, fechaNacimientoValida, formatoPasswordValido,
  MENSAJE_CELULAR_INVALIDO, MENSAJE_TERMINOS_NO_ACEPTADOS
} from "../infraestructura/validacion/registro.validaciones";
// CU-01, RN9 — constancia de aceptación de Términos y Política de Privacidad
import { registrarAceptacionTerminos } from "../infraestructura/repositorios/aceptacion-terminos.repositorio";

interface DatosRegistro {
  email: string;
  password: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string;
  celular: string;
  acepta_terminos?: boolean;
}

export const registrarUsuarioCasoDeUso = async (datos: DatosRegistro) => {
  const { email, password, nombre, apellido, fecha_nacimiento, celular, acepta_terminos } = datos;

  // Validaciones simples
  if (!email || !email.trim()) {
    throw new Error("El email es obligatorio");
  }
  if (!password) {
    throw new Error("La contraseña es obligatoria");
  }
  // Regla de negocio #2 (CU-01 Registrarse): mínimo 8 caracteres, con al
  // menos una mayúscula, una minúscula y un número.
  if (!formatoPasswordValido(password)) {
    throw new Error("La contraseña debe tener al menos 8 caracteres, con al menos una mayúscula, una minúscula y un número");
  }
  if (!nombre || !nombre.trim()) {
    throw new Error("El nombre es obligatorio");
  }
  if (!apellido || !apellido.trim()) {
    throw new Error("El apellido es obligatorio");
  }
  if (!fecha_nacimiento || !fecha_nacimiento.trim()) {
    throw new Error("La fecha de nacimiento es obligatoria");
  }
  const validacionFecha = fechaNacimientoValida(fecha_nacimiento);
  if (!validacionFecha.valida) {
    throw new Error(validacionFecha.motivo);
  }
  if (!celular || !celular.trim()) {
    throw new Error("El celular es obligatorio");
  }
  if (!formatoCelularValido(celular)) {
    throw new Error(MENSAJE_CELULAR_INVALIDO);
  }
  if (acepta_terminos !== true) {
    throw new Error(MENSAJE_TERMINOS_NO_ACEPTADOS);
  }

  const usuarioExistente = await buscarUsuarioPorEmail(email);
  if (usuarioExistente) {
    throw new Error("Ya existe una cuenta registrada con ese email");
  }

  const passwordHash = await hashPassword(password);

  // Canal email: la cuenta nace "pendiente" hasta que se verifique el token
  const usuario = await crearUsuario(email, passwordHash, "pendiente");
  if (!usuario) {
    throw new Error("No se pudo crear el usuario");
  }

  const cliente = await crearClienteDesdeRegistro(
    usuario.id_usuario,
    nombre,
    apellido,
    fecha_nacimiento,
    celular
  );
  if (!cliente) {
    throw new Error("No se pudo crear el perfil de cliente");
  }

  await registrarAceptacionTerminos(usuario.id_usuario);

  const tokenValidacion = generarTokenAleatorio();
  const tokenExpira = calcularExpiracion24h();
  const token = await crearToken(usuario.id_usuario, tokenValidacion, tokenExpira);

  // issue #21: envío real del email con el link de verificación
  await enviarCorreoVerificacion(email, tokenValidacion);

  await registrarEvento(cliente.id_cliente, "registro_usuario");

  return { usuario, cliente, token };
};
