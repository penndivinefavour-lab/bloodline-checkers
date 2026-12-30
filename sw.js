/* Bloodline Checker — Offline Service Worker (PWA) */
const CACHE_NAME = 'bloodline-checker-v6.0.0-p4';
const CORE_ASSETS = [
  './',
  './index.html',
  './style.css',
  './engine.js',
  './puzzles.js',
  './features.js',
  './hero3d.js',
  './scene3d.js',
  './audio.js',
  './supabase.js',
  './worker.js',
  './online.js',
  './app.js',
  './manifest.json',
  './vendor/peerjs.min.js',
  './vendor/three.min.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './assets/brand_logo.png',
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
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(CORE_ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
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
        .then((res) => { if (res && res.ok) caches.open(CACHE_NAME).then((c) => c.put(req, res.clone())); return res; })
        .catch(() => caches.match(req).then((m) => m || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      if (res && res.ok) caches.open(CACHE_NAME).then((c) => c.put(req, res.clone()));
      return res;
    }))
  );
});
