// Permite abrir la app sin internet. Con internet siempre busca la versión nueva.
const CACHE = 'mi-gym-1';
const ARCHIVOS = ['./', 'index.html', 'estilos.css', 'datos.js', 'ayuda.js', 'app.js', 'manifest.webmanifest',
  'iconos/icono-180.png', 'iconos/icono-192.png', 'iconos/icono-512.png',
  'fuentes/barlow-latin-400-normal.woff2', 'fuentes/barlow-latin-600-normal.woff2',
  'fuentes/barlow-condensed-latin-600-normal.woff2', 'fuentes/barlow-condensed-latin-700-normal.woff2'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mi-gym-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardado = await cache.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (!guardado) return red;
    // Con mala señal en el gym no esperamos más de 2,5 segundos.
    return Promise.race([red.catch(() => guardado), new Promise(ok => setTimeout(() => ok(guardado), 2500))]);
  })());
});
