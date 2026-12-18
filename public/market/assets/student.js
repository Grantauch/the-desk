import {
  client, h, $, money, moneyC, money0C, price, signedMoneyC, pct, tone, shares, plural,
  when, day, ago, marketLine, toast, openLayer, lineChart, allocationBar, PALETTE, SITE, brandText,
} from './common.js';
import { articles, GLOSSARY } from './learn.js';

const api = client(sessionStorage, 'openingBell.student');
const app = $('#app');
const IDLE_MS = 20 * 60_000;

const state = {
  me: null,
  universe: null,
  sectors: {},
  tab: 'desk',
  confirmed: sessionStorage.getItem('openingBell.confirmed') === '1',
  filter: { q: '', group: 'all' },
  learn: 'game',
  pollTimer: null,
  idleTimer: null,
  signedOutNote: '',
};

api.onSignedOut(() => signOut('You were signed out. Sign in again with your class code and PIN.', false));

// ------------------------------------------------------------- sign in --
function gate(note = '') {
  stopTimers();
  document.title = `${brandText()} | ${SITE.site}`;
  const code = h('input', { type: 'text', class: 'code-input', id: 'code', name: 'code', maxlength: 5, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', required: true, autofocus: true, 'aria-describedby': 'code-help' });
  const pin = h('input', { type: 'password', class: 'pin-input', id: 'pin', name: 'pin', inputmode: 'numeric', maxlength: 8, autocomplete: 'off', required: true });
  const err = h('p', { class: 'err', role: 'alert' }, note);
  const go = h('button', { class: 'btn primary', type: 'submit', style: { width: '100%', marginTop: '6px' } }, 'Sign in');
  const fromUrl = new URLSearchParams(location.search).get('code');
  if (fromUrl) code.value = fromUrl.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
  const form = h('form', {
    async onsubmit(e) {
      e.preventDefault();
      err.textContent = '';
      go.disabled = true;
      try {
        const data = await api.post('/student/login', { code: code.value, pin: pin.value });
        api.setToken(data.token);
        state.me = data;
        state.confirmed = false;
        sessionStorage.removeItem('openingBell.confirmed');
        confirmScreen();
      } catch (error) {
        err.textContent = error.message;
        pin.value = '';
        (error.code === 'NO_CLASS' ? code : pin).focus();
      } finally {
        go.disabled = false;
      }
    },
  },
  h('label', { class: 'field', for: 'code' }, h('span', {}, 'Class code'), code, h('small', { id: 'code-help' }, 'Five letters. Your teacher puts it on the board.')),
  h('label', { class: 'field', for: 'pin' }, h('span', {}, 'Your PIN'), pin),
  go, err);
  app.replaceChildren(h('div', { class: 'gate' }, h('div', { class: 'box' },
    h('h1', { class: 'brand-title' }, SITE.brand, h('span', {}, SITE.dot)),
    h('p', { class: 'lede' }, 'A stock market for your class. Real prices, practice money.'),
    form,
  )));
  if (fromUrl) pin.focus();
}

function confirmScreen() {
  const m = state.me;
  const yes = h('button', { class: 'btn primary', autofocus: true, onclick: () => { state.confirmed = true; sessionStorage.setItem('openingBell.confirmed', '1'); start(); } }, 'Yes, that is me');
  const no = h('button', { class: 'btn ghost', onclick: () => signOut('', true) }, 'Not me');
  app.replaceChildren(h('div', { class: 'gate' }, h('div', { class: 'box' },
    h('h1', {}, 'is this you', h('span', {}, '?')),
    h('p', { class: 'lede', style: { fontSize: '20px', color: 'var(--text)' } }, m.student.name),
    h('p', { class: 'muted' }, `${m.class.name}. Account value ${moneyC(m.account.valueCents)}.`),
    h('div', { class: 'split', style: { marginTop: '18px', justifyContent: 'flex-start' } }, yes, no),
  )));
  setTimeout(() => yes.focus(), 20);
}

async function signOut(note = '', tellServer = true) {
  stopTimers();
  if (tellServer && api.token) { try { await api.post('/student/logout'); } catch { /* fine */ } }
  api.setToken('');
  sessionStorage.removeItem('openingBell.confirmed');
  state.me = null; state.universe = null; state.confirmed = false;
  document.querySelectorAll('.scrim, .drawer, .modal').forEach((e) => e.remove());
  gate(note);
}

function stopTimers() {
  clearInterval(state.pollTimer); state.pollTimer = null;
  clearTimeout(state.idleTimer); state.idleTimer = null;
}

function resetIdle() {
  if (!api.token) return;
  clearTimeout(state.idleTimer);
  state.idleTimer = setTimeout(() => signOut('You were signed out after 20 minutes without activity.'), IDLE_MS);
}
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => document.addEventListener(ev, resetIdle, { passive: true }));

// --------------------------------------------------------------- shell --
async function start() {
  resetIdle();
  app.replaceChildren(h('div', { class: 'loading' }, 'Opening your desk'));
  try {
    const [me, uni] = await Promise.all([api.get('/student/me'), api.get('/student/universe')]);
    state.me = me; state.universe = uni.items; state.sectors = uni.sectors;
  } catch (error) {
    if (error.status === 401) return;
    app.replaceChildren(h('div', { class: 'gate' }, h('div', { class: 'box' }, h('h1', {}, 'no signal', h('span', {}, '.')), h('p', { class: 'lede' }, error.message), h('button', { class: 'btn primary', onclick: start }, 'Try again'))));
    return;
  }
  render();
  state.pollTimer = setInterval(poll, 20_000);
}

let polling = false;
async function poll() {
  if (document.hidden || polling || !api.token) return;
  polling = true;
  try {
    state.me = await api.get('/student/me');
    if (Date.now() - (state.uniAt || 0) > 60_000) {
      state.universe = (await api.get('/student/universe')).items;
      state.uniAt = Date.now();
    }
    refreshBar();
    if (!document.querySelector('.drawer, .modal') && ['desk', 'market', 'orders'].includes(state.tab)) renderTab(false);
  } catch { /* the next poll tries again */ } finally {
    polling = false;
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && state.me && state.confirmed) poll(); });

function tabsFor() {
  const t = [['desk', 'My desk'], ['market', 'Market'], ['orders', 'Orders']];
  if (state.me.class.leaderboard !== 'hidden') t.push(['standings', 'Standings']);
  t.push(['learn', 'Learn']);
  return t;
}

function render() {
  const m = state.me;
  document.title = `${m.student.display} | ${brandText()}`;
  const tabs = h('nav', { class: 'tabs', role: 'tablist', 'aria-label': 'Sections' },
    tabsFor().map(([id, label]) => h('button', { role: 'tab', id: `tab-${id}`, 'aria-selected': String(state.tab === id), 'aria-controls': 'view', onclick: () => { state.tab = id; render(); } }, label)));
  app.replaceChildren(
    h('header', { class: 'bar' },
      h('a', { class: 'brand', href: SITE.student }, SITE.brand, h('b', {}, SITE.dot)),
      h('span', { id: 'mstatus', class: 'status' }),
      h('div', { id: 'strip', class: 'ticker-strip', 'aria-hidden': 'true' }),
      h('div', { class: 'who' }, h('span', {}, `${m.student.display} · ${m.class.name}`), h('button', { class: 'btn small ghost', onclick: () => signOut('') }, 'Sign out')),
    ),
    tabs,
    h('main', { id: 'view', role: 'tabpanel', 'aria-labelledby': `tab-${state.tab}` }),
  );
  refreshBar();
  renderTab(true);
}

function refreshBar() {
  const s = $('#mstatus');
  if (!s) return;
  const mk = state.me.market;
  s.className = `status ${mk.state}`;
  s.replaceChildren(h('i', { class: 'dot' }), marketLine(mk));
  const strip = $('#strip');
  if (strip && state.universe) {
    const picks = state.universe.filter((u) => u.price != null && ['SPY', 'QQQ', 'DIA', 'BTC-USD', 'AAPL', 'NVDA', 'F', 'GM', 'TSLA', 'MSFT', 'AMZN', 'NKE', 'KO'].includes(u.symbol));
    const item = (u) => h('span', {}, h('b', { class: 'amber' }, u.symbol), price(u.price), h('span', { class: tone(u.changePct) }, pct(u.changePct)));
    // Two copies side by side let the tape loop without a jump. A refresh swaps the numbers in place so the tape keeps moving.
    const tape = strip.querySelector('.tape') || strip.appendChild(h('div', { class: 'tape' }));
    tape.replaceChildren(...picks.map(item), ...picks.map(item));
    tape.style.setProperty('--tape-s', `${Math.max(30, picks.length * 5)}s`);
  }
}

function renderTab(scrollTop) {
  const view = $('#view');
  if (!view) return;
  const y = window.scrollY;
  view.replaceChildren(({ desk, market, orders, standings, learn })[state.tab]?.() || desk());
  if (!scrollTop) window.scrollTo(0, y);
}

function classNotes() {
  const c = state.me.class;
  const notes = [];
  if (c.ended) notes.push(h('div', { class: 'note bad' }, 'Trading is closed for this class. Your final results are below.'));
  else if (c.paused) notes.push(h('div', { class: 'note warn' }, 'Your teacher has paused trading. You can still look around and read.'));
  if (state.me.market.feed === 'down') notes.push(h('div', { class: 'note warn' }, 'Prices have not updated in a few minutes. Trading opens again when they do.'));
  return notes;
}

// ---------------------------------------------------------------- desk --
function desk() {
  const m = state.me; const a = m.account;
  const vsBench = a.benchmarkPct == null ? null : a.returnPct - a.benchmarkPct;
  const kpis = h('div', { class: 'kpi-row' },
    stat('Account value', money0C(a.valueCents), h('span', { class: tone(a.returnPct) }, `${pct(a.returnPct)} since you started`)),
    stat('Today', h('span', { class: tone(a.dayChangeCents) }, signedMoneyC(a.dayChangeCents)), 'Change in what you own today'),
    stat('Cash you can spend', money0C(a.availableCents), a.reservedCents ? `${moneyC(a.reservedCents)} set aside for waiting orders` : 'Not set aside for any order'),
    stat('S&P 500 since you started', h('span', { class: tone(a.benchmarkPct) }, pct(a.benchmarkPct)),
      vsBench == null ? 'Waiting for the first price' : vsBench >= 0 ? `You are ahead of it by ${Math.abs(vsBench).toFixed(2)} points` : `You are behind it by ${Math.abs(vsBench).toFixed(2)} points`),
    a.rank ? stat('Class rank', `${a.rank} of ${a.classSize}`, 'Ranked by return') : null,
  );

  const chartHost = h('div', {}, h('div', { class: 'loading' }, 'Drawing your chart'));
  api.get('/student/account-history').then((hist) => drawAccountChart(chartHost, hist)).catch(() => { chartHost.replaceChildren(h('div', { class: 'chart-empty' }, 'The chart could not load right now.')); });

  const holdings = a.positions.length
    ? h('div', { class: 'scroll-x' }, h('table', { class: 'holdings' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Holding'), h('th', { class: 'n' }, 'Shares'), h('th', { class: 'n' }, 'Price'), h('th', { class: 'n' }, 'Value'), h('th', { class: 'n' }, 'Paid'), h('th', { class: 'n' }, 'Gain'), h('th', { class: 'n' }, 'Today'))),
      h('tbody', {}, a.positions.map((p) => {
        const gp = p.costCents ? (p.gainCents / p.costCents) * 100 : 0;
        return h('tr', { class: 'click', tabindex: 0, onclick: () => openQuote(p.symbol), onkeydown: (e) => { if (e.key === 'Enter') openQuote(p.symbol); } },
          h('td', {}, h('div', { class: 'sym' }, p.symbol), h('div', { class: 'co' }, p.name)),
          h('td', { class: 'n' }, shares(p.shares)),
          h('td', { class: 'n' }, price(p.price)),
          h('td', { class: 'n' }, moneyC(p.valueCents)),
          h('td', { class: 'n' }, moneyC(p.costCents)),
          h('td', { class: `n ${tone(p.gainCents)}` }, signedMoneyC(p.gainCents), h('div', { class: 'faint' }, pct(gp))),
          h('td', { class: `n ${tone(p.dayChangeCents)}` }, signedMoneyC(p.dayChangeCents)));
      }))))
    : h('div', { class: 'empty' }, h('p', {}, 'You have not bought anything yet. Your money is all cash.'), h('button', { class: 'btn primary', onclick: () => { state.tab = 'market'; render(); } }, 'Look at the market'));

  const allocHost = h('div', {});
  const parts = [...a.positions].sort((x, y) => y.valueCents - x.valueCents);
  const shown = parts.slice(0, 7).map((p, i) => ({ label: p.symbol, value: p.valueCents, color: PALETTE[i] }));
  const rest = parts.slice(7).reduce((s, p) => s + p.valueCents, 0);
  if (rest > 0) shown.push({ label: 'Other', value: rest, color: '#6a6f78' });
  if (a.cashCents > 0) shown.push({ label: 'Cash', value: a.cashCents, color: '#3a3f47' });
  allocationBar(allocHost, shown, a.valueCents);

  const risk = h('div', { class: 'explain' });
  if (a.positions.length) {
    const drop = Math.round(a.investedCents * 0.2);
    const top = parts[0];
    const topPct = (top.valueCents / a.valueCents) * 100;
    risk.append(h('p', {}, `If everything you own fell 20 percent, your account would drop ${moneyC(drop)} to ${moneyC(a.valueCents - drop)}.`));
    risk.append(h('p', {}, `Your biggest holding is ${top.name} at ${topPct.toFixed(1)} percent of your account. If it fell 20 percent by itself, you would lose ${moneyC(Math.round(top.valueCents * 0.2))}.`));
    if (topPct > 33) risk.append(h('div', { class: 'note warn' }, `More than a third of your account is in one holding. A bad day for ${top.name} is a bad day for you.`));
    const sectors = new Set(a.positions.map((p) => state.universe?.find((u) => u.symbol === p.symbol)?.sector).filter(Boolean));
    risk.append(h('p', { class: 'muted' }, `You own ${plural(a.positions.length, 'holding')} across ${plural(sectors.size, 'sector')}.`));
  } else {
    risk.append(h('p', { class: 'muted' }, 'Cash cannot lose value here, but it cannot grow either.'));
  }

  const openOrders = a.openOrders.length
    ? h('div', {}, a.openOrders.map((o) => orderLine(o, true)))
    : h('p', { class: 'muted' }, 'No orders are waiting.');
  const recent = m.recent.length ? h('div', {}, m.recent.slice(0, 6).map((o) => orderLine(o, false))) : h('p', { class: 'muted' }, 'Your trades will show here.');

  return h('div', { class: 'stack' },
    ...classNotes(),
    kpis,
    h('div', { class: 'grid cols-2' },
      h('div', { class: 'stack' },
        panel('Your account against the S&P 500', chartHost),
        panel('What you own', holdings)),
      h('div', { class: 'stack' },
        panel('Where your money is', allocHost),
        panel('If prices fell', risk),
        panel('Waiting orders', openOrders),
        panel('Recent activity', recent))),
  );
}

function drawAccountChart(host, hist) {
  const start = hist.startingCents || 1;
  const pts = hist.points.map((p) => ({ t: Date.parse(`${p.day}T21:00:00Z`), v: (p.valueCents / Math.max(1, p.contributedCents) - 1) * 100 }));
  const bench = hist.benchmarkStart ? hist.points.filter((p) => p.benchmark).map((p) => ({ t: Date.parse(`${p.day}T21:00:00Z`), v: (p.benchmark / hist.benchmarkStart - 1) * 100 })) : [];
  host.replaceChildren();
  if (pts.length < 2) {
    host.append(h('div', { class: 'chart-empty' }, 'Your line starts drawing after your first full day of trading. Check back tomorrow.'),
      h('p', { class: 'muted', style: { margin: '0', fontSize: '14px' } }, `You started with ${moneyC(start)}. Right now you are at ${pct(pts.at(-1)?.v ?? 0)}.`));
    return;
  }
  const chart = h('div', {});
  host.append(chart, h('div', { class: 'legend' }, h('span', {}, h('b', { style: { background: PALETTE[0] } }), 'Your return'), bench.length ? h('span', {}, h('b', { style: { background: '#7cc4ff' } }), 'S&P 500') : null));
  lineChart(chart, [{ label: 'You', color: PALETTE[0], points: pts }, ...(bench.length ? [{ label: 'S&P 500', color: '#7cc4ff', points: bench, dashed: true }] : [])], { height: 220, fmtY: (v) => pct(v, 1), zero: 0 });
}

function orderLine(o, cancellable) {
  const name = nameOf(o.symbol);
  const verb = o.side === 'buy' ? 'Buy' : 'Sell';
  let text;
  if (o.status === 'filled') text = `${o.side === 'buy' ? 'Bought' : 'Sold'} ${plural(o.shares, 'share')} of ${name} at ${price(o.fillPrice)}`;
  else if (o.status === 'open') text = `${verb} ${plural(o.shares, 'share')} of ${name}${o.type === 'limit' ? ` if the price reaches ${price(o.triggerPrice)}` : o.type === 'stop' ? ` once the price crosses ${price(o.triggerPrice)}` : ' when the market opens'}`;
  else text = `${verb} ${plural(o.shares, 'share')} of ${name}, canceled`;
  return h('div', { style: { padding: '8px 0', borderBottom: '1px solid #1b1e23' } },
    h('div', { class: 'split', style: { flexWrap: 'nowrap', alignItems: 'baseline' } },
      h('span', { style: { minWidth: '0' } }, text),
      cancellable ? h('button', { class: 'btn small danger', onclick: () => cancel(o) }, 'Cancel') : h('span', { class: 'faint mono', style: { fontSize: '12.5px', whiteSpace: 'nowrap' } }, ago(o.filledAt || o.created))),
    o.status === 'filled' && o.realizedCents != null ? h('div', { class: `mono ${tone(o.realizedCents)}`, style: { fontSize: '13px' } }, `${o.realizedCents >= 0 ? 'Gain' : 'Loss'} on this sale ${signedMoneyC(o.realizedCents)}`) : null,
    o.status === 'canceled' && o.note ? h('div', { class: 'faint', style: { fontSize: '13px' } }, o.note) : null);
}

async function cancel(o) {
  try {
    state.me = { ...state.me, ...(await api.post(`/student/order/${o.id}/cancel`)) };
    toast('Order canceled. Any cash it held is free again.');
    renderTab(false);
  } catch (error) { toast(error.message); }
}

// -------------------------------------------------------------- market --
function nameOf(symbol) { return state.universe?.find((u) => u.symbol === symbol)?.name || symbol; }

function market() {
  const groups = [['all', 'All'], ['michigan', 'Michigan'], ...Object.entries(state.sectors).filter(([k]) => state.universe.some((u) => u.sector === k))];
  const list = h('div', { class: 'cards' });
  const search = h('input', { type: 'search', placeholder: 'Search by name or symbol', 'aria-label': 'Search companies', value: state.filter.q,
    oninput: (e) => { state.filter.q = e.target.value; fill(); } });
  const chips = h('div', { class: 'pill-list', role: 'group', 'aria-label': 'Filter by group' }, groups.map(([id, label]) => h('button', { class: 'chip', 'aria-pressed': String(state.filter.group === id), onclick: (e) => {
    state.filter.group = id;
    chips.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', 'false'));
    e.currentTarget.setAttribute('aria-pressed', 'true');
    fill();
  } }, label)));
  const lookup = state.me.class.allowAnySymbol ? h('form', { class: 'split', style: { gap: '8px', justifyContent: 'flex-start' }, onsubmit: (e) => { e.preventDefault(); const v = e.target.sym.value.trim(); if (v) openQuote(v.toUpperCase()); } },
    h('input', { type: 'text', name: 'sym', placeholder: 'Any US symbol, like COST', 'aria-label': 'Look up any US stock symbol', style: { maxWidth: '220px' } }), h('button', { class: 'btn small', type: 'submit' }, 'Look up')) : null;

  function fill() {
    const q = state.filter.q.trim().toLowerCase();
    const g = state.filter.group;
    const items = state.universe.filter((u) => (g === 'all' || (g === 'michigan' ? u.michigan : u.sector === g)) && (!q || u.symbol.toLowerCase().includes(q) || u.name.toLowerCase().includes(q)));
    list.replaceChildren(...(items.length ? items.map(card) : [h('div', { class: 'empty' }, 'Nothing on your class list matches that.')]));
  }
  fill();
  return h('div', { class: 'stack' }, ...classNotes(), h('div', { class: 'filters' }, search, chips, lookup), list);
}

function card(u) {
  return h('button', { class: 'card', onclick: () => openQuote(u.symbol), 'aria-label': `${u.name}, ${u.symbol}` },
    h('div', { class: 'row' }, h('span', { class: 'sym' }, u.symbol), kindTag(u)),
    h('div', { class: 'co' }, u.name),
    h('div', { class: 'row' }, h('span', { class: 'p' }, price(u.price)), h('span', { class: `mono ${tone(u.changePct)}` }, pct(u.changePct))));
}

function kindTag(u) {
  if (u.kind === 'crypto') return h('span', { class: 'tag crypto' }, 'Crypto');
  if (u.kind === 'etf') return h('span', { class: 'tag fund' }, 'Fund');
  if (u.michigan) return h('span', { class: 'tag mi', title: `Based in ${u.michigan}, Michigan` }, u.michigan);
  return null;
}

// --------------------------------------------------------------- quote --
async function openQuote(symbol) {
  let data;
  try { data = await api.get(`/student/quote/${encodeURIComponent(symbol)}`); } catch (error) { toast(error.message); return; }
  openLayer('drawer', (close) => {
    const inner = h('div', { class: 'inner' });
    const q = data.quote;
    const top = h('div', { class: 'top' },
      h('div', {}, h('span', { class: 'sym', style: { fontSize: '18px' } }, q.symbol), ' ', h('span', { class: 'muted' }, q.name), ' ', kindTag(q)),
      h('button', { class: 'btn small', onclick: close }, 'Close'));
    paintQuote(inner, data, close);
    return [top, inner];
  }, { label: `${data.quote.name} quote`, onClose: () => renderTab(false) });
}

function paintQuote(inner, data, close) {
  const q = data.quote; const pos = data.position;
  const chg = q.price && q.previousClose ? q.price - q.previousClose : null;
  const chartHost = h('div', {});
  let range = '1M';
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Chart range' }, ['1D', '1W', '1M', '6M', '1Y', '5Y'].map((r) => h('button', { 'aria-pressed': String(r === range), onclick: (e) => {
    range = r; seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); loadChart();
  } }, r)));
  async function loadChart() {
    chartHost.replaceChildren(h('div', { class: 'chart-empty' }, 'Loading chart'));
    try {
      const hist = await api.get(`/student/history/${encodeURIComponent(q.symbol)}?range=${range}`);
      const pts = hist.points.map((p) => ({ t: p.t, v: p.c }));
      const fmtX = range === '1D' ? (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : range === '5Y' ? (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : day;
      const up = pts.length > 1 && pts.at(-1).v >= pts[0].v;
      lineChart(chartHost, [{ label: q.symbol, color: up ? '#45d483' : '#ff7b72', points: pts }], { height: 250, fmtY: (v) => price(v), fmtX });
      if (pts.length > 1) {
        const change = (pts.at(-1).v / pts[0].v - 1) * 100;
        chartHost.append(h('p', { class: 'muted', style: { margin: '8px 0 0', fontSize: '14px' } }, `Over this range ${q.name} went from ${price(pts[0].v)} to ${price(pts.at(-1).v)}, a change of ${pct(change)}.`));
      }
    } catch (error) {
      chartHost.replaceChildren(h('div', { class: 'chart-empty' }, error.message));
    }
  }
  loadChart();

  const yearBar = q.yearHigh && q.yearLow && q.price ? h('div', {},
    h('div', { class: 'range-bar' }, h('i', { style: { left: `calc(${Math.min(100, Math.max(0, ((q.price - q.yearLow) / Math.max(0.0001, q.yearHigh - q.yearLow)) * 100))}% - 1px)` } })),
    h('div', { class: 'range-ends' }, h('span', {}, `Low ${price(q.yearLow)}`), h('span', {}, `High ${price(q.yearHigh)}`))) : null;

  const left = h('div', { class: 'stack' },
    h('div', { class: 'quote-head' },
      h('span', { class: 'big' }, price(q.price)),
      chg != null ? h('span', { class: `chg ${tone(chg)}` }, `${chg >= 0 ? '+' : '−'}${price(Math.abs(chg))} (${pct(q.changePct)}) today`) : null),
    h('p', { class: 'faint mono', style: { margin: 0, fontSize: '12.5px' } }, q.time ? `Price as of ${when(q.time)}` : 'Price not available yet'),
    h('div', { class: 'split' }, h('span', {}), seg),
    chartHost,
    h('dl', { class: 'facts' },
      fact('Yesterday\'s close', price(q.previousClose)),
      fact('Today\'s range', q.dayLow && q.dayHigh ? `${price(q.dayLow)} to ${price(q.dayHigh)}` : '—'),
      pos ? fact('You own', plural(pos.shares, 'share')) : null,
      pos ? fact('Worth', moneyC(pos.valueCents)) : null,
      pos ? fact('Your gain', h('span', { class: tone(pos.gainCents) }, signedMoneyC(pos.gainCents))) : null,
      pos ? fact('You paid per share', price(pos.costCents / 100 / pos.shares)) : null),
    yearBar ? h('div', {}, h('h3', { class: 'faint mono', style: { fontSize: '11px', letterSpacing: '.08em', textTransform: 'uppercase', margin: '6px 0 0' } }, 'Past year range'), yearBar) : null,
    data.about ? panel('What it is', h('p', { style: { margin: 0 } }, data.about)) : null,
    data.money ? panel('How it makes money', h('p', { style: { margin: 0 } }, data.money)) : null,
  );

  const ticket = tradeTicket(data, close);
  inner.replaceChildren(h('div', { class: 'grid cols-2' }, left, ticket));
}

function fact(label, value) { return h('div', {}, h('dt', {}, label), h('dd', {}, value)); }

// -------------------------------------------------------------- ticket --
const TYPE_HELP = {
  market: 'Trades right away at the current price. If the market is closed, it waits for the next open.',
  limit: { buy: 'Buys only if the price drops to your limit or lower.', sell: 'Sells only if the price rises to your limit or higher.' },
  stop: { buy: 'Waits until the price rises to your stop, then buys at the next price.', sell: 'Waits until the price falls to your stop, then sells at the next price. Used to limit a loss.' },
};

function tradeTicket(data, close) {
  const c = state.me.class; const q = data.quote; const pos = data.position;
  const crypto = q.kind === 'crypto';
  const fractional = crypto || c.fractional;
  const t = { side: 'buy', type: 'market', mode: crypto ? 'dollars' : 'shares', plan: null };
  const body = h('div', { class: 'body ticket' });
  const box = h('section', { class: 'panel ticket-panel', 'aria-label': 'Trade' }, h('header', {}, h('h2', {}, `Trade ${q.symbol}`)), body);
  if (c.ended || c.paused) {
    body.append(h('p', { class: 'muted' }, c.ended ? 'Trading is closed for this class.' : 'Your teacher has paused trading for now.'));
    return box;
  }
  const amount = h('input', { type: 'number', min: 0, step: fractional ? 'any' : 1, inputmode: 'decimal', id: 'amt', 'aria-describedby': 'amt-help' });
  const trigger = h('input', { type: 'number', min: 0, step: '0.01', inputmode: 'decimal', id: 'trig', 'aria-describedby': 'trig-help' });
  const reason = h('textarea', { id: 'why', maxlength: 600, rows: 3, placeholder: 'Example: Ford sells more trucks every spring, and I think its next report will beat last year.' });
  const helpType = h('small', {});
  const helpAmt = h('small', { id: 'amt-help' });
  const out = h('div', { 'aria-live': 'polite' });
  const err = h('p', { class: 'err', role: 'alert' });
  const preview = h('button', { class: 'btn primary', type: 'button', onclick: doPreview, style: { width: '100%' } }, 'Review order');

  const sideSeg = segment('side', [['buy', 'Buy'], ['sell', 'Sell']], t.side, (v) => { t.side = v; sync(); });
  const typeSeg = c.advancedOrders ? segment('', [['market', 'Market'], ['limit', 'Limit'], ['stop', 'Stop']], t.type, (v) => { t.type = v; sync(); }) : null;
  const modeSeg = segment('', [['shares', 'Shares'], ['dollars', 'Dollars']], t.mode, (v) => { t.mode = v; sync(); });

  const trigField = h('label', { class: 'field', for: 'trig' }, h('span', { id: 'trig-label' }, 'Limit price'), trigger, h('small', { id: 'trig-help' }));
  const reasonField = c.requireReason ? h('label', { class: 'field', for: 'why' }, h('span', {}, 'Why are you making this trade?'), reason, h('small', {}, 'One or two sentences. Your teacher reads these.')) : null;

  [amount, trigger, reason].forEach((el) => el.addEventListener('input', () => { t.plan = null; out.replaceChildren(); err.textContent = ''; preview.hidden = false; }));

  function sync() {
    t.plan = null; out.replaceChildren(); err.textContent = ''; preview.hidden = false;
    helpType.textContent = t.type === 'market' ? TYPE_HELP.market : TYPE_HELP[t.type][t.side];
    trigField.hidden = t.type === 'market';
    $('#trig-label', trigField).textContent = t.type === 'limit' ? 'Limit price' : 'Stop price';
    $('#trig-help', trigField).textContent = q.price ? `Current price ${price(q.price)}.` : '';
    const avail = state.me.account.availableCents / 100;
    const ownedFree = pos ? pos.shares - (data.openOrders || []).filter((o) => o.side === 'sell').reduce((s, o) => s + o.shares, 0) : 0;
    if (t.mode === 'dollars') {
      amount.step = '0.01';
      helpAmt.textContent = t.side === 'buy' ? `You have ${money(avail)} to spend.` : `Your ${q.symbol} is worth about ${moneyC(pos?.valueCents || 0)}.`;
    } else {
      amount.step = fractional ? 'any' : '1';
      const most = q.price ? (fractional ? avail / q.price : Math.floor(avail / q.price)) : 0;
      helpAmt.textContent = t.side === 'buy'
        ? (q.price ? `At ${price(q.price)} a share, your cash buys up to ${shares(fractional ? Number(most.toFixed(4)) : most)} ${most === 1 ? 'share' : 'shares'}.` : '')
        : `You can sell up to ${shares(Math.max(0, ownedFree))} ${ownedFree === 1 ? 'share' : 'shares'}.`;
    }
    $('#amt-label', amtField).textContent = t.mode === 'dollars' ? `Dollars to ${t.side}` : `Shares to ${t.side}`;
    preview.className = `btn ${t.side === 'buy' ? 'buy' : 'sell'}`;
    preview.textContent = `Review ${t.side === 'buy' ? 'buy' : 'sell'} order`;
  }
  const amtField = h('label', { class: 'field', for: 'amt' }, h('span', { id: 'amt-label' }, 'Shares to buy'), amount, helpAmt);
  const maxBtn = h('button', { class: 'btn small ghost max', type: 'button', onclick: () => {
    if (t.side === 'sell' && pos) { t.mode = 'shares'; modeSeg.set('shares'); sync(); amount.value = String(Math.max(0, pos.shares - (data.openOrders || []).filter((o) => o.side === 'sell').reduce((s, o) => s + o.shares, 0))); }
    else if (q.price) { const avail = state.me.account.availableCents / 100 - (c.commission || 0); amount.value = t.mode === 'dollars' ? Math.max(0, avail).toFixed(2) : String(fractional ? Number((avail / q.price).toFixed(6)) : Math.max(0, Math.floor(avail / q.price))); }
    amount.dispatchEvent(new Event('input'));
  } }, 'Most I can');

  async function doPreview() {
    err.textContent = '';
    const req = request();
    if (!req) return;
    try {
      const { plan } = await api.post('/student/preview', req);
      t.plan = { plan, req };
      out.replaceChildren(explain(plan, q, pos, c), placeBtn());
      preview.hidden = true;
    } catch (error) { err.textContent = error.message; }
  }
  function request() {
    const v = Number(amount.value);
    if (!(v > 0)) { err.textContent = t.mode === 'dollars' ? 'Enter a dollar amount.' : 'Enter how many shares.'; amount.focus(); return null; }
    const r = { symbol: q.symbol, side: t.side, type: t.type, reason: reason.value };
    if (t.mode === 'dollars') r.dollars = v; else r.shares = v;
    if (t.type !== 'market') {
      const tp = Number(trigger.value);
      if (!(tp > 0)) { err.textContent = `Enter a ${t.type} price.`; trigger.focus(); return null; }
      r.triggerPrice = tp;
    }
    return r;
  }
  function placeBtn() {
    const btn = h('button', { class: `btn ${t.side === 'buy' ? 'buy' : 'sell'}`, style: { width: '100%' }, async onclick() {
      if (c.requireReason && reason.value.trim().length < 10) { err.textContent = 'Write a sentence about why you are making this trade.'; reason.focus(); return; }
      btn.disabled = true;
      try {
        const res = await api.post('/student/order', { ...t.plan.req, reason: reason.value });
        state.me = { ...state.me, ...res };
        const o = res.order;
        if (o.status === 'filled') toast(`${o.side === 'buy' ? 'Bought' : 'Sold'} ${plural(o.shares, 'share')} of ${q.name} at ${price(o.fillPrice)}.`);
        else if (o.status === 'open') toast('Order placed. It is waiting in your orders.');
        else toast(o.note || 'The order did not go through.');
        close();
      } catch (error) {
        err.textContent = error.message; btn.disabled = false;
      }
    } }, t.side === 'buy' ? 'Place buy order' : 'Place sell order');
    return btn;
  }

  body.append(
    h('div', { class: 'rowx' }, sideSeg.el, typeSeg?.el, modeSeg.el),
    h('p', { class: 'type-help' }, helpType),
    h('div', { class: 'amt-wrap' }, amtField, maxBtn),
    trigField, reasonField, preview, err, out);
  sync();
  return box;
}

function segment(kind, options, value, onChange) {
  const el = h('div', { class: `seg ${kind}`, role: 'group' });
  const set = (v) => el.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  options.forEach(([v, label]) => el.append(h('button', { type: 'button', 'data-v': v, 'aria-pressed': String(v === value), onclick: () => { set(v); onChange(v); } }, label)));
  return { el, set };
}

// The plain English check a student reads before pressing the button.
function explain(p, q, pos, c) {
  const name = q.name;
  const lines = [];
  const each = price(p.planPrice);
  const total = moneyC(p.totalCents);
  const n = plural(p.shares, 'share');
  if (p.type === 'market') {
    lines.push(p.side === 'buy'
      ? `You are buying ${n} of ${name} at about ${each} each.`
      : `You are selling ${n} of ${name} at about ${each} each.`);
  } else if (p.type === 'limit') {
    lines.push(p.side === 'buy'
      ? `This order buys ${n} of ${name} only if the price drops to ${price(p.trigger)} or lower.`
      : `This order sells ${n} of ${name} only if the price rises to ${price(p.trigger)} or higher.`);
  } else {
    lines.push(p.side === 'buy'
      ? `This order waits until ${name} rises to ${price(p.trigger)}, then buys ${n} at the next price.`
      : `This order waits until ${name} falls to ${price(p.trigger)}, then sells ${n} at the next price. That price could be lower than ${price(p.trigger)} if the stock drops fast.`);
  }
  if (p.warnings.includes('queued_until_open')) {
    const opens = p.opensAt ? new Date(p.opensAt) : null;
    lines.push(`The stock market is closed right now. Your order will wait and fill at the first price after it opens${opens ? ` ${opens.toLocaleDateString('en-US', { weekday: 'long' })} at ${opens.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` : ''}. The price may be different by then.`);
  }
  if (p.warnings.includes('limit_fills_now')) lines.push(`${name} is already at ${price(p.price)}, which meets your limit, so this order fills right away.`);
  if (p.warnings.includes('stop_fills_now')) lines.push(`${name} is already past your stop at ${price(p.price)}, so this order trades right away.`);
  if (p.type !== 'market' && !p.warnings.includes('limit_fills_now') && !p.warnings.includes('stop_fills_now') && p.side === 'buy') lines.push(`Until it fills, ${total} of your cash is set aside for it. You can cancel it any time on the Orders tab.`);

  const after = [];
  if (p.side === 'buy') {
    const cashAfter = p.availableCents - p.totalCents;
    const holdAfter = ((p.positionShares * p.price * 100 + p.estimateCents) / Math.max(1, p.accountValueCents)) * 100;
    after.push(`After this you would have ${moneyC(cashAfter)} left to spend, and ${name} would be about ${holdAfter.toFixed(1)} percent of your account.`);
  } else if (pos) {
    const avg = pos.costCents / pos.shares;
    const gain = Math.round(p.shares * (p.planPrice * 100 - avg)) - p.commissionCents;
    after.push(`You paid about ${price(avg / 100)} a share, so this sale would ${gain >= 0 ? 'make' : 'lose'} about ${moneyC(Math.abs(gain))}.`);
    if (p.shares < pos.shares) after.push(`You would still own ${plural(Number((pos.shares - p.shares).toFixed(8)), 'share')}.`);
  }

  const warn = [];
  if (p.warnings.includes('big_bet')) {
    const share = (p.estimateCents / p.accountValueCents) * 100;
    warn.push(h('div', { class: 'note warn' }, `This one trade is ${share.toFixed(0)} percent of your whole account. If ${name} fell 20 percent, you would lose ${moneyC(Math.round(p.estimateCents * 0.2))}.`));
  }
  if (p.warnings.includes('crypto_volatile')) warn.push(h('div', { class: 'note warn' }, `${name} has risen or fallen more than 10 percent in a single day many times. Only put in money you are ready to see swing.`));
  if (p.warnings.includes('commission_exceeds')) warn.push(h('div', { class: 'note bad' }, 'The trading fee is bigger than this sale. You would end up with less cash than you have now.'));

  return h('div', { class: 'explain', style: { marginTop: '6px' } },
    lines.map((l) => h('p', {}, l)),
    h('dl', { class: 'summary' },
      h('dt', {}, 'Shares'), h('dd', {}, shares(p.shares)),
      h('dt', {}, p.type === 'market' ? 'Price now' : 'Price used for this estimate'), h('dd', {}, each),
      p.commissionCents ? [h('dt', {}, 'Trading fee'), h('dd', {}, moneyC(p.commissionCents))] : null,
      h('dt', { class: 'total' }, p.side === 'buy' ? 'Estimated cost' : 'Estimated cash back'), h('dd', { class: 'total' }, total)),
    after.map((l) => h('p', {}, l)),
    warn);
}

// -------------------------------------------------------------- orders --
function orders() {
  const host = h('div', {}, h('div', { class: 'loading' }, 'Loading your orders'));
  api.get('/student/orders').then(({ orders: list }) => {
    if (!list.length) { host.replaceChildren(h('div', { class: 'empty' }, 'You have not placed any orders yet.')); return; }
    const open = list.filter((o) => o.status === 'open');
    const done = list.filter((o) => o.status !== 'open');
    host.replaceChildren(
      open.length ? panel('Waiting to fill', h('div', {}, open.map((o) => orderLine(o, true)))) : h('span'),
      panel('History', h('div', { class: 'scroll-x' }, h('table', {},
        h('thead', {}, h('tr', {}, h('th', {}, 'When'), h('th', {}, 'Order'), h('th', { class: 'n' }, 'Shares'), h('th', { class: 'n' }, 'Price'), h('th', { class: 'n' }, 'Total'), h('th', { class: 'n' }, 'Gain on sale'), h('th', {}, 'Your reason'))),
        h('tbody', {}, done.map((o) => h('tr', {},
          h('td', { class: 'mono', style: { whiteSpace: 'nowrap', fontSize: '13px' } }, when(o.filledAt || o.created)),
          h('td', {}, h('span', { class: o.side === 'buy' ? 'up' : 'down' }, o.side === 'buy' ? 'Buy ' : 'Sell '), h('b', { class: 'mono' }, o.symbol), o.type !== 'market' ? h('span', { class: 'faint' }, ` ${o.type} ${price(o.triggerPrice)}`) : null,
            o.status !== 'filled' ? h('div', { class: 'faint', style: { fontSize: '13px' } }, o.note || 'Canceled') : null),
          h('td', { class: 'n' }, shares(o.shares)),
          h('td', { class: 'n' }, o.fillPrice ? price(o.fillPrice) : '—'),
          h('td', { class: 'n' }, o.totalCents != null ? moneyC(o.totalCents) : '—'),
          h('td', { class: `n ${tone(o.realizedCents)}` }, o.realizedCents != null ? signedMoneyC(o.realizedCents) : ''),
          h('td', { class: 'muted', style: { minWidth: '220px', fontSize: '13.5px' } }, o.reason || ''))))))),
    );
    host.classList.add('stack');
  }).catch((error) => host.replaceChildren(h('div', { class: 'empty' }, error.message)));
  return host;
}

// ----------------------------------------------------------- standings --
function standings() {
  const host = h('div', {}, h('div', { class: 'loading' }, 'Loading standings'));
  api.get('/student/leaderboard').then((b) => {
    if (b.mode === 'hidden') { host.replaceChildren(h('div', { class: 'empty' }, 'Standings are hidden for this class.')); return; }
    host.replaceChildren(
      b.benchmarkPct != null ? h('div', { class: 'note' }, `The S&P 500 has moved ${pct(b.benchmarkPct)} since your class started. Anyone above that line beat the market.`) : h('span'),
      panel('Class standings', h('div', { class: 'scroll-x' }, h('table', {},
        h('thead', {}, h('tr', {}, h('th', { class: 'n' }, 'Rank'), h('th', {}, 'Trader'), h('th', { class: 'n' }, 'Return'), h('th', { class: 'n' }, 'Account value'), h('th', { class: 'n' }, 'Holdings'))),
        h('tbody', {}, b.rows.map((r) => h('tr', { style: r.you ? { background: 'rgb(255 178 46 / 0.08)' } : null },
          h('td', { class: 'n' }, r.rank),
          h('td', { style: r.you ? { color: 'var(--amber)', fontWeight: 700 } : null }, r.name),
          h('td', { class: `n ${tone(r.returnPct)}` }, pct(r.returnPct)),
          h('td', { class: 'n' }, money0C(r.valueCents)),
          h('td', { class: 'n' }, r.holdings))))))),
    );
    host.classList.add('stack');
  }).catch((error) => host.replaceChildren(h('div', { class: 'empty' }, error.message)));
  return host;
}

// --------------------------------------------------------------- learn --
function learn() {
  const list = articles(state.me.class);
  const all = [...list, { id: 'words', title: 'Words to know' }];
  const nav = h('nav', { class: 'panel', 'aria-label': 'Handbook' }, all.map((a) => h('button', { 'aria-current': String(a.id === state.learn), onclick: () => { state.learn = a.id; renderTab(true); } }, a.title)));
  const current = all.find((a) => a.id === state.learn) || all[0];
  const article = h('article', { class: 'article panel', style: { padding: '22px 26px' } });
  if (current.id === 'words') {
    article.append(h('h2', {}, 'Words to know'), h('dl', { class: 'gloss' }, GLOSSARY.map(([term, def]) => h('div', {}, h('dt', {}, term), h('dd', {}, def)))));
  } else {
    article.append(h('h2', {}, current.title));
    article.insertAdjacentHTML('beforeend', current.body);
    const i = all.indexOf(current);
    if (all[i + 1]) article.append(h('p', { style: { marginTop: '26px' } }, h('button', { class: 'btn', onclick: () => { state.learn = all[i + 1].id; renderTab(true); } }, `Next: ${all[i + 1].title}`)));
  }
  return h('div', { class: 'learn' }, nav, article);
}

// --------------------------------------------------------------- bits --
function stat(label, value, sub) {
  return h('div', { class: 'panel stat' }, h('div', { class: 'label' }, label), h('div', { class: 'value' }, value), sub ? h('div', { class: 'sub' }, sub) : null);
}
function panel(title, content) {
  return h('section', { class: 'panel' }, h('header', {}, h('h2', {}, title)), h('div', { class: 'body' }, content));
}

// ---------------------------------------------------------------- boot --
if (api.token && state.confirmed) start();
else if (api.token) {
  api.get('/student/me').then((me) => { state.me = me; confirmScreen(); }).catch(() => gate());
} else gate();
