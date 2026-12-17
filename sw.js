'use strict';
// Offline support for the installed app.
// Keep PRECACHE in step with the ?v= numbers in index.html (and BIN_SCRIPT),
// and bump CACHE whenever this list changes, so the first offline launch has everything.
const CACHE = 'block-puzzle-v1';
const PRECACHE = [
  './',
  'game-i18n.js?v=2',
  'messages.js?v=18',
  'bin.js?v=20',
  'favicon.png?v=1',
  'apple-touch-icon.png?v=1',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

// Versioned files (?v=N) never change, so the cached copy is final.
// The page itself and unversioned files are served from the cache at once and
// refreshed in the background: a pushed update shows on the next launch.
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  const key = request.mode === 'navigate' ? './' : request;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(key, { ignoreVary: true });
    const versioned = url.searchParams.has('v');
    const network = fetch(request).then(response => {
      if (response.ok && response.type === 'basic') cache.put(key, response.clone());
      return response;
    });
    if (cached) {
      if (!versioned) event.waitUntil(network.catch(() => {}));
      return cached;
    }
    return network;
  }));
});
