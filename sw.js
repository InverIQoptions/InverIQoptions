/* INVERIQ PWA — service worker v3
   Estrategia:
   - Precaché del núcleo (páginas + datasets locales) al instalar: la
     Calculadora DCF y el Screener funcionan offline con su dataset local.
   - Navegaciones: network-first con respaldo en caché.
   - Recursos propios: stale-while-revalidate.
   - CDN estático (Chart.js, Google Fonts): cache-first.
   - APIs de datos en vivo (SEC, Yahoo, proxies): solo red, nunca caché.
   - Web Push (v2): avisos del mercado generados por INVERIQ (p. ej.
     «🔔 Nuevo rey» del motor MARK). Tocar el aviso abre la app en el
     screener, vista Campeonatos. */
var CACHE_CORE = 'inveriq-core-v3';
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

/* ================= Web Push =================
   El payload lo genera nuestro pipeline (push-send.py) con este formato:
   { "title": "🔔 Nuevo rey en INVERIQ", "body": "...", "url": "/screener.html?vista=mark",
     "tag": "inveriq-nuevo-rey", "icon": "/icon-192.png" }
   Todo campo es opcional: sin payload se muestra un aviso genérico. */
self.addEventListener('push', function (event) {
  var data = {};
  if (event.data) {
    try { data = event.data.json(); } catch (e) {
      try { data = { body: event.data.text() }; } catch (e2) { data = {}; }
    }
  }
  var title = data.title || 'INVERIQ';
  var options = {
    body: data.body || 'Hay novedades del mercado en tu app INVERIQ.',
    icon: data.icon || '/icon-192.png',
    badge: '/favicon-192.png',
    tag: data.tag || 'inveriq-push',
    data: { url: data.url || '/screener.html?vista=mark' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var target = (event.notification.data && event.notification.data.url) || '/screener.html?vista=mark';
  var targetUrl = new URL(target, self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (wins) {
      // Si la app ya está abierta, enfocarla y llevarla a la vista del aviso.
      for (var i = 0; i < wins.length; i++) {
        if (wins[i].url.indexOf(self.location.origin) === 0 && 'focus' in wins[i]) {
          wins[i].navigate(targetUrl).catch(function () {});
          return wins[i].focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
