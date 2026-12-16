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

/* INVERIQ PWA — Web Push: «🔔 Avísame cuando haya un nuevo rey».
   Actúa solo si la página incluye el botón #btnPushKing (hoy: el screener,
   junto a Campeonatos MARK). El aviso lo genera nuestro pipeline
   (push-send.py) cuando el motor MARK corona un campeón distinto.

   BACKEND: GitHub Pages es estático y no puede guardar suscripciones.
   Cuando se despliegue el endpoint serverless (ver push-worker/ en el
   repo de trabajo), poner su base aquí, p. ej.:
     var PUSH_API_BASE = 'https://inveriq-push.<cuenta>.workers.dev';
   y los registros se enviarán a  POST {base}/subscribe  y  {base}/unsubscribe.
   Mientras PUSH_API_BASE esté vacío, la suscripción queda guardada en
   ESTE dispositivo y la interfaz lo dice con honestidad (no promete un
   aviso que aún no puede salir). */
(function () {
  'use strict';

  var PUSH_API_BASE = ''; // ← endpoint de suscripciones (pendiente de despliegue)
  var VAPID_PUBLIC_KEY = 'BHdc0jvFQqXCkbeT02wmEKkX5kkMUMhCgwqYa0a0wJu7c1k-TV6dGoRky5aQ5f8hczth1O9v10sE4ELPZ1qi9Mc';
  var LS_SUB = 'inveriq-push-sub';

  var STR = {
    es: {
      btnOn: '🔔 Avisos del nuevo rey: ACTIVADOS',
      btnOff: '🔔 Avísame cuando haya un nuevo rey',
      btnReady: '🔔 Avisos listos en este dispositivo',
      working: 'Activando avisos…',
      onOk: 'Listo: cuando el motor MARK corone un campeón distinto, te llegará el aviso aquí mismo. 👑',
      readyOk: 'Este dispositivo quedó suscrito. El canal central de avisos se está activando: en cuanto esté en línea, tu registro se completa solo y empezarán a llegarte los push del nuevo rey.',
      offOk: 'Avisos desactivados en este dispositivo.',
      denied: 'El navegador bloqueó las notificaciones. Actívalas para INVERIQ en los ajustes del navegador y vuelve a tocar el botón.',
      install: 'En iPhone, los avisos solo llegan con la app instalada: toca Compartir → «Añadir a pantalla de inicio», abre INVERIQ desde el ícono y vuelve a tocar este botón.',
      noSupport: 'Este navegador no admite avisos push de la app.',
      error: 'No se pudo completar el registro. Inténtalo de nuevo en un momento.'
    },
    en: {
      btnOn: '🔔 New-king alerts: ON',
      btnOff: '🔔 Tell me when there is a new king',
      btnReady: '🔔 Alerts ready on this device',
      working: 'Turning alerts on…',
      onOk: 'Done: when the MARK engine crowns a different champion, the alert will arrive right here. 👑',
      readyOk: 'This device is subscribed. The central alert channel is being activated: once it is live, your registration completes automatically and new-king pushes will start arriving.',
      offOk: 'Alerts turned off on this device.',
      denied: 'The browser blocked notifications. Enable them for INVERIQ in the browser settings and tap the button again.',
      install: 'On iPhone, alerts only arrive with the app installed: tap Share → “Add to Home Screen”, open INVERIQ from the icon and tap this button again.',
      noSupport: 'This browser does not support app push alerts.',
      error: 'Registration could not be completed. Please try again in a moment.'
    },
    fr: {
      btnOn: '🔔 Alertes nouveau roi : ACTIVÉES',
      btnOff: '🔔 Préviens-moi quand il y a un nouveau roi',
      btnReady: '🔔 Alertes prêtes sur cet appareil',
      working: 'Activation des alertes…',
      onOk: 'C’est fait : quand le moteur MARK couronnera un champion différent, l’alerte arrivera ici même. 👑',
      readyOk: 'Cet appareil est abonné. Le canal central d’alertes est en cours d’activation : dès qu’il sera en ligne, votre inscription se complétera automatiquement et les push du nouveau roi commenceront à arriver.',
      offOk: 'Alertes désactivées sur cet appareil.',
      denied: 'Le navigateur a bloqué les notifications. Activez-les pour INVERIQ dans les réglages du navigateur et touchez à nouveau le bouton.',
      install: 'Sur iPhone, les alertes n’arrivent qu’avec l’app installée : touchez Partager → « Sur l’écran d’accueil », ouvrez INVERIQ depuis l’icône et touchez à nouveau ce bouton.',
      noSupport: 'Ce navigateur ne prend pas en charge les alertes push de l’app.',
      error: 'L’inscription n’a pas pu être terminée. Réessayez dans un instant.'
    }
  };

  var btn = document.getElementById('btnPushKing');
  if (!btn) return;
  var status = document.getElementById('pushKingStatus');

  var lang = 'es';
  try { lang = localStorage.getItem('inveriq-lang') || 'es'; } catch (e) {}
  if (!STR[lang]) lang = 'es';
  function s(k) { return (STR[lang] && STR[lang][k]) || STR.es[k] || k; }
  function say(txt) { if (status) status.textContent = txt || ''; }

  var supported = ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
  var isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent) && !window.MSStream;
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  var currentSub = null;

  function urlB64ToUint8Array(b64) {
    var padding = '='.repeat((4 - (b64.length % 4)) % 4);
    var base64 = (b64 + padding).replace(/-/g, '+').replace(/_/g, '/');
    var raw = window.atob(base64);
    var arr = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
    return arr;
  }

  function paint() {
    if (!supported) { btn.textContent = s('btnOff'); return; }
    if (currentSub) btn.textContent = PUSH_API_BASE ? s('btnOn') : s('btnReady');
    else btn.textContent = s('btnOff');
    btn.setAttribute('aria-pressed', currentSub ? 'true' : 'false');
    btn.classList.toggle('active', !!currentSub);
  }

  function post(path, sub) {
    if (!PUSH_API_BASE) return Promise.resolve(false);
    return fetch(PUSH_API_BASE + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sub ? sub.toJSON() : {})
    }).then(function (r) { return r.ok; }).catch(function () { return false; });
  }

  function refresh() {
    if (!supported) { paint(); return; }
    navigator.serviceWorker.ready.then(function (reg) {
      return reg.pushManager.getSubscription();
    }).then(function (sub) {
      currentSub = sub;
      paint();
    }).catch(function () { paint(); });
  }

  btn.addEventListener('click', function () {
    if (!supported) {
      say(isIOS && !standalone ? s('install') : s('noSupport'));
      return;
    }
    if (isIOS && !standalone) { say(s('install')); return; }
    say(s('working'));
    navigator.serviceWorker.ready.then(function (reg) {
      if (currentSub) {
        // Tocar con avisos activos = desactivar (control honesto, reversible).
        var sub = currentSub;
        return post('/unsubscribe', sub).then(function () {
          return sub.unsubscribe();
        }).then(function () {
          currentSub = null;
          try { localStorage.removeItem(LS_SUB); } catch (e) {}
          paint(); say(s('offOk'));
        });
      }
      return Notification.requestPermission().then(function (perm) {
        if (perm !== 'granted') { paint(); say(s('denied')); return null; }
        return reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlB64ToUint8Array(VAPID_PUBLIC_KEY)
        }).then(function (sub) {
          currentSub = sub;
          try { localStorage.setItem(LS_SUB, JSON.stringify(sub.toJSON())); } catch (e) {}
          return post('/subscribe', sub).then(function (okRemote) {
            paint();
            say(PUSH_API_BASE && okRemote ? s('onOk') : (PUSH_API_BASE ? s('error') : s('readyOk')));
          });
        });
      });
    }).catch(function () { paint(); say(s('error')); });
  });

  // La página (screener) avisa cuando cambia el idioma.
  window.inveriqPushSetLang = function (l) {
    if (STR[l]) { lang = l; paint(); }
  };

  if (!supported) { paint(); say(isIOS && !standalone ? '' : s('noSupport')); }
  else refresh();
})();
