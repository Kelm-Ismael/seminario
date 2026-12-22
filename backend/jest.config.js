// Configuración de Jest para el backend (TypeScript con ts-jest).
// Ejecutar con:  npm test
/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  testMatch: ["**/*.test.ts"],

  // Carga variables de entorno de prueba antes de cada archivo de test
  setupFiles: ["<rootDir>/tests/setup-env.ts"],

  transform: {
    "^.+\\.ts$": [
      "ts-jest",
      {
        tsconfig: {
          // Solo transpila (más rápido); los errores de tipos los controla `npx tsc --noEmit`
          isolatedModules: true,
          module: "commonjs",
          target: "ES2020",
          esModuleInterop: true,
          // El código importa archivos con extensión .ts: se dejan tal cual
          rewriteRelativeImportExtensions: false,
          allowImportingTsExtensions: true,
          noEmit: true
        }
      }
    ]
  },

  clearMocks: true
};
