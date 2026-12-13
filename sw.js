// sw.js – makes the app work offline.
// IMPORTANT: after you change ANY file on GitHub, increase the version number below (v1 -> v2 ...).
const VERSION = 'deutsch-v1';
const FILES = [
  './', 'index.html', 'manifest.json', 'css/style.css',
  'js/storage.js', 'js/checker.js', 'js/srs.js', 'js/content.js', 'js/exercises.js',
  'js/search.js', 'js/ui.js', 'js/session.js', 'js/views.js', 'js/app.js',
  'data/a1.json', 'data/a2.json', 'data/grammar.json',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// cache first (fast + offline), fall back to the network
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
