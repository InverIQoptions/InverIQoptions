/* ════════════════════════════════════════════════════════════════════════════
   INVERIQ · CHAT DE VISITANTES — V1 (guiado, sin backend) · 2026-12-17
   ════════════════════════════════════════════════════════════════════════════
   Widget flotante para el sitio estático (GitHub Pages). Se incluye con una
   sola línea antes de </body> en cualquier página:

     <script src="chat-widget.js" defer></script>

   Qué hace la V1:
     · Resuelve los inquiries frecuentes con flujos guiados por botones y
       respuestas preparadas, en la voz pública de la firma (firma — INVERIQ).
     · Captura inquiries (nombre, contacto, mensaje) y los entrega por el
       canal que el sitio ya usa para sus formularios: FormSubmit AJAX al
       correo de INVERIQ (mismo patrón que el formulario de plantillas y el
       de agenda: honeypot anti-spam, _template table).
     · Lo que no sabe resolver NO lo improvisa: lo captura como inquiry
       para que lo atienda Fer.

   Reglas duras codificadas en las respuestas:
     · Nunca prometer precios fuera de la oferta pública, resultados de
       inversión, ni contratación en caliente.
     · Ningún dato inventado: sin clientes, testimonios ni cifras que la
       firma no haya publicado. Las visitas del sitio están «sin medir»
       y el chat no afirma ninguna métrica.
     · La única oferta que describe es la pública: sesión Coach Consulting
       Educator Guide, primera hora gratis (tope duro 1 h, sin extensión
       el mismo día), segunda hora otro día $1,000 MXN/h prepago Stripe.

   V2 (diseño en el goal inveriq-website-fixes-and-visitor-chat): el mismo
   widget conectado a Muse en vivo vía Cloudflare Worker. Sin claves ni
   secretos en este archivo: la V1 no llama a ninguna API.
   ════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__iqChatV1) return;
  window.__iqChatV1 = true;

  var BOOKING_URL = 'https://calendar.app.google/K1ggYnQJSwD4u9rW9';
  var FORM_ENDPOINT = 'https://formsubmit.co/ajax/inveriqoptionsspv@gmail.com';
  var IG_CFA = 'https://www.instagram.com/inver_iq_options/';

  /* ── Estilos (identidad de la casa: azul noche y oro) ─────────────────── */
  var css = [
    '#iqc-btn{position:fixed;right:18px;bottom:18px;z-index:9998;width:58px;height:58px;border-radius:50%;border:1px solid #c9a84c;background:#0d1f3c;color:#e2c06b;font-size:25px;cursor:pointer;box-shadow:0 8px 26px rgba(13,31,60,.45);display:flex;align-items:center;justify-content:center;transition:transform .2s ease}',
    '#iqc-btn:hover{transform:translateY(-2px)}',
    '#iqc-panel{position:fixed;right:18px;bottom:88px;z-index:9998;width:min(368px,calc(100vw - 32px));height:520px;max-height:calc(100vh - 120px);background:#fff;border-radius:16px;box-shadow:0 16px 48px rgba(13,31,60,.35);display:none;flex-direction:column;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:#1e2640;border:1px solid #eef0f5}',
    '#iqc-panel.open{display:flex}',
    '#iqc-head{background:linear-gradient(135deg,#0d1f3c 0%,#1e3560 100%);color:#fff;padding:14px 16px;border-bottom:2px solid #c9a84c}',
    '#iqc-head b{display:block;font-family:"Playfair Display",Georgia,serif;font-size:16px;letter-spacing:.02em}',
    '#iqc-head span{font-size:12px;color:#e2c06b}',
    '#iqc-msgs{flex:1;padding:14px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;background:#f8f9fc}',
    '.iqc-msg{max-width:88%;padding:10px 13px;border-radius:12px;font-size:13.5px;line-height:1.55;white-space:pre-wrap;word-wrap:break-word}',
    '.iqc-bot{background:#fff;border:1px solid #eef0f5;align-self:flex-start;border-bottom-left-radius:4px}',
    '.iqc-user{background:#0d1f3c;color:#fff;align-self:flex-end;border-bottom-right-radius:4px}',
    '.iqc-msg a{color:#0d1f3c;font-weight:600}',
    '.iqc-bot a{color:#162848}',
    '.iqc-cta{display:inline-block;margin-top:8px;background:#c9a84c;color:#0d1f3c!important;text-decoration:none;padding:9px 14px;border-radius:9px;font-weight:700;font-size:13px}',
    '.iqc-chips{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px;background:#f8f9fc;border-top:1px solid #eef0f5}',
    '.iqc-chips button{border:1px solid #0d1f3c;background:#fff;color:#0d1f3c;border-radius:20px;padding:6px 11px;font-size:12px;cursor:pointer;font-family:inherit}',
    '.iqc-chips button:hover{border-color:#c9a84c;background:#f5e8c0}',
    '#iqc-formbar{display:flex;border-top:1px solid #eef0f5;background:#fff}',
    '#iqc-input{flex:1;border:0;padding:13px;font-size:13.5px;outline:none;font-family:inherit}',
    '#iqc-formbar button{border:0;background:#0d1f3c;color:#e2c06b;padding:0 16px;font-size:13.5px;cursor:pointer;font-family:inherit}',
    '.iqc-inq{background:#fff;border:1px solid #eef0f5;border-radius:12px;padding:12px;align-self:stretch;max-width:100%}',
    '.iqc-inq label{display:block;font-size:12px;font-weight:600;color:#0d1f3c;margin:8px 0 4px}',
    '.iqc-inq input,.iqc-inq textarea{width:100%;box-sizing:border-box;border:1px solid #dfe3ec;border-radius:8px;padding:9px;font-size:13.5px;font-family:inherit;outline:none}',
    '.iqc-inq input:focus,.iqc-inq textarea:focus{border-color:#c9a84c}',
    '.iqc-inq .iqc-send{width:100%;margin-top:12px;background:#0d1f3c;color:#e2c06b;border:0;border-radius:9px;padding:11px;font-size:13.5px;font-weight:700;cursor:pointer;font-family:inherit}',
    '.iqc-inq .iqc-send:disabled{opacity:.55;cursor:default}',
    '.iqc-note{font-size:11.5px;color:#9aa3b2;margin-top:8px;line-height:1.5}',
    '.iqc-status{display:none;margin-top:10px;padding:9px 11px;border-radius:8px;font-size:12.5px;line-height:1.5}',
    '.iqc-status.ok{display:block;background:#e8f5ee;color:#1d5c33}',
    '.iqc-status.err{display:block;background:#fdecec;color:#8c2b2b}',
    '@media (max-width:480px){#iqc-panel{right:8px;bottom:84px}}'
  ].join('\n');
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  /* ── Estructura ───────────────────────────────────────────────────────── */
  var btn = document.createElement('button');
  btn.id = 'iqc-btn';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Abrir el chat de INVERIQ');
  btn.textContent = '💬';

  var panel = document.createElement('div');
  panel.id = 'iqc-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Chat de INVERIQ');
  panel.innerHTML =
    '<div id="iqc-head"><b>INVERIQ</b><span>Asistente de la firma · te orientamos y tomamos tu inquiry</span></div>' +
    '<div id="iqc-msgs"></div>' +
    '<div class="iqc-chips" id="iqc-chips"></div>' +
    '<form id="iqc-formbar"><input id="iqc-input" type="text" placeholder="Escribe tu duda…" autocomplete="off" aria-label="Escribe tu duda"/><button type="submit">Enviar</button></form>';
  document.body.appendChild(btn);
  document.body.appendChild(panel);

  var msgs = panel.querySelector('#iqc-msgs');
  var chipsBox = panel.querySelector('#iqc-chips');
  var form = panel.querySelector('#iqc-formbar');
  var input = panel.querySelector('#iqc-input');
  var greeted = false;

  function scroll() { msgs.scrollTop = msgs.scrollHeight; }
  function addBot(html) {
    var d = document.createElement('div');
    d.className = 'iqc-msg iqc-bot';
    d.innerHTML = html;
    msgs.appendChild(d); scroll();
    return d;
  }
  function addUser(text) {
    var d = document.createElement('div');
    d.className = 'iqc-msg iqc-user';
    d.textContent = text;
    msgs.appendChild(d); scroll();
  }

  /* ── Respuestas preparadas (voz de la firma, solo oferta pública) ────── */
  var R = {
    queEs: 'INVERIQ es una firma de consultoría y análisis de inversión. Publicamos análisis de mercado — el PM Memo — y herramientas abiertas: una calculadora de valuación y un screener global de acciones.<br><br>Nuestro servicio central es la sesión <b>Coach Consulting Educator Guide</b>: consultoría, análisis, coaching y educación en una sola sesión de 1 hora. No eliges un sombrero; eliges el enfoque.<br>— INVERIQ',
    sesion: 'La sesión <b>Coach Consulting Educator Guide</b> funciona así:<br>· La <b>primera sesión es gratis</b> y dura máximo 1 hora — no se extiende el mismo día.<br>· Se agenda en línea y el enlace de Google Meet llega a tu correo automáticamente.<br>· Si tu caso requiere más tiempo, la segunda hora se agenda <b>en otro día</b>: $1,000 MXN/h, prepago en línea.<br>· Enfoques: finanzas personales, inversión, coaching, o clase y mentoría.<a class="iqc-cta" href="' + BOOKING_URL + '" target="_blank" rel="noopener noreferrer">Agendar mi sesión gratis</a>',
    agendar: 'Puedes apartar tu primera sesión — gratis, 1 hora — directamente en el calendario:<a class="iqc-cta" href="' + BOOKING_URL + '" target="_blank" rel="noopener noreferrer">Abrir el calendario de INVERIQ</a><br>La confirmación y el enlace de Google Meet llegan a tu correo en automático. Si prefieres que te contactemos, usa el botón «Dejar mi inquiry».',
    plantillas: 'La biblioteca de plantillas es <b>gratuita y sin tope</b>: valuación DCF, bonos y duración, cobertura, rebalanceo de cartera, estados financieros y casos de negocio en Excel. Solo te pedimos tus datos en el formulario de descarga.<a class="iqc-cta" href="plantillas.html">Ver las plantillas</a>',
    herramientas: '<b>Screener global:</b> más de 12,000 acciones de la BMV, Estados Unidos y Asia, con filtros por criterios y detección de cotización múltiple; incluye la vista de Campeonatos MARK, nuestro motor de selección por industria y sector.<a class="iqc-cta" href="screener.html">Abrir el screener</a><br><br><b>Calculadora:</b> valuación de acciones con DCF en 3 escenarios, DDM, comparables y nuestro Reverse DCF, que muestra qué crecimiento ya está descontado en el precio.<a class="iqc-cta" href="calculadora.html">Abrir la calculadora</a><br><br>Son herramientas de análisis y educación; no son una recomendación personalizada de inversión.',
    cobertura: 'Nuestra cobertura pública de análisis incluye <b>MU, NVDA, SNDK, AMD, GOOGL, META, AAPL y AMZN</b>, además del mercado mexicano en el screener. El análisis se publica en el PM Memo y en nuestro LinkedIn (InverIQOptions Consulting).<br><br>También mantenemos un curso CFA gratuito y trilingüe en Instagram <a href="' + IG_CFA + '" target="_blank" rel="noopener noreferrer">@inver_iq_options</a>: los 168 temas del curso, en orden, ya están publicados.',
    curso: 'El curso CFA de INVERIQ es <b>gratis</b> y está completo en Instagram <a href="' + IG_CFA + '" target="_blank" rel="noopener noreferrer">@inver_iq_options</a>: 168 temas en orden — de Ética a Portfolio Management — en inglés, español y francés, con su guía de estudio Ruta 168.<br><br>Si quieres acompañamiento personal para estudiar, eso es la sesión Coach Consulting Educator Guide: la primera hora es gratis.',
    fitness: 'InverIQfitness es la división de la casa dedicada a la ciencia del entrenamiento: el cuerpo es capital. Su contenido se publica en Instagram como @inveriqfitness y su sección vive dentro de este mismo sitio.<a class="iqc-cta" href="fitness.html">Ver la sección fitness</a>',
    noSe: 'Eso merece una respuesta directa de la firma, no una improvisada. Déjame tu inquiry con tu nombre y un contacto, y te respondemos desde INVERIQ.'
  };

  var FLOWS = [
    { label: '¿Qué es INVERIQ?', key: 'queEs' },
    { label: 'La sesión y cómo agendar', key: 'sesion' },
    { label: 'Agendar mi sesión gratis', key: 'agendar' },
    { label: 'Plantillas y descargas', key: 'plantillas' },
    { label: 'Screener y calculadora', key: 'herramientas' },
    { label: 'Cobertura de mercado', key: 'cobertura' },
    { label: 'Curso CFA gratis', key: 'curso' },
    { label: 'InverIQfitness', key: 'fitness' },
    { label: 'Dejar mi inquiry', key: 'inquiry' }
  ];

  function renderChips() {
    chipsBox.innerHTML = '';
    FLOWS.forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = f.label;
      b.addEventListener('click', function () { runFlow(f.key, f.label); });
      chipsBox.appendChild(b);
    });
  }

  function runFlow(key, label) {
    if (label) addUser(label);
    if (key === 'inquiry') { showInquiry(); return; }
    addBot(R[key]);
  }

  /* ── Captura de inquiry → FormSubmit AJAX (canal de formularios del sitio) */
  function showInquiry() {
    var wrap = document.createElement('div');
    wrap.className = 'iqc-msg iqc-inq';
    wrap.innerHTML =
      '<b style="font-family:\'Playfair Display\',Georgia,serif;color:#0d1f3c">Déjanos tu inquiry</b>' +
      '<label for="iqc-nombre">Nombre *</label><input id="iqc-nombre" type="text" autocomplete="name" placeholder="Tu nombre"/>' +
      '<label for="iqc-contacto">Correo o WhatsApp *</label><input id="iqc-contacto" type="text" autocomplete="email" placeholder="tu@correo.com o 55 1234 5678"/>' +
      '<label for="iqc-tema">Tema</label><input id="iqc-tema" type="text" placeholder="Ej. agendar, plantillas, una emisora…"/>' +
      '<label for="iqc-mensaje">Tu mensaje *</label><textarea id="iqc-mensaje" rows="3" placeholder="Cuéntanos qué necesitas…"></textarea>' +
      '<div aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden"><label>Sitio web<input id="iqc-website" type="text" tabindex="-1" autocomplete="off"/></label></div>' +
      '<button type="button" class="iqc-send" id="iqc-send">Enviar mi inquiry</button>' +
      '<p class="iqc-note">Tus datos llegan directo a INVERIQ y solo se usan para responderte. Nada de spam.</p>' +
      '<p class="iqc-status" id="iqc-status" role="status"></p>';
    msgs.appendChild(wrap); scroll();
    var sendBtn = wrap.querySelector('#iqc-send');
    var st = wrap.querySelector('#iqc-status');
    sendBtn.addEventListener('click', function () {
      var val = function (id) { var el = wrap.querySelector(id); return el ? (el.value || '').trim() : ''; };
      var nombre = val('#iqc-nombre'), contacto = val('#iqc-contacto'),
          tema = val('#iqc-tema'), mensaje = val('#iqc-mensaje');
      if (!nombre || !contacto || !mensaje) {
        st.className = 'iqc-status err';
        st.textContent = 'Faltan datos: nombre, un contacto y tu mensaje son necesarios para poder responderte.';
        return;
      }
      var firstName = nombre.split(' ')[0] || nombre;
      /* Honeypot anti-spam (mismo patrón que los formularios del sitio):
         si el campo invisible trae algo, lo llenó un bot — no se envía
         nada pero se muestra el mensaje normal para no delatar el filtro. */
      if (val('#iqc-website')) {
        st.className = 'iqc-status ok';
        st.textContent = 'Listo, ' + firstName + ': recibimos tu inquiry. Te respondemos desde INVERIQ.';
        sendBtn.disabled = true;
        return;
      }
      sendBtn.disabled = true;
      sendBtn.textContent = 'Enviando…';
      fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          nombre: nombre,
          contacto: contacto,
          tema: tema || '—',
          mensaje: mensaje,
          origen: 'Chat web INVERIQ',
          pagina: window.location.pathname,
          _subject: 'Inquiry desde el chat web — INVERIQ (' + nombre + (tema ? ' — ' + tema : '') + ')',
          _template: 'table',
          _honey: '',
          _captcha: 'false'
        })
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (!data || !data.success) throw new Error('sin confirmación');
          st.className = 'iqc-status ok';
          st.textContent = 'Listo, ' + firstName + ': recibimos tu inquiry. Te respondemos desde INVERIQ.';
          sendBtn.textContent = 'Inquiry enviado ✓';
        })
        .catch(function () {
          st.className = 'iqc-status err';
          st.textContent = 'No pudimos enviar tu inquiry. Revisa tu conexión e inténtalo de nuevo, o agenda directo en el calendario de la página.';
          sendBtn.disabled = false;
          sendBtn.textContent = 'Enviar mi inquiry';
        });
    });
    var n = wrap.querySelector('#iqc-nombre');
    if (n) n.focus();
  }

  /* ── Texto libre: coincidencia simple; lo demás se captura, no se improvisa */
  function answerFree(text) {
    var t = ' ' + text.toLowerCase() + ' ';
    if (/agendar|agenda|cita|reserv|sesión gratis|sesion gratis/.test(t)) return R.agendar;
    if (/coach|consulting|educator|guide|sesión|sesion|asesor/.test(t)) return R.sesion;
    if (/plantilla|descarg|excel|biblioteca/.test(t)) return R.plantillas;
    if (/screener|calculadora|dcf|valuaci/.test(t)) return R.herramientas;
    if (/cobertura|cubren|emisora|acciones|pm memo|mercado/.test(t)) return R.cobertura;
    if (/cfa|curso|estudiar|examen/.test(t)) return R.curso;
    if (/fitness|entren|gym|ejercicio/.test(t)) return R.fitness;
    if (/qué es|que es|quiénes|quienes|inveriq/.test(t)) return R.queEs;
    if (/precio|cuesta|cuánto|cuanto|costo|contratar/.test(t)) return R.sesion + '<br><br>Fuera de esa oferta pública no cotizamos por chat: cada caso se revisa en la sesión.';
    if (/hola|buenas|buen día|buen dia|qué tal|que tal/.test(t)) return 'Hola. Soy el asistente de INVERIQ. Puedo orientarte con los botones de abajo — la sesión, las plantillas, el screener y la calculadora — o tomar tu inquiry para la firma.';
    return R.noSe;
  }

  /* ── Interacción ──────────────────────────────────────────────────────── */
  btn.addEventListener('click', function () {
    panel.classList.toggle('open');
    if (panel.classList.contains('open')) {
      if (!greeted) {
        greeted = true;
        addBot('Hola. Soy el asistente de <b>INVERIQ</b>. Te oriento con lo público de la firma — la sesión Coach Consulting Educator Guide, las plantillas, el screener y la calculadora — y si tu caso necesita a la firma, tomo tu inquiry aquí mismo.<br><br>¿Por dónde empezamos?');
        renderChips();
      }
      input.focus();
    }
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var q = (input.value || '').trim();
    if (!q) return;
    input.value = '';
    addUser(q);
    var r = answerFree(q);
    addBot(r);
    if (r === R.noSe) showInquiry();
  });
})();
