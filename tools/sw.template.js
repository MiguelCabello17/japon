/* Service worker de la guía de Japón: todo funciona sin conexión. */
const VERSION = '__VERSION__';
const APP_CACHE = 'japon-app-' + VERSION;
const TILE_CACHE = 'japon-tiles-__TILES_VERSION__';
const RUNTIME_CACHE = 'japon-runtime';
const OSM_CACHE = 'japon-osm';

const APP_FILES = [
  './', './index.html', './guide.bin', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-192.png',
  './icons/maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-64.png'
];
const TILE_FILES = ['./tiles/t1.json', './tiles/t2.json', './tiles/t3.json'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const app = await caches.open(APP_CACHE);
    await app.addAll(APP_FILES.map(u => new Request(u, { cache: 'reload' })));
    const tiles = await caches.open(TILE_CACHE);
    for (const u of TILE_FILES) {
      if (!(await tiles.match(u))) await tiles.add(new Request(u, { cache: 'reload' }));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = [APP_CACHE, TILE_CACHE, RUNTIME_CACHE, OSM_CACHE];
    for (const k of await caches.keys()) if (!keep.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function trimCache(name, max) {
  const c = await caches.open(name);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Páginas: primero la copia guardada (arranca al instante y sin datos)
  if (req.mode === 'navigate') {
    event.respondWith(caches.match('./index.html').then(r => r || fetch(req)));
    return;
  }

  // Archivos propios de la app y mosaicos incluidos
  if (url.origin === self.location.origin) {
    event.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
    return;
  }

  // Tipografías de Google: se guardan la primera vez que se usan
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith((async () => {
      const c = await caches.open(RUNTIME_CACHE);
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })());
    return;
  }

  // Mosaicos de OpenStreetMap fuera de las zonas incluidas: se guardan al verlos
  if (url.hostname === 'tile.openstreetmap.org') {
    event.respondWith((async () => {
      const c = await caches.open(OSM_CACHE);
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') { c.put(req, res.clone()); trimCache(OSM_CACHE, 3000); }
        return res;
      } catch (e) { return new Response('', { status: 504 }); }
    })());
  }
});
