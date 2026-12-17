/*
 * the desk · living-canvas.js
 *
 * Shared HTML-in-Canvas for StoryHubs. Load it once, near the end of the page:
 *   <script src="/hubs/living-canvas.js" defer></script>
 *
 * HTML-in-Canvas lets a <canvas layoutsubtree> draw a real piece of the page
 * (text, pictures, buttons) and then paint over it. The text stays real text,
 * so screen readers, Read aloud, desk-save.js and text selection still work.
 * Where a browser cannot do it, nothing changes and the plain page is the
 * whole lesson. Add #flat to the address to force the plain page.
 *
 * Two ways to use it.
 *
 * 1. With data attributes, no code. Put one on the element to light:
 *      <div class="doc" data-living="lamp">...</div>
 *        A pool of light follows the reader's pointer (or drifts when no one
 *        is pointing). Good for documents read by candle, flashlight or lamp.
 *        data-living-tint="#fff6e2,#a98358,#3a2816" sets the light, middle and
 *        shadow colours.
 *      <div class="doc" data-living="reveal">...</div>
 *        The first time it scrolls into view the page appears from top to
 *        bottom, like ink rising or a print coming up in the developer.
 *        data-living-tint="#2b1d12" sets the colour of the wet edge.
 *    Pick the effect that belongs to the story's own world (its Story DNA),
 *    not the one that looks most impressive.
 *
 * 2. From a hub's own script, for an effect made for that story:
 *      LivingCanvas.paint2d({ el, draw: function (ctx, f) { ... } })
 *        f has W, H, t (seconds), ptr {x, y, on}, reduce, drawEl(dx, dy).
 *        Call f.drawEl() to draw the real element, then paint over it.
 *        Return true from draw() while the effect is still moving.
 *      LivingCanvas.webgl({ el, fs, ... })
 *        Runs a fragment shader over the element (the core first written for
 *        old enough). fs uses uT (the element), uP (previous snapshot), uRes,
 *        uTime and uPtr.
 *    Both return null when the browser cannot do it. Always keep the plain
 *    element readable on its own.
 *
 * Every effect honours prefers-reduced-motion. Nothing is sent anywhere.
 */
(function () {
  'use strict';
  if (window.LivingCanvas) return;

  var FLAT = /[#&](flat|fallback)\b/.test(location.hash);
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  var support = (function () {
    var out = { ctx2d: null, webgl: false };
    if (FLAT) return out;
    try {
      var cp = HTMLCanvasElement.prototype;
      var paint = 'requestPaint' in cp || 'onpaint' in cp;
      var c2 = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
      if (paint && c2) out.ctx2d = 'drawElementImage' in c2 ? 'drawElementImage' : ('drawElement' in c2 ? 'drawElement' : null);
      var GP = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype;
      out.webgl = !!(paint && GP && ('texElementSubImage2D' in GP || 'texElementImage2D' in GP));
    } catch (e) {}
    return out;
  })();

  var styled = false;
  // The canvas takes the element's place in the layout: its width limit and outer margins.
  // The element itself is sized border-box inside the canvas, so its padding still fits.
  function place(el, c) {
    var cs = getComputedStyle(el);
    if (cs.maxWidth !== 'none') {
      var extra = cs.boxSizing === 'content-box'
        ? ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'].reduce(function (n, k) { return n + (parseFloat(cs[k]) || 0); }, 0)
        : 0;
      c.style.maxWidth = extra ? 'calc(' + cs.maxWidth + ' + ' + extra + 'px)' : cs.maxWidth;
    }
    ['marginTop', 'marginRight', 'marginBottom', 'marginLeft'].forEach(function (k) { c.style[k] = cs[k]; });
    if (cs.marginLeft === cs.marginRight && parseFloat(cs.marginLeft) > 0) { c.style.marginLeft = c.style.marginRight = 'auto'; }
    el.style.boxSizing = 'border-box';
    if (!styled) {
      styled = true;
      var css = document.createElement('style');
      css.textContent = 'canvas.living-canvas,canvas.hic{display:block;width:100%}canvas.living-canvas>[drawable],canvas.hic>[drawable]{margin:0}';
      document.head.appendChild(css);
    }
  }
  function wrap(el, cls, label) {
    var home = el.parentNode;
    var c = document.createElement('canvas');
    place(el, c);
    c.setAttribute('content', 'drawable');
    c.setAttribute('layoutsubtree', '');
    c.className = cls;
    if (label) c.setAttribute('aria-label', label);
    home.insertBefore(c, el);
    c.appendChild(el);
    el.setAttribute('drawable', '');
    return { home: home, canvas: c };
  }

  /* ---------------------------------------------------------------- 2D core */
  function paint2d(opts) {
    if (!support.ctx2d || !opts || !opts.el || !opts.el.parentNode) return null;
    var el = opts.el, w, ctx;
    try {
      w = wrap(el, 'living-canvas' + (opts.className ? ' ' + opts.className : ''), opts.label);
      ctx = w.canvas.getContext('2d');
      if (!ctx || typeof ctx[support.ctx2d] !== 'function') throw new Error('no 2d draw');
    } catch (e) {
      if (w) { el.removeAttribute('drawable'); el.style.boxSizing = ''; w.home.insertBefore(el, w.canvas); w.canvas.remove(); }
      return null;
    }
    var cv = w.canvas, home = w.home;
    var W = 1, H = 1, dpr = 1, painted = 0, dead = false, visible = false, moving = true;
    var t0 = performance.now();
    var ptr = { x: 0.5, y: 0.4, on: false, last: 0 };
    var f = {
      W: 1, H: 1, t: 0, ptr: ptr, reduce: reduce, first: true,
      drawEl: function (dx, dy) { ctx[support.ctx2d](el, dx || 0, dy || 0); }
    };

    function ask() { if (!dead && visible && cv.requestPaint) try { cv.requestPaint(); } catch (e) {} }
    function size() {
      if (dead) return;
      W = Math.max(1, cv.clientWidth || home.clientWidth);
      el.style.width = W + 'px';
      H = Math.max(1, el.offsetHeight);
      cv.style.height = H + 'px';
      dpr = Math.min(2, window.devicePixelRatio || 1);
      var pw = Math.round(W * dpr), ph = Math.round(H * dpr);
      if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
      ask();
    }
    function pos(e) {
      var r = cv.getBoundingClientRect();
      ptr.x = (e.clientX - r.left) / r.width; ptr.y = (e.clientY - r.top) / r.height;
      ptr.on = true; ptr.last = performance.now(); ask();
    }
    cv.addEventListener('pointermove', pos);
    cv.addEventListener('pointerdown', pos);
    cv.addEventListener('pointerleave', function () { ptr.on = false; ask(); });

    cv.onpaint = function () {
      if (dead) return;
      try {
        f.W = W; f.H = H; f.t = (performance.now() - t0) / 1000;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        moving = !!opts.draw(ctx, f);
        f.first = false;
        // A faint final copy keeps the real element's links and buttons where they are drawn.
        ctx.globalAlpha = 0.003; f.drawEl(); ctx.globalAlpha = 1;
        painted++;
      } catch (err) { undo(err); }
    };

    function undo(err) {
      if (dead) return;
      dead = true;
      try { if (err) console.info('[living-canvas] plain page:', err && err.message || err); } catch (e) {}
      el.removeAttribute('drawable'); el.style.width = ''; el.style.boxSizing = '';
      home.insertBefore(el, cv); cv.remove();
      if (opts.onFallback) opts.onFallback();
    }

    if ('ResizeObserver' in window) new ResizeObserver(function () { if (Math.abs(el.offsetHeight - H) > 1 || Math.abs(cv.clientWidth - W) > 1) size(); }).observe(home);
    addEventListener('resize', size);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible && opts.onVisible) opts.onVisible();
        ask();
      }).observe(cv);
    } else visible = true;
    (function loop() { if (dead) return; if (visible && moving) ask(); requestAnimationFrame(loop); })();
    size();
    setTimeout(function () { if (!painted && visible) undo('no paint event'); }, 3500);

    return { canvas: cv, el: el, ask: ask, undo: undo, live: function () { return !dead; }, frame: f };
  }

  /* ---------------------------------------------------------------- WebGL core
     Puts one real HTML element inside a <canvas>, draws it into a WebGL texture every time
     the browser repaints it, and runs the hub's own fragment shader over it.
     opts: el, fs (fragment shader body using uT, uP, uRes, uTime, uPtr), label, names,
     uniforms(gl,u,W,H), busy(), onPtr(x,y,on), tex (texture scale), onFallback() */
  function webgl(opts) {
    if (!support.webgl || !opts || !opts.el) return null;
    var el = opts.el, home = el.parentNode;
    var c = document.createElement('canvas');
    place(el, c);
    c.setAttribute('content', 'drawable'); c.setAttribute('layoutsubtree', '');
    c.className = 'hic'; c.setAttribute('aria-label', opts.label || '');
    var gl = c.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: false });
    if (!gl) return null;
    var VS = '#version 300 es\nout vec2 vUv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUv=vec2(p.x,1.0-p.y);gl_Position=vec4(p*2.0-1.0,0.0,1.0);}';
    var FS = '#version 300 es\nprecision highp float;\nin vec2 vUv;out vec4 o;uniform sampler2D uT,uP;uniform vec2 uRes;uniform float uTime;uniform vec3 uPtr;\n' + opts.fs;
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    var P;
    try { P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); }
    catch (e) { console.warn('[living-canvas]', e); return null; }
    var U = {};
    ['uT', 'uP', 'uRes', 'uTime', 'uPtr'].concat(opts.names || []).forEach(function (n) { U[n] = gl.getUniformLocation(P, n); });
    var vao = gl.createVertexArray();
    function mk() {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    var texs = [mk(), mk()], cur = 0, tex = texs[0], sizes = [[0, 0], [0, 0]], hasPrev = false;

    el.setAttribute('drawable', ''); home.insertBefore(c, el); c.appendChild(el);
    var api = { sub: typeof gl.texElementSubImage2D === 'function', sig: 3, cfg: null, paints: 0, err: null };
    var W = 1, H = 1, dpr = 1, size = sizes[0], ready = false, dirty = true, t0 = performance.now(), ptr = [0, 0, 0], visible = true, dead = false;
    function layout() {
      var w = Math.max(1, (c.clientWidth || home.clientWidth));
      el.style.width = w + 'px';
      var h = Math.max(1, el.offsetHeight);
      W = w; H = h; dpr = Math.min(2, window.devicePixelRatio || 1);
      c.style.width = w + 'px'; c.style.height = h + 'px'; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      dirty = true; geom(); kick();
    }
    function geom() { try { if (typeof c.updateElementGeometry === 'function') c.updateElementGeometry(el, { canvasTransform: new DOMMatrix() }); } catch (e) {} }
    function alloc(w, h) { if (size[0] === w && size[1] === h) return; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); size[0] = w; size[1] = h; }
    function upload() {
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      try {
        if (api.sub) {
          var done = false;
          if (api.cfg !== false) {
            var TS = opts.tex || 1, tw = Math.round(W * dpr * TS), th = Math.round(H * dpr * TS); alloc(tw, th);
            try { gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, el, { width: tw, height: th }); done = true; if (api.cfg === null) { api.cfg = gl.getError() === gl.NO_ERROR; done = api.cfg; } }
            catch (e) { if (e instanceof TypeError) api.cfg = false; else throw e; }
          }
          if (!done) { var s = c.getElementImageDefaultSize(el); alloc(Math.max(1, Math.ceil(s.width)), Math.max(1, Math.ceil(s.height))); gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, el); }
        } else {
          if (api.sig === 3) { try { gl.texElementImage2D(gl.TEXTURE_2D, gl.RGBA8, el); } catch (e) { if (e instanceof TypeError) api.sig = 6; else throw e; } }
          if (api.sig === 6) gl.texElementImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, el);
          size[0] = size[1] = -1;
        }
        ready = true; dirty = false;
      } catch (e) { api.err = String(e); }
    }
    function draw() {
      if (dirty) upload();
      gl.viewport(0, 0, c.width, c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (!ready) return;
      gl.useProgram(P); gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, hasPrev ? texs[cur ^ 1] : tex); gl.uniform1i(U.uP, 1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.uT, 0);
      gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uTime, (performance.now() - t0) / 1000); gl.uniform3f(U.uPtr, ptr[0], ptr[1], ptr[2]);
      if (opts.uniforms) opts.uniforms(gl, U, W, H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function kick() { if (!dead && visible) try { c.requestPaint(); } catch (e) {} }
    c.addEventListener('paint', function (ev) {
      api.paints++;
      if (!ev.changedElements || ev.changedElements.length || !ready) dirty = true;
      geom(); draw();
      if (opts.busy && opts.busy()) kick();
    });
    function pos(e) { var r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    c.addEventListener('pointermove', function (e) { var p = pos(e); ptr = [p[0], p[1], 1]; if (opts.onPtr) opts.onPtr(p[0], p[1], 1); kick(); });
    c.addEventListener('pointerdown', function (e) { var p = pos(e); ptr = [p[0], p[1], 1]; if (opts.onPtr) opts.onPtr(p[0], p[1], 2); kick(); });
    c.addEventListener('pointerleave', function () { ptr[2] = 0; if (opts.onPtr) opts.onPtr(ptr[0], ptr[1], 0); kick(); });
    var armed = false;
    function arm() { if (armed) return; armed = true; setTimeout(function () { if (!api.paints || !ready) undo('no paint'); }, 4000); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) arm(); kick(); }).observe(c); else arm();
    if ('ResizeObserver' in window) new ResizeObserver(function () { if (Math.abs(el.offsetHeight - H) > 1 || Math.abs(c.clientWidth - W) > 1) layout(); }).observe(home);
    addEventListener('resize', layout);
    function undo(why) {
      if (dead) return; dead = true; console.info('[living-canvas] plain version:', why, api.err || '');
      el.style.width = ''; el.style.boxSizing = ''; el.removeAttribute('drawable'); home.insertBefore(el, c); c.remove(); if (opts.onFallback) opts.onFallback();
    }
    layout();
    function snap() { if (dead || !ready) return; cur ^= 1; tex = texs[cur]; size = sizes[cur]; hasPrev = true; dirty = true; kick(); }
    return { kick: kick, dirty: function () { dirty = true; kick(); }, snap: snap, api: api, canvas: c, undo: undo, live: function () { return !dead; }, size: function () { return [W, H]; } };
  }

  /* ---------------------------------------------------------------- presets */
  function tints(el, fallback) {
    var t = (el.getAttribute('data-living-tint') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    return fallback.map(function (d, i) { return t[i] || d; });
  }

  var presets = {
    // A pool of light that follows the reader.
    lamp: function (el) {
      var col = tints(el, ['#fff6e2', '#a98358', '#3a2816']);
      var lx = 0.5, ly = 0.4;
      return paint2d({
        el: el, className: 'living-lamp',
        draw: function (ctx, f) {
          var s = f.t, p = f.ptr;
          var tx = p.x, ty = p.y;
          if (!p.on || performance.now() - p.last > 2600) { tx = 0.5 + 0.3 * Math.sin(s * 0.31); ty = 0.42 + 0.2 * Math.sin(s * 0.23 + 1); }
          var k = f.reduce ? 1 : 0.12; lx += (tx - lx) * k; ly += (ty - ly) * k;
          if (f.reduce) { lx = 0.5; ly = 0.4; }
          f.drawEl();
          var x = lx * f.W, y = ly * f.H, R = Math.max(f.W, f.H) * 0.8 * (f.reduce ? 1 : 0.96 + 0.03 * Math.sin(s * 9.3));
          ctx.save(); ctx.globalCompositeOperation = 'multiply';
          var g = ctx.createRadialGradient(x, y, 0, x, y, R);
          g.addColorStop(0, col[0]); g.addColorStop(0.35, col[0]); g.addColorStop(0.7, col[1]); g.addColorStop(1, col[2]);
          ctx.fillStyle = g; ctx.fillRect(0, 0, f.W, f.H); ctx.restore();
          return !f.reduce;
        }
      });
    },
    // The page appears from top to bottom the first time it is seen.
    reveal: function (el) {
      var edgeCol = tints(el, ['#2b1d12'])[0];
      var started = 0;
      var h = paint2d({
        el: el, className: 'living-reveal',
        onVisible: function () { if (!started) started = performance.now(); },
        draw: function (ctx, f) {
          var amt = f.reduce ? 1 : (started ? Math.min(1, (performance.now() - started) / 1600) : 0);
          if (amt >= 1) { f.drawEl(); return false; }
          var edge = amt * (f.H + 40) - 20;
          ctx.save(); ctx.beginPath(); ctx.rect(0, 0, f.W, Math.max(0, edge)); ctx.clip(); f.drawEl(); ctx.restore();
          // the wet edge where the page is still appearing
          var g = ctx.createLinearGradient(0, edge - 18, 0, edge + 2);
          g.addColorStop(0, 'transparent'); g.addColorStop(1, edgeCol);
          ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = g;
          ctx.fillRect(0, edge - 18, f.W, 20);
          ctx.restore();
          return true;
        }
      });
      return h;
    }
  };

  function auto() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-living]'), function (el) {
      if (el.__living) return;
      var p = presets[el.getAttribute('data-living')];
      if (!p) return;
      try { el.__living = p(el) || false; } catch (e) { el.__living = false; }
    });
    if (document.querySelector('canvas.living-canvas')) document.documentElement.classList.add('living-canvas-on');
  }

  window.LivingCanvas = { support: support, reduce: reduce, paint2d: paint2d, webgl: webgl, presets: presets, mount: auto, version: '1' };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto);
  else auto();
})();
