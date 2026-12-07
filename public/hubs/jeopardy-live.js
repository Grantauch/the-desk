/* Lesson Press Live client. On thelessonpress.com the Jeopardy V3 pages and the buzzer page use the Lesson Press
   room server (Grantauch/Command-Center accounts/live.mjs) instead of Firebase. It answers the small part of the
   Firebase database API the pages call: ref, get, set, update, remove, push, onValue and serverTimestamp, plus
   .info/connected and .info/serverTimeOffset. On grant-desk.com this file does nothing and the pages keep Firebase.

   Opening a room or saving a cloud board needs the teacher to be signed in to a Lesson Press account that owns the
   board. Students and the phone remote need nothing: they join with the room code. */
(function () {
  'use strict';
  var onStore = /(^|\.)thelessonpress\.com$/.test(location.hostname);
  if (!onStore && !window.JEP_RELAY_FORCE) return;
  var URL_WS = window.JEP_RELAY_URL || 'wss://vps-31bc39d8.vps.ovh.us/cc-accounts/live';
  var m = location.pathname.match(/\/hubs\/([a-z0-9-]+)\.html$/);
  var HUB = m ? m[1] : '';
  var NEEDS_TICKET = HUB && HUB !== 'jeopardy-buzz';

  // Who this page is to the room. The teacher's computer keeps one id (so a refreshed game finds its room again);
  // a student's id lasts for the tab, as Firebase's session sign-in did, so two tabs are two players.
  var memKey = '';
  function clientKey() {
    var store = null, k = memKey;
    try { store = NEEDS_TICKET ? window.localStorage : window.sessionStorage; k = store.getItem('lp-live-key') || k; } catch (e) { store = null; }
    if (!/^[A-Za-z0-9_-]{22,64}$/.test(k)) {
      var a = new Uint8Array(24); crypto.getRandomValues(a);
      k = btoa(String.fromCharCode.apply(null, a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      try { if (store) store.setItem('lp-live-key', k); } catch (e) { /* private window: this page only */ }
    }
    memKey = k;
    return k;
  }

  var TEXT = {
    signin: 'Sign in to your Lesson Press account on this computer to open a live room. Open thelessonpress.com/classroom in another tab, sign in, then press Go live again.',
    not_owned: 'Live rooms come with this board. Buy it at thelessonpress.com, then open it again.',
    too_many_rooms: 'You already have 8 live rooms open. End one of them first.',
    server_full: 'The live server is full right now. Try again in a few minutes.',
    too_many_boards: 'Your account already holds 200 cloud boards.',
    room_full: 'This room is full.',
    offline: 'Could not reach the game server. Check the Wi-Fi and try again.',
    free_board: 'Cloud boards come with a Lesson Press review game. This board saves in this browser instead.'
  };
  // ticketPaid: the account owns a paid board, not only a free one. Free boards play live only as written.
  var ticket = '', ticketWhy = '', ticketPaid = false;
  function getTicket() {
    if (!NEEDS_TICKET) return Promise.resolve();
    return fetch('/api/account/live/ticket?hub=' + encodeURIComponent(HUB), { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (b) {
          if (r.ok && b.ticket) { ticket = b.ticket; ticketWhy = ''; ticketPaid = b.paid !== false; return; }
          if (r.status === 401) ticketWhy = 'signin';
          else if (r.status === 403) { ticketWhy = 'not_owned'; if (b.error) TEXT.not_owned = b.error; }
        });
      }, function () { /* keep the ticket we had */ });
  }

  function failure(code) {
    var e = new Error(code === 'permission_denied' ? 'PERMISSION_DENIED: Permission denied' : code);
    e.code = code === 'permission_denied' ? 'PERMISSION_DENIED' : code;
    var why = code === 'host_only' ? (ticketWhy || (ticket ? '' : 'signin')) : code;
    if (TEXT[why]) e.relay = TEXT[why];
    else if (code === 'host_only') e.relay = TEXT.signin;
    return e;
  }

  var ws = null, ready = false, uid = '', offset = 0, seq = 0, sidN = 0;
  var pending = {};      // id -> {ok, no, msg}, sent and waiting for an answer
  var queue = [];        // messages waiting for the connection
  var subs = {};         // sid -> {path, cb, err, last}
  var info = { connected: [], serverTimeOffset: [] };
  var lastHeard = 0, looking = null, backoff = 500, timer = null, firstOpen = null, F = null;

  function snap(v) { return { val: function () { return v === undefined ? null : v; }, exists: function () { return v !== null && v !== undefined; } }; }
  function tellInfo(name, v) { info[name].slice().forEach(function (cb) { try { cb(snap(v)); } catch (e) { console.error(e); } }); }

  function connect() {
    clearTimeout(timer);
    getTicket().then(function () {
      var sock;
      try { sock = new WebSocket(URL_WS); } catch (e) { return retry(); }
      ws = sock; ready = false;
      var t0 = Date.now();
      sock.onopen = function () { sock.send(JSON.stringify({ op: 'hello', key: clientKey(), ticket: ticket || undefined, t: t0 })); };
      sock.onmessage = function (ev) {
        lastHeard = Date.now();
        var msg; try { msg = JSON.parse(ev.data); } catch (e) { return; }
        if (msg.op === 'ready') {
          uid = msg.uid; offset = msg.now - (t0 + Date.now()) / 2; ready = true; backoff = 500;
          if (F) { F.uid = uid; F.offset = offset; F.connected = true; }
          Object.keys(subs).forEach(function (sid) { sock.send(JSON.stringify({ op: 'sub', sid: sid, path: subs[sid].path })); });
          var q = queue; queue = [];
          q.forEach(function (x) { sock.send(JSON.stringify(x)); });
          tellInfo('serverTimeOffset', offset); tellInfo('connected', true);
          if (firstOpen) { var f = firstOpen; firstOpen = null; f.ok(); }
        } else if (msg.op === 'res') {
          var p = pending[msg.id]; if (!p) return; delete pending[msg.id];
          if (msg.ok) p.ok(msg.val === undefined ? null : msg.val);
          else if (msg.err === 'host_only' && NEEDS_TICKET) {
            // Opened the page before signing in or buying: look again. A ticket that comes back goes to the room
            // server before the next request, so Go live works without reloading the page.
            if (!looking) looking = getTicket().then(function () {
              looking = null;
              if (ticket && ws === sock && ready) sock.send(JSON.stringify({ op: 'auth', ticket: ticket }));
            });
            looking.then(function () { p.no(failure('host_only')); });
          } else p.no(failure(msg.err || 'error'));
        } else if (msg.op === 'val') {
          var s = subs[msg.sid]; if (!s) return;
          var j = JSON.stringify(msg.val === undefined ? null : msg.val);
          if (j === s.last) return; s.last = j;
          try { s.cb(snap(msg.val === undefined ? null : msg.val)); } catch (e) { console.error(e); }
        } else if (msg.op === 'cancel') {
          var c = subs[msg.sid]; if (!c) return; delete subs[msg.sid];
          if (c.err) { try { c.err(failure(msg.err || 'permission_denied')); } catch (e) { console.error(e); } }
        }
      };
      sock.onclose = function () {
        if (ws !== sock) return;
        var was = ready; ready = false; ws = null;
        queue = [];
        Object.keys(pending).forEach(function (id) { var p = pending[id]; delete pending[id]; p.no(failure('offline')); });
        if (F) F.connected = false;
        if (was) tellInfo('connected', false);
        if (firstOpen) { var f = firstOpen; firstOpen = null; f.no(failure('offline')); return; }
        retry();
      };
      sock.onerror = function () { try { sock.close(); } catch (e) { /* closing */ } };
    });
  }
  function retry() { clearTimeout(timer); timer = setTimeout(connect, backoff); backoff = Math.min(backoff * 2, 8000); }
  setInterval(function () {
    if (!ws || !ready) return;
    if (Date.now() - lastHeard > 45000) { try { ws.close(); } catch (e) { /* gone */ } return; }
    ws.send(JSON.stringify({ op: 'ping' }));
  }, 20000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !ws && F) { backoff = 500; connect(); } });

  function request(op, path, val) {
    return new Promise(function (ok, no) {
      var id = ++seq, msg = { op: op, id: id, path: path };
      if (val !== undefined) msg.val = val;
      pending[id] = { ok: ok, no: no };
      if (ws && ready && ws.readyState === 1) ws.send(JSON.stringify(msg));
      else if (queue.length < 400) queue.push(msg);
      else { delete pending[id]; no(failure('offline')); }
    });
  }
  function norm(p) { return String(p || '').replace(/^\/+|\/+$/g, ''); }
  function pushId() {
    var a = new Uint8Array(9); crypto.getRandomValues(a);
    return '-' + Date.now().toString(36) + btoa(String.fromCharCode.apply(null, a)).replace(/\+/g, '-').replace(/\//g, '_');
  }
  function ref(p) { p = norm(p); return { path: p, key: p.split('/').pop() || null, toString: function () { return p; } }; }

  var D = {
    ref: function (db, p) { return ref(p); },
    serverTimestamp: function () { return { '.sv': 'timestamp' }; },
    push: function (r) { return ref(r.path + '/' + pushId()); },
    set: function (r, v) { return request('set', r.path, v === undefined ? null : v).then(function () {}); },
    update: function (r, v) { return request('update', r.path, v).then(function () {}); },
    remove: function (r) { return request('remove', r.path).then(function () {}); },
    get: function (r) {
      if (r.path === '.info/connected') return Promise.resolve(snap(ready));
      if (r.path === '.info/serverTimeOffset') return Promise.resolve(snap(offset));
      return request('get', r.path).then(snap);
    },
    onValue: function (r, cb, err) {
      var name = r.path === '.info/connected' ? 'connected' : r.path === '.info/serverTimeOffset' ? 'serverTimeOffset' : '';
      if (name) {
        info[name].push(cb);
        setTimeout(function () { cb(snap(name === 'connected' ? ready : offset)); }, 0);
        return function () { var i = info[name].indexOf(cb); if (i >= 0) info[name].splice(i, 1); };
      }
      var sid = 's' + (++sidN);
      subs[sid] = { path: r.path, cb: cb, err: err, last: undefined };
      if (ws && ready && ws.readyState === 1) ws.send(JSON.stringify({ op: 'sub', sid: sid, path: r.path })); // otherwise sent on connect
      return function () { if (!subs[sid]) return; delete subs[sid]; if (ws && ready) ws.send(JSON.stringify({ op: 'unsub', sid: sid })); };
    }
  };

  var opening = null;
  function open() {
    if (opening) return opening;
    opening = new Promise(function (ok, no) {
      firstOpen = { ok: function () { F = { D: D, db: null, uid: uid, offset: offset, connected: true, relay: true, ref: function (p) { return ref(p); } }; ok(F); }, no: function (e) { opening = null; no(e); } };
      connect();
    });
    return opening;
  }

  window.JEP_RELAY = { open: open, buzz: location.host + '/buzz', origin: location.origin, hub: HUB, paid: function () { return Boolean(ticket) && ticketPaid; } };
})();
