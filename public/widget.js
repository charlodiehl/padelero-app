/**
 * Padelero Widget de Reservas
 * Embeddable booking widget for padel clubs.
 *
 * Usage:
 *   <script src="https://padelero.app/widget.js" data-club="mi-club-slug"></script>
 *
 * Optional attributes:
 *   data-modo="flotante|inline"   (default: flotante)
 *   data-color="#FFD700"           override primary color
 *   data-texto="Reservar cancha"   override button text
 *   data-posicion="bottom-right|bottom-left" (default: bottom-right)
 */
(function () {
  'use strict';

  var PADELERO_BASE = 'https://padelero.app';

  // Determine base URL from script src (works in dev too)
  var scripts = document.querySelectorAll('script[data-club]');
  var currentScript = scripts[scripts.length - 1];
  if (!currentScript) return;

  var scriptSrc = currentScript.getAttribute('src') || '';
  if (scriptSrc && scriptSrc.indexOf('http') === 0) {
    try {
      PADELERO_BASE = new URL(scriptSrc).origin;
    } catch (e) {}
  }

  var clubSlug = currentScript.getAttribute('data-club');
  if (!clubSlug) {
    console.warn('[Padelero Widget] Falta el atributo data-club en el script tag.');
    return;
  }

  var sessionId = (function () {
    var key = 'padelero_widget_sid_' + clubSlug;
    var sid = localStorage.getItem(key);
    if (!sid) {
      sid = 'w-' + Math.random().toString(36).slice(2) + '-' + Date.now();
      try { localStorage.setItem(key, sid); } catch (e) {}
    }
    return sid;
  })();

  // Track session server-side (fire & forget)
  function trackSession() {
    try {
      fetch(PADELERO_BASE + '/api/widget-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          club_slug: clubSlug,
          session_id: sessionId,
          referrer_url: window.location.href
        })
      });
    } catch (e) {}
  }

  // Fetch widget config from API then render
  function init(config) {
    var modo = currentScript.getAttribute('data-modo') || config.modo || 'flotante';
    var color = currentScript.getAttribute('data-color') || config.color_primario || '#FFD700';
    var texto = currentScript.getAttribute('data-texto') || config.texto_boton || 'Reservar cancha';
    var posicion = currentScript.getAttribute('data-posicion') || config.posicion || 'bottom-right';

    var embedUrl = PADELERO_BASE + '/widget/' + encodeURIComponent(clubSlug) + '?sid=' + encodeURIComponent(sessionId);

    if (modo === 'inline') {
      renderInline(embedUrl, color, texto);
    } else {
      renderFlotante(embedUrl, color, texto, posicion);
    }

    trackSession();
  }

  function renderFlotante(embedUrl, color, texto, posicion) {
    var css = document.createElement('style');
    css.textContent = [
      '.padelero-fab{position:fixed;z-index:2147483647;bottom:24px;',
      posicion === 'bottom-left' ? 'left:24px;' : 'right:24px;',
      'display:flex;flex-direction:column;align-items:flex-end;}',
      '.padelero-btn{background:' + color + ';color:#1a1a1a;border:none;',
      'border-radius:50px;padding:14px 22px;font-size:15px;font-weight:700;',
      'cursor:pointer;box-shadow:0 4px 20px rgba(0,0,0,0.25);',
      'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;',
      'transition:transform .15s,box-shadow .15s;}',
      '.padelero-btn:hover{transform:translateY(-2px);box-shadow:0 6px 28px rgba(0,0,0,0.3);}',
      '.padelero-modal{display:none;position:fixed;inset:0;z-index:2147483646;',
      'background:rgba(0,0,0,0.55);align-items:center;justify-content:center;}',
      '.padelero-modal.open{display:flex;}',
      '.padelero-frame-wrap{background:#fff;border-radius:16px;overflow:hidden;',
      'width:min(480px,95vw);height:min(640px,90vh);position:relative;',
      'box-shadow:0 20px 60px rgba(0,0,0,0.4);}',
      '.padelero-close{position:absolute;top:10px;right:12px;background:rgba(0,0,0,0.08);',
      'border:none;border-radius:50%;width:32px;height:32px;font-size:18px;cursor:pointer;',
      'display:flex;align-items:center;justify-content:center;z-index:1;color:#333;}',
      '.padelero-iframe{width:100%;height:100%;border:none;}'
    ].join('');
    document.head.appendChild(css);

    var fab = document.createElement('div');
    fab.className = 'padelero-fab';

    var btn = document.createElement('button');
    btn.className = 'padelero-btn';
    btn.textContent = '🎾 ' + texto;
    fab.appendChild(btn);
    document.body.appendChild(fab);

    var modal = document.createElement('div');
    modal.className = 'padelero-modal';
    modal.innerHTML = [
      '<div class="padelero-frame-wrap">',
      '<button class="padelero-close" aria-label="Cerrar">✕</button>',
      '<iframe class="padelero-iframe" src="' + embedUrl + '" allow="payment" loading="lazy"></iframe>',
      '</div>'
    ].join('');
    document.body.appendChild(modal);

    btn.addEventListener('click', function () {
      modal.classList.add('open');
    });
    modal.querySelector('.padelero-close').addEventListener('click', function () {
      modal.classList.remove('open');
    });
    modal.addEventListener('click', function (e) {
      if (e.target === modal) modal.classList.remove('open');
    });
  }

  function renderInline(embedUrl, color, texto) {
    var css = document.createElement('style');
    css.textContent = [
      '.padelero-inline{width:100%;border-radius:16px;overflow:hidden;',
      'box-shadow:0 4px 24px rgba(0,0,0,0.12);border:1px solid #e5e7eb;}',
      '.padelero-inline iframe{width:100%;height:640px;border:none;display:block;}'
    ].join('');
    document.head.appendChild(css);

    var container = document.createElement('div');
    container.className = 'padelero-inline';
    container.innerHTML = '<iframe src="' + embedUrl + '" allow="payment" loading="lazy"></iframe>';

    // Insert after script tag
    currentScript.parentNode.insertBefore(container, currentScript.nextSibling);
  }

  // Load config from API, fall back to defaults
  fetch(PADELERO_BASE + '/api/widget/config/' + encodeURIComponent(clubSlug))
    .then(function (r) { return r.ok ? r.json() : {}; })
    .then(function (cfg) { init(cfg || {}); })
    .catch(function () { init({}); });
})();
