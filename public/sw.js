// Offline support. Everything is cached when the worker installs, and kept up to date:
// while online the network answers (so a deploy shows up on the next load) and refreshes
// the cache; offline the cache answers. test/pwa.test.js checks SHELL lists every file.
const CACHE = 'twosidepll';
const SHELL = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'js/alg.js',
  'js/app.js',
  'js/cube.js',
  'js/explorer.js',
  'js/game.js',
  'js/guide.js',
  'js/pll.js',
  'js/quiz.js',
  'js/render.js',
  'js/store.js',
  'js/tip.js',
  'js/tree.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(fetch(request).then(
    (response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
      }
      return response;
    },
    () => caches.match(request, { ignoreSearch: true }).then((hit) => hit ?? Promise.reject(new TypeError('offline'))),
  ));
});
