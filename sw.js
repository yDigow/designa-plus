const CACHE_NAME = "designa-plus-shell-v5";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png?v=3",
  "./icons/icon-512.png?v=3",
  "./icons/icon-512-maskable.png?v=3",
  "./icons/apple-touch-icon.png?v=3"
];
// Bibliotecas usadas para gerar o PDF e a imagem
const LIBS = [
  "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(async cache => {
    // "reload" ignora o cache do navegador e baixa os arquivos novos
    await cache.addAll(APP_SHELL.map(url => new Request(url, { cache: "reload" })));
    // Se o servidor das bibliotecas falhar, o app é instalado assim mesmo
    await Promise.allSettled(LIBS.map(lib => cache.add(lib)));
  }));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("designa-plus-") && key !== CACHE_NAME).map(key => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin && !LIBS.includes(request.url)) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request.url, { cache: "no-cache" }).then(response => {
      // Só guarda página que carregou bem, para um erro do servidor não substituir o app
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put("./index.html", copy));
      }
      return response;
    }).catch(() => caches.match("./index.html")));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response && response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
    }
    return response;
  })));
});
