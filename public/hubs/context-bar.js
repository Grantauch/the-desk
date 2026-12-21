/*
 * the desk · context-bar.js
 *
 * The StoryHub context bar: Who, What, When and Where for the part of the
 * story the student is reading. Load it once, near the end of the page:
 *   <script src="/hubs/context-bar.js" defer></script>
 *
 * Mark each section of the story with the context it needs. Any of the four
 * can be left out; its button is greyed out while that section is on screen.
 *   <section data-who="Frederick Douglass, a self-freed abolitionist"
 *            data-what="A Fourth of July speech to an antislavery society"
 *            data-when="July 5, 1852"
 *            data-where="Corinthian Hall, Rochester, New York"
 *            data-title="What to the slave is the Fourth of July?">
 * data-title is the short name shown on the bar. Without it the section's
 * first h2 is used.
 *
 * Match the hub's look with CSS custom properties on :root or body:
 *   --ctx-bg, --ctx-ink, --ctx-line, --ctx-panel-bg, --ctx-panel-ink,
 *   --ctx-accent, --ctx-font, --ctx-panel-font
 *
 * The bar sits along the bottom of the screen. desk-save.js already lifts its
 * Read aloud and save controls above fixed bars, so nothing is covered.
 * Hubs that already have their own who/what/when/where bar (data-k or data-w) are left alone.
 * Nothing is sent anywhere.
 */
(function () {
  'use strict';
  if (window.__deskContextBar) return;
  window.__deskContextBar = { version: '1' };

  var KEYS = ['who', 'what', 'when', 'where'];
  var SEL = '[data-who],[data-what],[data-when],[data-where]';

  function start() {
    if (document.querySelector('[data-k="who"], [data-w="who"]') || document.getElementById('desk-context-bar')) return;
    var secs = Array.prototype.slice.call(document.querySelectorAll(SEL)).filter(function (s) {
      return !s.closest('#desk-context-bar') && s.tagName !== 'BUTTON';
    });
    if (!secs.length) return;

    var css = document.createElement('style');
    css.textContent = [
      '#desk-context-bar{position:fixed;left:0;right:0;bottom:0;z-index:2147482000;padding:10px clamp(10px,2.4vw,30px);background:var(--ctx-bg,rgba(18,18,20,.94));color:var(--ctx-ink,#f2efe8);border-top:1px solid var(--ctx-line,rgba(255,255,255,.18));font-family:var(--ctx-font,ui-monospace,SFMono-Regular,Menlo,monospace);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}',
      '#desk-context-bar .ctx-row{display:flex;align-items:center;justify-content:flex-end;gap:8px;max-width:1200px;margin:0 auto}',
      '#desk-context-bar .ctx-now{margin-right:auto;font-size:.78rem;line-height:1.2;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;padding-left:min(210px,22vw)}',
      '#desk-context-bar button{font:inherit;font-size:.8rem;line-height:1;letter-spacing:.06em;text-transform:uppercase;background:transparent;color:inherit;border:1px solid var(--ctx-line,rgba(255,255,255,.35));border-radius:4px;padding:10px 12px 9px;min-height:40px;cursor:pointer}',
      '#desk-context-bar button[aria-expanded=true]{background:var(--ctx-accent,#f2efe8);color:var(--ctx-bg,#121214);border-color:var(--ctx-accent,#f2efe8)}',
      '#desk-context-bar button[aria-disabled=true]{opacity:.4;cursor:default}',
      '#desk-context-bar button:focus-visible{outline:2px solid var(--ctx-accent,#f2efe8);outline-offset:2px}',
      '#desk-context-bar .ctx-panel{position:absolute;right:clamp(10px,2.4vw,30px);bottom:calc(100% + 8px);width:min(560px,calc(100vw - 20px));background:var(--ctx-panel-bg,#f2efe8);color:var(--ctx-panel-ink,#1a1714);padding:16px 18px;border-radius:6px;font:400 1rem/1.5 var(--ctx-panel-font,Georgia,serif);box-shadow:0 14px 40px rgba(0,0,0,.35)}',
      '#desk-context-bar .ctx-panel b{display:block;font:600 .75rem/1 var(--ctx-font,ui-monospace,monospace);letter-spacing:.14em;text-transform:uppercase;margin-bottom:8px;opacity:.7}',
      'body.has-desk-context-bar{padding-bottom:64px}',
      '@media (max-width:560px){#desk-context-bar .ctx-now{display:none}#desk-context-bar .ctx-row{justify-content:center}#desk-context-bar button{padding:9px 10px 8px;font-size:.72rem}}',
      '@media print{#desk-context-bar{display:none}body.has-desk-context-bar{padding-bottom:0}}'
    ].join('\n');
    document.head.appendChild(css);

    var bar = document.createElement('div');
    bar.id = 'desk-context-bar';
    bar.setAttribute('data-desk-skip', '');
    var panel = document.createElement('div');
    panel.className = 'ctx-panel';
    panel.id = 'desk-context-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-live', 'polite');
    var pk = document.createElement('b');
    var pv = document.createElement('span');
    panel.appendChild(pk);
    panel.appendChild(pv);
    var row = document.createElement('div');
    row.className = 'ctx-row';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'Context for the part you are reading');
    var now = document.createElement('span');
    now.className = 'ctx-now';
    row.appendChild(now);
    var buttons = KEYS.map(function (k) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-k', k);
      b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-controls', 'desk-context-panel');
      b.textContent = k.charAt(0).toUpperCase() + k.slice(1);
      row.appendChild(b);
      return b;
    });
    bar.appendChild(panel);
    bar.appendChild(row);
    document.body.appendChild(bar);
    document.body.classList.add('has-desk-context-bar');

    var cur = secs[0];
    var openK = null;

    function value(k) { return (cur && cur.getAttribute('data-' + k) || '').trim(); }
    function sync() {
      buttons.forEach(function (b) {
        var k = b.getAttribute('data-k');
        b.setAttribute('aria-expanded', String(k === openK));
        b.setAttribute('aria-disabled', String(!value(k)));
      });
      if (openK && !value(openK)) openK = null;
      if (!openK) { panel.hidden = true; return; }
      panel.hidden = false;
      pk.textContent = openK.charAt(0).toUpperCase() + openK.slice(1);
      pv.textContent = value(openK);
    }
    function setCur(s) {
      if (!s) return;
      cur = s;
      var h = s.querySelector('h2, h3');
      now.textContent = s.getAttribute('data-title') || (h ? h.textContent.trim() : '');
      sync();
    }

    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-k');
        if (!value(k)) return;
        openK = openK === k ? null : k;
        sync();
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && openK) { openK = null; sync(); }
    });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) setCur(e.target); });
      }, { rootMargin: '-45% 0px -50% 0px' });
      secs.forEach(function (s) { io.observe(s); });
    } else {
      addEventListener('scroll', function () {
        var mid = innerHeight / 2, best = secs[0];
        secs.forEach(function (s) { if (s.getBoundingClientRect().top < mid) best = s; });
        if (best !== cur) setCur(best);
      }, { passive: true });
    }
    setCur(secs[0]);
    window.__deskContextBar.current = function () { return cur; };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
