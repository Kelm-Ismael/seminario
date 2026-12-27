const CACHE_NAME = "david-martinez-v24";

const ASSETS_TO_CACHE = [
  "/",
  "/index.html",
  "/global/css/colores-globales.css",
  "/global/css/estilos-publicos.css",
  "/inicio/inicio.css",
  "/inicio/inicio.js",
  "/imagenes/logo.png"
];

// ==========================================================
// INSTALL — precachea los assets base y activa la versión
// nueva de inmediato (sin esperar a que cierres todas las pestañas).
// Cada archivo se guarda por separado: si uno falla (404), los demás
// se guardan igual y el service worker se instala de todas formas.
// ==========================================================
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        ASSETS_TO_CACHE.map((url) =>
          cache.add(url).catch((err) => console.warn("SW: no se pudo cachear", url, err))
        )
      )
    )
  );
  self.skipWaiting();
});

// ==========================================================
// ACTIVATE — borra cachés de versiones anteriores y toma
// control de las pestañas ya abiertas sin esperar a un reload
// ==========================================================
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((nombres) =>
      Promise.all(
        nombres
          .filter((nombre) => nombre !== CACHE_NAME)
          .map((nombre) => caches.delete(nombre))
      )
    )
  );
  self.clients.claim();
});

// ==========================================================
// FETCH
// ==========================================================
self.addEventListener("fetch", (event) => {
  const url = event.request.url;

  if (event.request.method !== "GET" || !url.startsWith(self.location.origin)) return;

  // Nunca cachear llamadas a la API (turnos, cliente, servicios, empleados)
  if (
    url.includes("/turnos") ||
    url.includes("/cliente") ||
    url.includes("/servicios") ||
    url.includes("/empleados")
  ) {
    return;
  }

  // CU-06: las páginas de los paneles (protegidas) nunca se guardan en caché,
  // así después de cerrar sesión no quedan copias para ver sin conexión.
  if (event.request.mode === "navigate" && url.includes("/casos-de-uso/panel-")) {
    event.respondWith(fetch(event.request, { cache: "no-store" }));
    return;
  }

  // Navegación (cargar una página): red primero, caché solo como respaldo offline.
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() =>
          caches.open(CACHE_NAME).then((cache) =>
            cache.match(event.request).then((c) => c || cache.match("/index.html"))
          )
        )
    );
    return;
  }

  // Assets (css/js/img): RED PRIMERO. Así cualquier cambio en un archivo se ve
  // apenas se sube, sin depender de acordarse de subir CACHE_NAME a mano.
  // La caché queda solo como respaldo para cuando no hay conexión.
  event.respondWith(
    fetch(event.request, { cache: "no-store" })
      .then((response) => {
        if (response && response.status === 200 && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() =>
        caches.open(CACHE_NAME).then((cache) => cache.match(event.request))
      )
  );
});