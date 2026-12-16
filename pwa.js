/* INVERIQ PWA — registro del service worker + aviso de instalación.
   Vanilla, sin librerías. El aviso solo aparece si la página incluye
   el bloque #pwaInstall (hoy: index.html). */
(function () {
  'use strict';

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () { /* sin SW: el sitio funciona igual */ });
    });
  }

  var banner = document.getElementById('pwaInstall');
  if (!banner) return;

  var DISMISS_KEY = 'inveriq-pwa-install-dismissed';
  var dismissed = false;
  try { dismissed = !!localStorage.getItem(DISMISS_KEY); } catch (e) {}
  if (dismissed) return;

  // Ya instalada (modo standalone): no mostrar nunca.
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (standalone) return;

  var btn = document.getElementById('pwaInstallBtn');
  var closeBtn = document.getElementById('pwaInstallClose');
  var msg = document.getElementById('pwaInstallMsg');
  var deferredPrompt = null;

  function show() { banner.hidden = false; }
  function hide() {
    banner.hidden = true;
    try { localStorage.setItem(DISMISS_KEY, '1'); } catch (e) {}
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    show();
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    banner.hidden = true;
  });

  if (btn) {
    btn.addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () {
        deferredPrompt = null;
        banner.hidden = true;
      });
    });
  }
  if (closeBtn) closeBtn.addEventListener('click', hide);

  // iOS Safari no dispara beforeinstallprompt: instrucciones cortas.
  var isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent) && !window.MSStream;
  if (isIOS) {
    if (msg) msg.textContent = 'En tu iPhone: toca Compartir y luego «Añadir a pantalla de inicio» para usar INVERIQ como app.';
    if (btn) btn.style.display = 'none';
    show();
  }
})();
