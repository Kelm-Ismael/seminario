// Variables de entorno para las pruebas.
// No usan la base de datos real ni mandan correos: los repositorios se simulan (mock).
process.env.DOTENV_CONFIG_QUIET = "true";   // sin mensajes de dotenv en la consola
process.env.SESION_SECRETO = "clave-solo-para-pruebas-no-usar-en-produccion";
process.env.SESION_HORAS = "8";
process.env.MESES_INACTIVIDAD = "6";
process.env.WHATSAPP_NEGOCIO = "5493764000000";

// Test de integración: usa SOLO la base indicada en TEST_DATABASE_URL (nunca la de .env).
// Sin TEST_DATABASE_URL, los tests de integración se saltean.
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}
