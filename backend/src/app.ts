// import path from "node:path";
// import express, { type Application } from "express";
// import cors from "cors";

// // Casos de uso
// import registrarUsuarioRutas from "./casos-de-uso/CU-01-registrar-usuario/interfaces/rutas/registrar-usuario.rutas.ts";


// // Pendientes de migrar a casos de uso
// import turnoRoutes from "./casos-de-uso/anteriores/turnos/interfaces/rutas/turno.rutas.ts";
// import servicioRoutes from "./casos-de-uso/anteriores/servicios/interfaces/rutas/servicio.rutas.ts";
// import empleadoRoutes from "./casos-de-uso/anteriores/empleados/interfaces/rutas/empleado.rutas.ts";
// import clienteRoutes from "./casos-de-uso/anteriores/clientes/interfaces/rutas/cliente.rutas.ts";

// export const app: Application = express();

// app.use(cors());
// app.use(express.json());

// // Front estático (solo se usa en local; en producción el front está en Vercel)
// const FRONTEND_DIR = path.resolve(process.cwd(), "..", "frontend");
// app.use(express.static(FRONTEND_DIR));

// // Rutas de la API
// app.use(registrarUsuarioRutas);          // /registro, /verificar-cuenta, /reenviar-codigo, /registro/google  
// app.use("/turnos", turnoRoutes);         // /turnos
// app.use("/servicios", servicioRoutes);   // /servicios
// app.use("/empleados", empleadoRoutes);   // /empleados
// app.use("/cliente", clienteRoutes);      // /cliente/clientes

// app.get("/health", (_req, res) => {
//   res.status(200).json({ status: "OK", timestamp: new Date().toISOString() });
// });

// export default app;

import path from "node:path";
import express, { type Application } from "express";
import cors from "cors";

// Casos de uso
import registrarUsuarioRutas from "./casos-de-uso/CU-01-registrar-usuario/interfaces/rutas/registrar-usuario.rutas.ts";
import iniciarSesionRutas from "./casos-de-uso/CU-02-iniciar-sesion/interfaces/rutas/iniciar-sesion.rutas.ts";
import recuperarContrasenaRutas from "./casos-de-uso/CU-03-recuperar-contrasena/interfaces/rutas/recuperar-contrasena.rutas.ts";
import modificarPerfilRutas from "./casos-de-uso/CU-04-modificar-perfil/interfaces/rutas/modificar-perfil.rutas.ts";
import cambiarContrasenaRutas from "./casos-de-uso/CU-05-cambiar-contrasena/interfaces/rutas/cambiar-contrasena.rutas.ts";
import cerrarSesionRutas from "./casos-de-uso/CU-06-cerrar-sesion/interfaces/rutas/cerrar-sesion.rutas.ts";
import turnosClienteRutas from "./casos-de-uso/anteriores/turnos-cliente/interfaces/rutas/turnos-cliente.rutas.ts";
import procesosDiariosRutas from "./procesos-diarios/procesos-diarios.rutas.ts";
// Pendientes de migrar a casos de uso
import turnoRoutes from "./casos-de-uso/anteriores/turnos/interfaces/rutas/turno.rutas.ts";
import servicioRoutes from "./casos-de-uso/anteriores/servicios/interfaces/rutas/servicio.rutas.ts";
import empleadoRoutes from "./casos-de-uso/anteriores/empleados/interfaces/rutas/empleado.rutas.ts";
import clienteRoutes from "./casos-de-uso/anteriores/clientes/interfaces/rutas/cliente.rutas.ts";

export const app: Application = express();

app.use(cors());
app.use(express.json());

// Front estático (solo se usa en local; en producción el front está en Vercel)
const FRONTEND_DIR = path.resolve(process.cwd(), "..", "frontend");
app.use(express.static(FRONTEND_DIR));

// Rutas de la API
app.use(registrarUsuarioRutas);          // /registro, /verificar-cuenta, /reenviar-codigo, /registro/google  
app.use(iniciarSesionRutas);             // /login, /login/google, /sesion
app.use(recuperarContrasenaRutas);       // CU-03: /recuperar-contrasena, /restablecer-contrasena
app.use(modificarPerfilRutas);          // CU-04: /cuenta/perfil, /cuenta/foto
app.use(cambiarContrasenaRutas);        // CU-05: /cuenta/contrasena
app.use(cerrarSesionRutas);             // CU-06: /logout, /logout/todos
app.use(turnosClienteRutas);            // /mis-turnos, /mis-turnos/disponibilidad (cliente logueado)
app.use(procesosDiariosRutas);          // /procesos-diarios/ejecutar (GitHub Actions, 1 vez por día)
app.use("/turnos", turnoRoutes);         // /turnos
app.use("/servicios", servicioRoutes);   // /servicios
app.use("/empleados", empleadoRoutes);   // /empleados
app.use("/cliente", clienteRoutes);      // /cliente/clientes

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "OK", timestamp: new Date().toISOString() });
});

export default app;