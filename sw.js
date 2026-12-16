/* INVERIQ PWA — service worker v1
   Estrategia:
   - Precaché del núcleo (páginas + datasets locales) al instalar: la
     Calculadora DCF y el Screener funcionan offline con su dataset local.
   - Navegaciones: network-first con respaldo en caché.
   - Recursos propios: stale-while-revalidate.
   - CDN estático (Chart.js, Google Fonts): cache-first.
   - APIs de datos en vivo (SEC, Yahoo, proxies): solo red, nunca caché. */
var CACHE_CORE = 'inveriq-core-v1';
var CACHE_CDN = 'inveriq-cdn-v1';

var CORE_ASSETS = [
  '/',
  '/index.html',
  '/calculadora.html',
  '/screener.html',
  '/mercado.html',
  '/plantillas.html',
  '/fitness.html',
  '/manifest.webmanifest',
  '/pwa.js',
  '/bmv-dataset.json',
  '/news-dataset.json',
  '/images/logo.png.png',
  '/favicon.ico',
  '/favicon-16.png',
  '/favicon-32.png',
  '/favicon-180.png',
  '/favicon-192.png',
  '/favicon-512.png',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_CORE).then(function (cache) {
      // addAll es atómico: si un asset falla, no se rompe la instalación.
      return Promise.all(CORE_ASSETS.map(function (url) {
        return cache.add(url).catch(function () { /* asset opcional */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE_CORE && key !== CACHE_CDN) return caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // Navegaciones: red primero, caché como respaldo offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE_CORE).then(function (cache) { cache.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          return hit || caches.match('/index.html');
        });
      })
    );
    return;
  }

  // CDN estático: caché primero.
  if (url.hostname === 'cdn.jsdelivr.net' ||
      url.hostname === 'fonts.googleapis.com' ||
      url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          var copy = res.clone();
          caches.open(CACHE_CDN).then(function (cache) { cache.put(req, copy); });
          return res;
        });
      })
    );
    return;
  }

  // Recursos del propio sitio: stale-while-revalidate.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then(function (hit) {
        var network = fetch(req).then(function (res) {
          if (res && res.status === 200) {
            var copy = res.clone();
            caches.open(CACHE_CORE).then(function (cache) { cache.put(req, copy); });
          }
          return res;
        }).catch(function () { return hit; });
        return hit || network;
      })
    );
    return;
  }

  // Resto (APIs de datos en vivo): solo red, sin caché.
});
