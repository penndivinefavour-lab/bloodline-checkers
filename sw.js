/* Bloodline Checker v7.1.0 — Offline Service Worker (PWA) */
const CACHE_NAME = 'bloodline-checker-v7.1.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './style.css',
  './engine.js',
  './variants.js',
  './flags.js',
  './coach.js',
  './openings.js',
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
  './assets/art/wood_dark.jpg',
  './assets/art/wood_light.jpg',
  './assets/art/marble_dark.jpg',
  './assets/art/marble_light.jpg',
  './assets/art/obsidian_dark.jpg',
  './assets/art/obsidian_light.jpg',
  './assets/flags/ar.svg',
  './assets/flags/au.svg',
  './assets/flags/br.svg',
  './assets/flags/ca.svg',
  './assets/flags/cn.svg',
  './assets/flags/de.svg',
  './assets/flags/eg.svg',
  './assets/flags/es.svg',
  './assets/flags/fr.svg',
  './assets/flags/gb.svg',
  './assets/flags/gr.svg',
  './assets/flags/in.svg',
  './assets/flags/it.svg',
  './assets/flags/jp.svg',
  './assets/flags/ke.svg',
  './assets/flags/kr.svg',
  './assets/flags/mx.svg',
  './assets/flags/ng.svg',
  './assets/flags/nl.svg',
  './assets/flags/no.svg',
  './assets/flags/pl.svg',
  './assets/flags/pt.svg',
  './assets/flags/ru.svg',
  './assets/flags/sa.svg',
  './assets/flags/se.svg',
  './assets/flags/th.svg',
  './assets/flags/tr.svg',
  './assets/flags/ua.svg',
  './assets/flags/us.svg',
  './assets/flags/za.svg',
  './assets/fonts/Inter-Regular.woff2',
  './assets/fonts/Inter-Medium.woff2',
  './assets/fonts/Inter-SemiBold.woff2',
  './assets/fonts/Inter-Bold.woff2',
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
