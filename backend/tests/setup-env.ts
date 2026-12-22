// Variables de entorno para las pruebas.
// No usan la base de datos real ni mandan correos: los repositorios se simulan (mock).
process.env.DOTENV_CONFIG_QUIET = "true";   // sin mensajes de dotenv en la consola
process.env.SESION_SECRETO = "clave-solo-para-pruebas-no-usar-en-produccion";
process.env.SESION_HORAS = "8";
process.env.MESES_INACTIVIDAD = "6";
process.env.WHATSAPP_NEGOCIO = "5493764000000";
