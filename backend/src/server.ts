// Punto de entrada A backend.

import { app } from './app.ts';
import { conexion_db } from './configuracion/db.ts';
import { PORT } from './configuracion/env.ts';
import { iniciarProcesosDiarios } from './procesos-diarios/procesos-diarios.ts';


app.listen(PORT, async () => {

  await conexion_db();
  console.log(`\x1b[32m🟢 Servidor corriendo en puerto ${PORT}\x1b[0m`);
  iniciarProcesosDiarios();   // aviso de inactividad (y más adelante, recordatorio de turnos)
});

// Ctrl+C en terminal: apaga el server.
process.on('SIGINT', () => {
  console.log('\n🛑 Servidor detenido');
  process.exit(0);
});

// server apagado.
process.on('SIGTERM', () => {
  console.log('🛑 Servidor terminado (SIGTERM)');
  process.exit(0);
});