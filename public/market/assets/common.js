// Shared pieces for the student desk and the teacher console.

// The same pages run on grant-desk.com and on The Lesson Press. A page says which site it is on with
// data-market-* attributes on <html>; with none, these grant-desk.com defaults apply.
const d = (typeof document !== 'undefined' && document.documentElement?.dataset) || {};
export const SITE = {
  api: d.marketApi || '/market-api',
  brand: d.marketBrand || 'opening bell',
  dot: d.marketDot ?? '.',
  site: d.marketSite || 'the desk',
  student: d.marketStudent || '/market/',
  label: d.marketLabel || 'grant-desk.com/market',
  signin: d.marketSignin || 'password',
  account: d.marketAccount || '/api/account',
};
export const API = SITE.api;
/** The brand as page text, like "opening bell." */
export const brandText = () => SITE.brand + SITE.dot;

export function client(storage, key) {
  let token = storage.getItem(key) || '';
  const listeners = new Set();
  async function call(method, path, body) {
    let res;
    try {
      res = await fetch(API + path, {
        method,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
      });
    } catch {
      throw Object.assign(new Error('The market server could not be reached. Check the WiFi and try again.'), { code: 'OFFLINE', status: 0 });
    }
    let data = {};
    try { data = await res.json(); } catch { /* empty */ }
    if (!res.ok) {
      const error = Object.assign(new Error(data.error || 'Something went wrong. Try again.'), { code: data.code || 'ERROR', status: res.status });
      if (res.status === 401 && token) { setToken(''); listeners.forEach((fn) => fn(error)); }
      throw error;
    }
    return data;
  }
  function setToken(t) {
    token = t || '';
    if (token) storage.setItem(key, token); else storage.removeItem(key);
  }
  return {
    get: (p) => call('GET', p),
    post: (p, b = {}) => call('POST', p, b),
    patch: (p, b = {}) => call('PATCH', p, b),
    del: (p, b = {}) => call('DELETE', p, b),
    setToken,
    get token() { return token; },
    onSignedOut: (fn) => listeners.add(fn),
  };
}

// ---------------------------------------------------------------- format --
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
export const money = (dollars) => (dollars == null || Number.isNaN(dollars) ? '—' : usd.format(dollars));
export const moneyC = (c) => money(c == null ? null : c / 100);
export const money0C = (c) => (c == null ? '—' : usd0.format(c / 100));
export function price(p) {
  if (p == null) return '—';
  if (p >= 1) return usd.format(p);
  return '$' + p.toPrecision(3);
}
export function signedMoneyC(c) {
  if (c == null) return '—';
  const s = usd.format(Math.abs(c) / 100);
  return c > 0 ? `+${s}` : c < 0 ? `−${s}` : s;
}
export function pct(p, digits = 2) {
  if (p == null || Number.isNaN(p)) return '—';
  const s = Math.abs(p).toFixed(digits) + '%';
  return p > 0.0049 ? `+${s}` : p < -0.0049 ? `−${s}` : s;
}
export const tone = (v) => (v == null ? 'flat' : v > 0.0001 ? 'up' : v < -0.0001 ? 'down' : 'flat');
export function shares(n) {
  if (n == null) return '—';
  if (Number.isInteger(n)) return n.toLocaleString('en-US');
  return Number(n.toFixed(8)).toLocaleString('en-US', { maximumFractionDigits: 8 });
}
export const plural = (n, one, many = one + 's') => `${shares(n)} ${Math.abs(n) === 1 ? one : many}`;

const etTime = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' });
const etDay = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'long' });
const localDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const localDateTime = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
export const when = (t) => (t ? localDateTime.format(new Date(t)) : '—');
export const day = (t) => (t ? localDate.format(new Date(t)) : '—');
export function ago(t) {
  if (!t) return 'never';
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 90) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} hr ago`;
  return day(t);
}
export function marketLine(m) {
  if (!m) return '';
  if (m.state === 'open') return `Market open until ${etTime.format(new Date(m.closesAt))} ET${m.early ? ', closing early today' : ''}`;
  const opens = new Date(m.opensAt);
  const sameDay = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', dateStyle: 'short' });
  const today = sameDay.format(new Date()) === sameDay.format(opens);
  return `Market closed. Opens ${today ? 'today' : etDay.format(opens)} at ${etTime.format(opens)} ET`;
}

// ----------------------------------------------------------------- DOM --
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let toastTimer;
export function toast(text) {
  let el = document.querySelector('.toast');
  if (!el) { el = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(el); }
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4200);
}

export function openLayer(kind, content, { onClose, label = 'Details' } = {}) {
  const prev = document.activeElement;
  const scrim = h('div', { class: 'scrim' });
  const layer = h('div', { class: kind, role: 'dialog', 'aria-modal': 'true', 'aria-label': label });
  const close = () => {
    scrim.remove(); layer.remove();
    document.removeEventListener('keydown', onKey);
    onClose?.();
    prev?.focus?.();
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  scrim.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  layer.append(...[].concat(content(close)));
  document.body.append(scrim, layer);
  setTimeout(() => (layer.querySelector('[autofocus]') || layer.querySelector('button, input, select, textarea, [tabindex]'))?.focus(), 30);
  return close;
}

export const PALETTE = ['#ffb22e', '#45d483', '#7cc4ff', '#ff7b72', '#c79bff', '#f4e07a', '#5fd1c6', '#ff9f5a', '#9fb4c9', '#e58fd0'];

// ---------------------------------------------------------------- charts --
// series: [{ label, color, points: [{ t, v }], dashed }]
export function lineChart(host, series, { height = 240, fmtY = (v) => v.toFixed(2), fmtX = (t) => day(t), zero = null, area = true } = {}) {
  host.innerHTML = '';
  host.classList.add('chart');
  const all = series.flatMap((s) => s.points);
  if (all.length < 2) {
    host.append(h('div', { class: 'chart-empty' }, 'Not enough data to draw a chart yet.'));
    return;
  }
  // Draw at the width the chart really has on screen, so labels stay 11px on a phone and on a projector.
  const shown = Math.round(host.getBoundingClientRect().width);
  const W = shown >= 260 ? shown : 800; const H = height; const L = 4; const T = 12; const B = 26;
  const ts = all.map((p) => p.t); const vs = all.map((p) => p.v);
  if (zero != null) vs.push(zero);
  let t0 = Math.min(...ts), t1 = Math.max(...ts);
  let v0 = Math.min(...vs), v1 = Math.max(...vs);
  if (v1 - v0 < 1e-9) { v0 -= 1; v1 += 1; }
  const pad = (v1 - v0) * 0.08; v0 -= pad; v1 += pad;
  if (t1 === t0) t1 = t0 + 1;
  const widest = Math.max(...[v0, v1, ...series.map((s) => s.points.at(-1)?.v ?? v0)].map((v) => String(fmtY(v)).length));
  const R = Math.max(58, Math.round(widest * 6.9 + 22));
  const x = (t) => L + ((t - t0) / (t1 - t0)) * (W - L - R);
  const y = (v) => T + (1 - (v - v0) / (v1 - v0)) * (H - T - B);
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', series.map((s) => `${s.label}: from ${fmtY(s.points[0]?.v ?? 0)} to ${fmtY(s.points.at(-1)?.v ?? 0)}`).join('. '));
  const add = (name, attrs) => { const e = document.createElementNS(ns, name); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); svg.append(e); return e; };
  const rows = H >= 200 ? 4 : 3;
  for (let i = 0; i <= rows; i++) {
    const v = v0 + ((v1 - v0) * i) / rows;
    add('line', { class: 'gridline', x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: '#1a1d22', 'stroke-width': 1 });
    const label = add('text', { class: 'ax', x: W - R + 10, y: y(v) + 4, fill: '#958d7e', 'font-size': 11 });
    label.textContent = fmtY(v);
  }
  if (zero != null && zero > v0 && zero < v1) add('line', { class: 'zero', x1: L, x2: W - R, y1: y(zero), y2: y(zero), stroke: '#4a4f58', 'stroke-dasharray': '3 4' });
  add('line', { class: 'gridline', x1: L, x2: W - R, y1: H - B, y2: H - B, stroke: '#2f343c' });
  const ticks = W >= 640 ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1];
  for (const i of ticks) {
    const t = t0 + (t1 - t0) * i;
    const label = add('text', { class: 'ax', x: Math.min(W - R - 4, Math.max(L, x(t))), y: H - 7, fill: '#958d7e', 'font-size': 11, 'text-anchor': i === 0 ? 'start' : i === 1 ? 'end' : 'middle' });
    label.textContent = fmtX(t);
  }
  series.forEach((s, idx) => {
    if (s.points.length < 2) return;
    const d = s.points.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
    if (area && idx === 0) {
      const gid = `g${Math.random().toString(36).slice(2)}`;
      const defs = add('defs', {});
      defs.innerHTML = `<linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity="0.22"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient>`;
      add('path', { d: `${d}L${x(s.points.at(-1).t)},${H - B}L${x(s.points[0].t)},${H - B}Z`, fill: `url(#${gid})` });
    }
    add('path', { d, fill: 'none', stroke: s.color, 'stroke-width': idx === 0 ? 2.2 : 1.6, 'stroke-dasharray': s.dashed ? '6 5' : 'none', 'stroke-linejoin': 'round' });
  });
  // A tag on the right edge with each line's latest value, nudged apart when two lines end close together.
  let lastTagY = -Infinity;
  series.map((s) => ({ s, p: s.points.at(-1) })).filter((e) => e.p).sort((a, b) => y(a.p.v) - y(b.p.v)).forEach(({ s, p }) => {
    add('circle', { cx: x(p.t), cy: y(p.v), r: 3.5, fill: s.color, stroke: '#060708', 'stroke-width': 2 });
    const ty = Math.max(y(p.v), lastTagY + 20);
    lastTagY = ty;
    add('rect', { x: W - R + 4, y: ty - 9, width: R - 4, height: 18, rx: 3, fill: s.color });
    const tag = add('text', { class: 'endtag', x: W - R + 10, y: ty + 4, fill: '#060708', 'font-size': 11, 'font-weight': 700 });
    tag.textContent = fmtY(p.v);
  });
  const cross = add('line', { class: 'cross', y1: T, y2: H - B, stroke: '#6a6f78', 'stroke-width': 1, visibility: 'hidden' });
  const dots = series.map((s) => add('circle', { r: 4, fill: s.color, visibility: 'hidden' }));
  host.append(svg);
  const tip = h('div', { class: 'tip', hidden: true });
  host.append(tip);
  const move = (clientX) => {
    const box = svg.getBoundingClientRect();
    const px = ((clientX - box.left) / box.width) * W;
    const t = t0 + ((px - L) / (W - L - R)) * (t1 - t0);
    const lines = [fmtX(t)];
    let shownX = null;
    series.forEach((s, i) => {
      if (!s.points.length) return;
      let best = s.points[0];
      for (const p of s.points) if (Math.abs(p.t - t) < Math.abs(best.t - t)) best = p;
      dots[i].setAttribute('cx', x(best.t)); dots[i].setAttribute('cy', y(best.v)); dots[i].setAttribute('visibility', 'visible');
      if (shownX == null) { shownX = x(best.t); lines[0] = fmtX(best.t); }
      lines.push(`${series.length > 1 ? s.label + ' ' : ''}${fmtY(best.v)}`);
    });
    cross.setAttribute('x1', shownX); cross.setAttribute('x2', shownX); cross.setAttribute('visibility', 'visible');
    tip.textContent = lines.join('  ·  ');
    tip.hidden = false;
    tip.style.left = `${Math.min(88, Math.max(12, (shownX / W) * 100))}%`;
  };
  const hide = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); dots.forEach((d) => d.setAttribute('visibility', 'hidden')); };
  svg.addEventListener('pointermove', (e) => move(e.clientX));
  svg.addEventListener('pointerleave', hide);
}

export function allocationBar(host, parts, total) {
  host.innerHTML = '';
  const bar = h('div', { class: 'alloc', role: 'img', 'aria-label': parts.map((p) => `${p.label} ${((p.value / total) * 100).toFixed(1)} percent`).join(', ') });
  const legend = h('div', { class: 'legend' });
  parts.forEach((p, i) => {
    const color = p.color || PALETTE[i % PALETTE.length];
    const share = total > 0 ? (p.value / total) * 100 : 0;
    bar.append(h('i', { style: { width: `${share}%`, background: color }, title: `${p.label} ${share.toFixed(1)}%` }));
    legend.append(h('span', {}, h('b', { style: { background: color } }), `${p.label} ${share.toFixed(1)}%`));
  });
  host.append(bar, legend);
}
