/* Bloodline Checkers v4.0.1 — Offline Service Worker (PWA)
   Network-first for HTML/JS/CSS so updates never mismatch cached versions! */
const CACHE_NAME = 'bloodline-checkers-v4.0.1';
const CORE_ASSETS = [
  './',
  './index.html',
  './style.css',
  './engine.js',
  './features.js',
  './worker.js',
  './online.js',
  './app.js',
  './manifest.json',
  './vendor/peerjs.min.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './assets/icon_mark_master.svg',
  './assets/art/hero_table_dark.jpg',
  './assets/art/hero_table_light.jpg',
  './assets/art/wood_dark.jpg',
  './assets/art/wood_light.jpg',
  './assets/art/marble_dark.jpg',
  './assets/art/marble_light.jpg',
  './assets/art/obsidian_dark.jpg',
  './assets/art/obsidian_light.jpg',
  './assets/fonts/Inter-Regular.ttf',
  './assets/fonts/Inter-Medium.ttf',
  './assets/fonts/Inter-SemiBold.ttf',
  './assets/fonts/Inter-Bold.ttf',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/apk' || url.pathname === '/download' || url.pathname === '/app') return;

  const isCode = req.mode === 'navigate' || /\.(html|js|css|json)$/i.test(url.pathname);
  if (isCode) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) caches.open(CACHE_NAME).then((c) => c.put(req, res.clone()));
          return res;
        })
        .catch(() => caches.match(req).then((m) => m || caches.match('./index.html')))
    );
    return;
  }

  // Cache-first for heavy art & font files
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) caches.open(CACHE_NAME).then((c) => c.put(req, res.clone()));
        return res;
      });
    })
  );
});
