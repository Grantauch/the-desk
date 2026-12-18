import {
  client, h, $, money, moneyC, money0C, price, signedMoneyC, pct, tone, shares, plural,
  when, ago, marketLine, toast, openLayer, lineChart, SITE, brandText,
} from './common.js';

const api = client(localStorage, 'openingBell.teacher');
const app = $('#app');
const state = { me: null, cls: null, refresh: null };

api.onSignedOut(() => { state.me = null; signIn('Your session ended. Sign in again.'); });

const STUDENT_URL = `${location.origin}${SITE.student}`;
const ACCOUNT = SITE.signin === 'account';
const DESK_TITLE = `teacher desk | ${brandText()}`;
const joinLink = (code) => `${STUDENT_URL}?code=${code}`;

// ---------------------------------------------------------------- route --
window.addEventListener('hashchange', route);
async function route() {
  clearInterval(state.refresh); state.refresh = null;
  document.querySelectorAll('.scrim, .drawer, .modal').forEach((e) => e.remove());
  if (!api.token) return signIn();
  if (!state.me) {
    try { state.me = await api.get('/teacher/me'); } catch (error) { if (error.status !== 401) failed(error); return; }
  }
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  if (parts[0] === 'new') return newClass();
  if (parts[0] === 'class' && parts[1]) {
    if (parts[2] === 'board') return board(parts[1]);
    if (parts[2] === 'cards') return cards(parts[1]);
    return classView(parts[1]);
  }
  return home();
}

function failed(error) {
  app.replaceChildren(shell(h('div', { class: 'empty' }, h('p', {}, error.message), h('button', { class: 'btn primary', onclick: route }, 'Try again'))));
}

function shell(...content) {
  const t = state.me?.teacher;
  return h('div', {},
    h('header', { class: 'bar no-print' },
      h('a', { class: 'brand', href: '#/' }, SITE.brand, h('b', {}, SITE.dot), h('span', { class: 'faint', style: { marginLeft: '8px', fontSize: '13px' } }, 'teacher desk')),
      state.me ? h('span', { class: `status ${state.me.market.state}` }, h('i', { class: 'dot' }), marketLine(state.me.market)) : null,
      h('div', { style: { flex: 1 } }),
      t ? h('div', { class: 'who' },
        h('span', {}, t.name),
        ACCOUNT ? null : h('button', { class: 'btn small ghost', onclick: changePassword }, 'Password'),
        h('button', { class: 'btn small ghost', onclick: signOut }, 'Sign out')) : null),
    h('main', {}, ...content));
}

// -------------------------------------------------------------- sign in --
async function signIn(note = '') {
  document.title = DESK_TITLE;
  if (ACCOUNT) return accountSignIn(note);
  let mode = 'open';
  try { mode = (await api.get('/teacher/signup-mode')).mode; } catch { /* default */ }
  let creating = false;
  const err = h('p', { class: 'err', role: 'alert' }, note);
  const name = h('input', { type: 'text', id: 't-name', autocomplete: 'name' });
  const email = h('input', { type: 'email', id: 't-email', autocomplete: 'email', required: true });
  const pass = h('input', { type: 'password', id: 't-pass', autocomplete: 'current-password', required: true, minlength: 10 });
  const code = h('input', { type: 'text', id: 't-code', autocomplete: 'off' });
  const nameField = h('label', { class: 'field', for: 't-name', hidden: true }, h('span', {}, 'Your name'), name, h('small', {}, 'Students never see this.'));
  const codeField = h('label', { class: 'field', for: 't-code', hidden: true }, h('span', {}, 'Teacher sign up code'), code);
  const go = h('button', { class: 'btn primary', type: 'submit', style: { width: '100%' } }, 'Sign in');
  const swap = h('button', { class: 'btn ghost small', type: 'button', onclick: () => {
    creating = !creating;
    nameField.hidden = !creating;
    codeField.hidden = !(creating && mode === 'code');
    pass.autocomplete = creating ? 'new-password' : 'current-password';
    go.textContent = creating ? 'Create account' : 'Sign in';
    swap.textContent = creating ? 'I already have an account' : 'Create a teacher account';
    title.textContent = creating ? 'new teacher' : 'teacher desk';
    err.textContent = '';
  } }, 'Create a teacher account');
  if (mode === 'closed') swap.hidden = true;
  const title = h('span', {}, 'teacher desk');
  const form = h('form', { async onsubmit(e) {
    e.preventDefault(); err.textContent = ''; go.disabled = true;
    try {
      const res = creating
        ? await api.post('/teacher/signup', { name: name.value, email: email.value, password: pass.value, signupCode: code.value })
        : await api.post('/teacher/login', { email: email.value, password: pass.value });
      api.setToken(res.token);
      state.me = null;
      if (!location.hash || location.hash === '#/') route(); else route();
    } catch (error) { err.textContent = error.message; } finally { go.disabled = false; }
  } },
  nameField,
  h('label', { class: 'field', for: 't-email' }, h('span', {}, 'Email'), email),
  h('label', { class: 'field', for: 't-pass' }, h('span', {}, 'Password'), pass, h('small', {}, 'At least 10 characters.')),
  codeField, go, err, h('p', { style: { textAlign: 'center', margin: '10px 0 0' } }, swap));
  app.replaceChildren(h('div', { class: 'gate' }, h('div', { class: 'box' },
    h('h1', {}, title, h('span', {}, '.')),
    h('p', { class: 'lede' }, 'Run a class stock market. Students trade real prices with practice money.'),
    form)));
  email.focus();
}

async function signOut() {
  try { await api.post('/teacher/logout'); } catch { /* fine */ }
  if (ACCOUNT) await accountPost('/logout', {}).catch(() => null);
  api.setToken(''); state.me = null; location.hash = '#/'; signIn();
}

// The Lesson Press: teachers use their store account. Its sign in cookie reaches the market server,
// which asks the account server who it is and hands back a market session.
async function accountPost(path, body) {
  const res = await fetch(SITE.account + path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'That did not work. Try again.'), { status: res.status });
  return data;
}

async function fromAccount() {
  const res = await api.post('/teacher/account', {});
  api.setToken(res.token);
  state.me = null;
  route();
}

async function accountSignIn(note = '') {
  try { return await fromAccount(); } catch (error) { if (error.status !== 401) note = error.message; }
  let creating = false;
  const err = h('p', { class: 'err', role: 'alert' }, note);
  const name = h('input', { type: 'text', id: 't-name', autocomplete: 'name', maxlength: 60, placeholder: 'Ms. Rivera' });
  const school = h('input', { type: 'text', id: 't-school', autocomplete: 'organization', maxlength: 80 });
  const email = h('input', { type: 'email', id: 't-email', autocomplete: 'email', required: true });
  const pass = h('input', { type: 'password', id: 't-pass', autocomplete: 'current-password', required: true });
  const newOnly = [
    h('label', { class: 'field', for: 't-name', hidden: true }, h('span', {}, 'Your name as students know it'), name),
    h('label', { class: 'field', for: 't-school', hidden: true }, h('span', {}, 'School'), school),
  ];
  const passHelp = h('small', { hidden: true }, 'At least 10 characters.');
  const go = h('button', { class: 'btn primary', type: 'submit', style: { width: '100%' } }, 'Sign in');
  const title = h('span', {}, 'teacher desk');
  const swap = h('button', { class: 'btn ghost small', type: 'button', onclick: () => {
    creating = !creating;
    newOnly.forEach((f) => { f.hidden = !creating; });
    name.required = creating;
    passHelp.hidden = !creating;
    pass.autocomplete = creating ? 'new-password' : 'current-password';
    pass.minLength = creating ? 10 : 0;
    go.textContent = creating ? 'Create my free account' : 'Sign in';
    swap.textContent = creating ? 'I already have an account' : 'Create a free account';
    title.textContent = creating ? 'new teacher' : 'teacher desk';
    err.textContent = '';
  } }, 'Create a free account');
  const form = h('form', { async onsubmit(e) {
    e.preventDefault(); err.textContent = ''; go.disabled = true;
    try {
      await (creating
        ? accountPost('/signup', { name: name.value, school: school.value, email: email.value, password: pass.value })
        : accountPost('/login', { email: email.value, password: pass.value }));
      await fromAccount();
    } catch (error) { err.textContent = error.message; } finally { go.disabled = false; }
  } },
  ...newOnly,
  h('label', { class: 'field', for: 't-email' }, h('span', {}, 'Email'), email),
  h('label', { class: 'field', for: 't-pass' }, h('span', {}, 'Password'), pass, passHelp),
  go, err,
  h('p', { style: { textAlign: 'center', margin: '10px 0 0' } }, swap),
  h('p', { class: 'faint', style: { textAlign: 'center', fontSize: '13px', margin: '10px 0 0' } }, 'Same account as Command Center and the rest of The Lesson Press. ', h('a', { href: 'https://command-center.thelessonpress.com/account/#forgot' }, 'Forgot your password?')));
  app.replaceChildren(h('div', { class: 'gate' }, h('div', { class: 'box' },
    h('h1', {}, title, h('span', {}, '.')),
    h('p', { class: 'lede' }, 'Run a class stock market. Students trade real prices with practice money.'),
    form)));
  email.focus();
}

function changePassword() {
  openLayer('modal', (close) => {
    const cur = h('input', { type: 'password', id: 'p-cur', autocomplete: 'current-password' });
    const next = h('input', { type: 'password', id: 'p-next', autocomplete: 'new-password' });
    const err = h('p', { class: 'err', role: 'alert' });
    return [h('h2', {}, 'Change password'), h('form', { async onsubmit(e) {
      e.preventDefault();
      try { await api.post('/teacher/password', { current: cur.value, next: next.value }); toast('Password changed.'); close(); } catch (error) { err.textContent = error.message; }
    } },
    h('label', { class: 'field', for: 'p-cur' }, h('span', {}, 'Current password'), cur),
    h('label', { class: 'field', for: 'p-next' }, h('span', {}, 'New password'), next, h('small', {}, 'At least 10 characters.')),
    h('div', { class: 'split' }, h('button', { class: 'btn ghost', type: 'button', onclick: close }, 'Cancel'), h('button', { class: 'btn primary', type: 'submit' }, 'Save')), err)];
  }, { label: 'Change password' });
}

// ----------------------------------------------------------------- home --
async function home() {
  document.title = DESK_TITLE;
  try { state.me = await api.get('/teacher/me'); } catch (error) { if (error.status !== 401) failed(error); return; }
  const { classes } = state.me;
  const active = classes.filter((c) => !c.archived);
  const ended = classes.filter((c) => c.archived);
  const list = (rows) => h('div', { class: 'scroll-x' }, h('table', {},
    h('thead', {}, h('tr', {}, h('th', {}, 'Class'), h('th', {}, 'Join code'), h('th', { class: 'n' }, 'Students'), h('th', { class: 'n' }, 'Average return'), h('th', {}, 'Leading'), h('th', {}, 'Trading'))),
    h('tbody', {}, rows.map((c) => h('tr', { class: 'click', tabindex: 0, onclick: () => { location.hash = `#/class/${c.id}`; }, onkeydown: (e) => { if (e.key === 'Enter') location.hash = `#/class/${c.id}`; } },
      h('td', {}, h('b', {}, c.name)),
      h('td', { class: 'mono amber', style: { letterSpacing: '.12em', fontWeight: 700 } }, c.code),
      h('td', { class: 'n' }, c.students),
      h('td', { class: `n ${tone(c.averageReturnPct)}` }, c.students ? pct(c.averageReturnPct) : '—'),
      h('td', {}, c.leader || '—'),
      h('td', {}, c.archived ? 'Ended' : c.settings.paused ? h('span', { class: 'down' }, 'Paused') : h('span', { class: 'up' }, 'On')))))));
  app.replaceChildren(shell(h('div', { class: 'stack' },
    h('div', { class: 'split' }, h('h1', { class: 'page-title' }, 'your classes', h('span', { class: 'amber' }, '.')), h('a', { class: 'btn primary', href: '#/new' }, 'New class')),
    active.length ? h('section', { class: 'panel' }, list(active)) : h('section', { class: 'panel' }, h('div', { class: 'empty' },
      h('p', {}, `Make a class, paste your roster and students get a join code and a PIN. They sign in at ${SITE.label}.`),
      h('a', { class: 'btn primary', href: '#/new' }, 'Make your first class'))),
    ended.length ? h('section', { class: 'panel' }, h('header', {}, h('h2', {}, 'Ended classes')), list(ended)) : null,
    howTo())));
}

function howTo() {
  return h('section', { class: 'panel' }, h('header', {}, h('h2', {}, 'How a class runs')), h('div', { class: 'body explain', style: { maxWidth: '820px' } },
    h('p', {}, 'Each class gets a five letter join code. Each student gets a PIN that only works in that class. Paste names with or without PINs. Names without a PIN get a new six digit one, and printed login cards show every PIN.'),
    h('p', {}, `Students open ${SITE.label}, type the join code and their PIN, and confirm their name. They are signed out after 20 minutes without activity, so a shared Chromebook is safe for the next student.`),
    h('p', {}, 'Prices come from the real market and refresh about once a minute while it is open. Stock orders placed after the 4 PM close wait and fill at the first price after the next 9:30 AM open. Bitcoin and the other coins trade around the clock.'),
    h('p', {}, 'Every account is compared with the S&P 500 from the day the student joined, so the class can see who beat the market and who would have done better buying one index fund.')));
}

// ------------------------------------------------------------- settings --
function settingsForm(initial, { locked = false } = {}) {
  const s = { ...state.me.defaults, ...initial };
  const field = (id, label, input, help) => h('label', { class: 'field', for: id }, h('span', {}, label), input, help ? h('small', {}, help) : null);
  const check = (id, label, checked, help) => h('label', { class: 'check', for: id }, h('input', { type: 'checkbox', id, checked }), h('span', {}, h('b', {}, label), help ? h('small', {}, help) : null));
  const select = (id, value, options) => h('select', { id }, options.map(([v, l]) => h('option', { value: v, selected: v === value }, l)));
  const el = h('div', { class: 'grid cols-2 settings' },
    h('fieldset', {}, h('legend', {}, 'Money'),
      field('s-cash', 'Starting cash per student', h('input', { type: 'number', id: 's-cash', min: 100, max: 10000000, step: 100, value: s.startingCash, disabled: locked }), locked ? 'Locked because students have already traded. Reset the class to change it.' : 'Most classes use $10,000 or $100,000.'),
      field('s-fee', 'Trading fee per order', h('input', { type: 'number', id: 's-fee', min: 0, max: 100, step: 0.5, value: s.commission }), 'Zero is what most real apps charge. A fee of $5 to $10 teaches students to trade less often.'),
      check('s-frac', 'Allow fractional shares', s.fractional, 'Lets a student buy part of a share, like 0.25 of a $400 stock. Coins are always fractional.')),
    h('fieldset', {}, h('legend', {}, 'What students can trade'),
      check('s-stocks', 'Company stocks', s.allowStocks),
      check('s-funds', 'Index funds', s.allowFunds, 'Funds like SPY and QQQ that hold hundreds of companies.'),
      check('s-crypto', 'Bitcoin and other crypto', s.allowCrypto),
      check('s-any', 'Any US stock symbol', s.allowAnySymbol, 'Students can look up companies beyond the built in list of 67.'),
      field('s-blocked', 'Blocked symbols', h('input', { type: 'text', id: 's-blocked', value: (s.blocked || []).join(' '), placeholder: 'Example: GME AMC', autocomplete: 'off' }), 'Separate with spaces.')),
    h('fieldset', {}, h('legend', {}, 'Rules'),
      field('s-hours', 'When stock orders fill', select('s-hours', s.hours, [['market', 'Only while the real market is open'], ['anytime', 'Any time, at the latest price']]), 'Real hours are 9:30 AM to 4 PM Eastern on weekdays. Any time lets a class that meets in the evening trade live.'),
      field('s-maxpos', 'Largest share of an account in one holding', h('input', { type: 'number', id: 's-maxpos', min: 0, max: 100, step: 5, value: s.maxPositionPct }), 'Percent. Zero means no limit. 25 forces students to own at least four things.'),
      field('s-maxtrades', 'Orders per student per day', h('input', { type: 'number', id: 's-maxtrades', min: 0, max: 200, step: 1, value: s.maxTradesPerDay }), 'Zero means no limit.'),
      check('s-reason', 'Students explain each trade', s.requireReason, 'They write a sentence before placing an order. You read the reasons on the class page and in the trades export.'),
      check('s-adv', 'Limit and stop orders', s.advancedOrders, 'Turn off to keep a first week to simple market orders.')),
    h('fieldset', {}, h('legend', {}, 'Standings and schedule'),
      field('s-board', 'Class standings', select('s-board', s.leaderboard, [['names', 'Show first names and last initials'], ['anonymous', 'Show ranks without names'], ['hidden', 'Hide standings from students']])),
      field('s-ends', 'Game ends', h('input', { type: 'datetime-local', id: 's-ends', value: s.endsAt ? toLocalInput(s.endsAt) : '' }), 'Optional. Trading locks at this time and waiting orders are canceled.')));
  el.read = () => ({
    startingCash: Number($('#s-cash', el).value),
    commission: Number($('#s-fee', el).value),
    fractional: $('#s-frac', el).checked,
    allowStocks: $('#s-stocks', el).checked,
    allowFunds: $('#s-funds', el).checked,
    allowCrypto: $('#s-crypto', el).checked,
    allowAnySymbol: $('#s-any', el).checked,
    blocked: $('#s-blocked', el).value.toUpperCase().split(/[\s,]+/).filter(Boolean),
    hours: $('#s-hours', el).value,
    maxPositionPct: Number($('#s-maxpos', el).value),
    maxTradesPerDay: Number($('#s-maxtrades', el).value),
    requireReason: $('#s-reason', el).checked,
    advancedOrders: $('#s-adv', el).checked,
    leaderboard: $('#s-board', el).value,
    endsAt: $('#s-ends', el).value ? new Date($('#s-ends', el).value).toISOString() : null,
  });
  return el;
}

function toLocalInput(iso) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

const ROSTER_HELP = 'One student per line. Add a PIN after the name if they already have one, like Maya Johnson 482913. Leave it off and a six digit PIN is made for them.';

function newClass() {
  document.title = `new class | ${brandText()}`;
  const name = h('input', { type: 'text', id: 'c-name', maxlength: 60, placeholder: '3rd Hour Economics', required: true });
  const roster = h('textarea', { id: 'c-roster', rows: 10, placeholder: 'Maya Johnson\nDevin Carter 482913\nAri Patel' });
  const settings = settingsForm({});
  const err = h('p', { class: 'err', role: 'alert' });
  const go = h('button', { class: 'btn primary', type: 'submit' }, 'Make the class');
  app.replaceChildren(shell(h('form', { class: 'stack', async onsubmit(e) {
    e.preventDefault(); err.textContent = ''; go.disabled = true;
    try {
      const res = await api.post('/teacher/classes', { name: name.value, roster: roster.value, settings: settings.read() });
      state.me = null;
      const skipped = res.added.skipped.length;
      toast(`${res.class.name} is ready with ${plural(res.added.created.length, 'student')}.${skipped ? ` ${plural(skipped, 'line')} skipped.` : ''}`);
      location.hash = `#/class/${res.class.id}`;
    } catch (error) { err.textContent = error.message; go.disabled = false; }
  } },
  h('div', { class: 'split' }, h('h1', { class: 'page-title' }, 'new class', h('span', { class: 'amber' }, '.')), h('a', { class: 'btn ghost', href: '#/' }, 'Back')),
  h('div', { class: 'grid cols-2' },
    h('section', { class: 'panel' }, h('div', { class: 'body' },
      h('label', { class: 'field', for: 'c-name' }, h('span', {}, 'Class name'), name, h('small', {}, 'Students see this at the top of their desk.')))),
    h('section', { class: 'panel' }, h('div', { class: 'body' },
      h('label', { class: 'field', for: 'c-roster' }, h('span', {}, 'Roster'), roster, h('small', {}, `${ROSTER_HELP} You can add students later too.`))))),
  settings, h('div', {}, go, err))));
  name.focus();
}

// ---------------------------------------------------------------- class --
async function loadClass(id) {
  state.cls = await api.get(`/teacher/classes/${id}`);
  return state.cls;
}

async function classView(id, keepScroll = false) {
  const y = window.scrollY;
  let c;
  try { c = await loadClass(id); } catch (error) { if (error.status !== 401) failed(error); return; }
  document.title = `${c.name} | ${brandText()}`;
  const s = c.settings;
  const ended = c.archived || (s.endsAt && Date.now() >= Date.parse(s.endsAt));

  const pause = h('button', { class: `btn ${s.paused ? 'buy' : 'danger'}`, disabled: c.archived, async onclick() {
    try { await api.patch(`/teacher/classes/${c.id}`, { settings: { ...s, paused: !s.paused } }); toast(s.paused ? 'Trading is back on.' : 'Trading is paused. Waiting orders hold until you turn it back on.'); classView(c.id, true); } catch (error) { toast(error.message); }
  } }, s.paused ? 'Turn trading back on' : 'Pause trading');

  const rows = [...c.standings].sort((a, b) => a.rank - b.rank);
  const standingsTable = rows.length ? h('div', { class: 'scroll-x' }, h('table', {},
    h('thead', {}, h('tr', {}, h('th', { class: 'n' }, 'Rank'), h('th', {}, 'Student'), h('th', {}, 'PIN'), h('th', { class: 'n' }, 'Value'), h('th', { class: 'n' }, 'Return'), h('th', { class: 'n' }, 'S&P since start'), h('th', { class: 'n' }, 'Holdings'), h('th', {}, 'Biggest holding'), h('th', { class: 'n' }, 'Trades'), h('th', {}, 'Last active'))),
    h('tbody', {}, rows.map((r) => h('tr', { class: 'click', tabindex: 0, onclick: () => studentDrawer(r.id), onkeydown: (e) => { if (e.key === 'Enter') studentDrawer(r.id); } },
      h('td', { class: 'n' }, r.rank),
      h('td', {}, h('b', {}, r.name)),
      h('td', { class: 'mono faint' }, r.pin),
      h('td', { class: 'n' }, money0C(r.valueCents)),
      h('td', { class: `n ${tone(r.returnPct)}` }, pct(r.returnPct)),
      h('td', { class: `n ${tone(r.benchmarkPct)}` }, pct(r.benchmarkPct)),
      h('td', { class: 'n' }, r.holdings),
      h('td', {}, r.biggestSymbol ? `${r.biggestSymbol} ${r.biggestPct.toFixed(0)}%` : 'All cash'),
      h('td', { class: 'n' }, r.trades),
      h('td', { class: 'faint', style: { whiteSpace: 'nowrap' } }, r.lastActive ? ago(r.lastActive) : 'Never'))))))
    : h('div', { class: 'empty' }, h('p', {}, 'No students yet.'), h('button', { class: 'btn primary', onclick: () => addStudents(c) }, 'Add students'));

  const held = c.holdings.length ? h('table', {},
    h('thead', {}, h('tr', {}, h('th', {}, 'Holding'), h('th', { class: 'n' }, 'Students'), h('th', { class: 'n' }, 'Class value'))),
    h('tbody', {}, c.holdings.map((x) => h('tr', {}, h('td', {}, h('div', { class: 'sym' }, x.symbol), h('div', { class: 'co' }, x.name)), h('td', { class: 'n' }, x.holders), h('td', { class: 'n' }, money0C(x.valueCents))))))
    : h('p', { class: 'muted' }, 'Nobody owns anything yet.');

  const trades = c.trades.length ? h('div', {}, c.trades.map((o) => h('div', { class: 'trade-line' },
    h('div', { class: 'split' },
      h('span', {}, h('b', {}, o.student), ' ', h('span', { class: o.side === 'buy' ? 'up' : 'down' }, o.side), ' ', plural(o.shares, 'share'), ' ', h('b', { class: 'mono' }, o.symbol),
        o.status === 'filled' ? ` at ${price(o.fillPrice)}` : o.status === 'open' ? h('span', { class: 'amber' }, ' waiting') : h('span', { class: 'faint' }, ' canceled')),
      h('span', { class: 'faint mono', style: { fontSize: '12.5px' } }, ago(o.filledAt || o.created))),
    o.reason ? h('div', { class: 'muted', style: { fontSize: '14px', marginTop: '2px' } }, `“${o.reason}”`) : null)))
    : h('p', { class: 'muted' }, 'Trades and the reasons behind them show here.');

  const benchStart = rows.find((r) => r.benchmarkPct != null)?.benchmarkPct;
  app.replaceChildren(shell(h('div', { class: 'stack' },
    h('div', { class: 'split no-print' }, h('a', { class: 'btn ghost small', href: '#/' }, 'All classes'), h('span', { class: 'faint mono', style: { fontSize: '12.5px' } }, 'Updates every 30 seconds')),
    ended ? h('div', { class: 'note bad' }, c.archived ? 'This class has ended. Students can still sign in and see their results, but nobody can trade.' : 'The end date has passed. Trading is locked.') : null,
    s.paused && !c.archived ? h('div', { class: 'note warn' }, 'Trading is paused. Students can look around but cannot place orders.') : null,
    h('section', { class: 'panel' }, h('div', { class: 'body class-head' },
      h('div', {},
        h('h1', { class: 'page-title', style: { margin: 0 } }, c.name, h('span', { class: 'amber' }, '.')),
        h('p', { class: 'muted', style: { margin: '6px 0 0' } }, `${plural(c.students, 'student')}. Average return ${pct(c.averageReturnPct)}.${benchStart != null ? ` The S&P 500 is ${pct(benchStart)} since the first student joined.` : ''}`)),
      h('div', { class: 'join-box' },
        h('div', { class: 'faint mono', style: { fontSize: '11px', letterSpacing: '.1em', textTransform: 'uppercase' } }, 'Join code'),
        h('div', { class: 'join-code' }, c.code),
        h('div', { class: 'faint', style: { fontSize: '13px' } }, SITE.label)))),
    h('div', { class: 'toolbar no-print' },
      h('div', { class: 'group' },
        pause,
        h('a', { class: 'btn primary', href: `#/class/${c.id}/board` }, 'Projector view'),
        h('button', { class: 'btn', onclick: () => addStudents(c), disabled: c.archived }, 'Add students'),
        h('button', { class: 'btn', onclick: () => editSettings(c) }, 'Settings')),
      h('div', { class: 'group' },
        h('a', { class: 'btn ghost', href: `#/class/${c.id}/cards` }, 'Print login cards'),
        h('button', { class: 'btn ghost', onclick: () => copyLink(c) }, 'Copy join link'),
        h('button', { class: 'btn ghost', onclick: () => download(c, 'standings') }, 'Download standings'),
        h('button', { class: 'btn ghost', onclick: () => download(c, 'trades') }, 'Download trades')),
      h('div', { class: 'group end' },
        h('button', { class: 'btn ghost danger', onclick: () => dangerZone(c) }, 'Reset or end'))),
    h('section', { class: 'panel' }, h('header', {}, h('h2', {}, 'Standings')), standingsTable),
    h('div', { class: 'grid cols-2' },
      h('section', { class: 'panel' }, h('header', {}, h('h2', {}, 'Recent trades and reasons')), h('div', { class: 'body' }, trades)),
      h('section', { class: 'panel' }, h('header', {}, h('h2', {}, 'Most held')), held)))));
  if (keepScroll) window.scrollTo(0, y);
  state.refresh = setInterval(async () => {
    if (document.hidden || document.querySelector('.drawer, .modal') || document.activeElement?.matches('input, textarea, select')) return;
    try { state.me.market = (await api.get('/status')); } catch { /* keep */ }
    classView(c.id, true);
  }, 30_000);
}

async function copyLink(c) {
  try { await navigator.clipboard.writeText(joinLink(c.code)); toast('Join link copied. Students who open it only need their PIN.'); } catch { toast(joinLink(c.code)); }
}

async function download(c, kind) {
  try {
    const { csv, filename } = await api.get(`/teacher/classes/${c.id}/${kind}.csv`);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = h('a', { href: url, download: filename });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch (error) { toast(error.message); }
}

function addStudents(c) {
  openLayer('modal', (close) => {
    const roster = h('textarea', { id: 'add-roster', rows: 10, autofocus: true });
    const err = h('p', { class: 'err', role: 'alert' });
    const out = h('div', {});
    return [h('h2', {}, `Add students to ${c.name}`), h('form', { async onsubmit(e) {
      e.preventDefault(); err.textContent = '';
      try {
        const res = await api.post(`/teacher/classes/${c.id}/students`, { roster: roster.value });
        roster.value = '';
        out.replaceChildren(
          res.added.created.length ? h('div', { class: 'note' }, `Added ${plural(res.added.created.length, 'student')}: ${res.added.created.map((x) => `${x.name} (PIN ${x.pin})`).join(', ')}.`) : null,
          ...res.added.skipped.map((x) => h('div', { class: 'note warn' }, `${x.name} was skipped because ${x.reason}.`)));
        classView(c.id, true);
      } catch (error) { err.textContent = error.message; }
    } },
    h('label', { class: 'field', for: 'add-roster' }, h('span', {}, 'Names'), roster, h('small', {}, ROSTER_HELP)),
    h('div', { class: 'split' }, h('button', { class: 'btn ghost', type: 'button', onclick: close }, 'Done'), h('button', { class: 'btn primary', type: 'submit' }, 'Add')), err, out)];
  }, { label: 'Add students' });
}

function editSettings(c) {
  const locked = c.trades.length > 0 || c.standings.some((r) => r.trades > 0);
  openLayer('drawer', (close) => {
    const name = h('input', { type: 'text', id: 'e-name', value: c.name, maxlength: 60 });
    const form = settingsForm(c.settings, { locked });
    const err = h('p', { class: 'err', role: 'alert' });
    return [
      h('div', { class: 'top' }, h('b', {}, 'Class settings'), h('button', { class: 'btn small', onclick: close }, 'Close')),
      h('form', { class: 'inner stack', async onsubmit(e) {
        e.preventDefault(); err.textContent = '';
        try {
          await api.patch(`/teacher/classes/${c.id}`, { name: name.value, settings: { ...form.read(), paused: c.settings.paused } });
          toast('Settings saved. Students see the change on their next refresh.');
          close(); classView(c.id, true);
        } catch (error) { err.textContent = error.message; }
      } },
      h('label', { class: 'field', for: 'e-name' }, h('span', {}, 'Class name'), name),
      form,
      h('div', {}, h('button', { class: 'btn primary', type: 'submit' }, 'Save settings'), err)),
    ];
  }, { label: 'Class settings' });
}

function dangerZone(c) {
  openLayer('modal', (close) => {
    const confirm = h('input', { type: 'text', id: 'dz-code', autocomplete: 'off', placeholder: c.code, class: 'code-input' });
    const err = h('p', { class: 'err', role: 'alert' });
    const act = async (fn) => { err.textContent = ''; try { await fn(); } catch (error) { err.textContent = error.message; } };
    return [h('h2', {}, 'Reset or end this class'),
      h('div', { class: 'explain' },
        h('p', {}, h('b', {}, 'Reset'), ' gives every student their starting cash again and erases all trades and history. Names and PINs stay.'),
        h('p', {}, h('b', {}, c.archived ? 'Reopen' : 'End the class'), c.archived ? ' lets students trade again.' : ' locks trading for good. Students can still sign in and see final results. You can reopen it.'),
        h('p', {}, h('b', {}, 'Delete'), ' removes the class, every student and every trade. This cannot be undone.')),
      h('label', { class: 'field', for: 'dz-code' }, h('span', {}, `Type the join code ${c.code} to confirm reset or delete`), confirm),
      h('div', { class: 'pill-list' },
        h('button', { class: 'btn danger', onclick: () => act(async () => { await api.post(`/teacher/classes/${c.id}/reset`, { confirm: confirm.value.trim().toUpperCase() }); toast('Class reset. Everyone starts over.'); close(); classView(c.id); }) }, 'Reset class'),
        h('button', { class: 'btn', onclick: () => act(async () => { await api.patch(`/teacher/classes/${c.id}`, { archived: !c.archived }); toast(c.archived ? 'Class reopened.' : 'Class ended.'); state.me = null; close(); classView(c.id); }) }, c.archived ? 'Reopen class' : 'End the class'),
        h('button', { class: 'btn danger', onclick: () => act(async () => { await api.del(`/teacher/classes/${c.id}`, { confirm: confirm.value.trim().toUpperCase() }); toast('Class deleted.'); state.me = null; close(); location.hash = '#/'; }) }, 'Delete class'),
        h('button', { class: 'btn ghost', onclick: close }, 'Cancel')),
      err];
  }, { label: 'Reset or end this class' });
}

// -------------------------------------------------------------- student --
async function studentDrawer(id) {
  let st;
  try { st = await api.get(`/teacher/students/${id}`); } catch (error) { toast(error.message); return; }
  openLayer('drawer', (close) => {
    const inner = h('div', { class: 'inner' });
    const paint = (data) => { st = data; inner.replaceChildren(studentBody(st, paint, close)); };
    paint(st);
    return [h('div', { class: 'top' }, h('b', {}, st.name), h('button', { class: 'btn small', onclick: close }, 'Close')), inner];
  }, { label: `${st.name} account`, onClose: () => classView(state.cls.id, true) });
}

function studentBody(st, paint, close) {
  const a = st.account;
  const act = async (fn, ok) => { try { const res = await fn(); if (res?.account) paint(res); if (ok) toast(ok); } catch (error) { toast(error.message); } };
  const chart = h('div', {});
  const pts = st.history.points.map((p) => ({ t: Date.parse(`${p.day}T21:00:00Z`), v: p.valueCents / 100 }));
  if (pts.length > 1) setTimeout(() => lineChart(chart, [{ label: 'Value', color: '#ffb22e', points: pts }], { height: 180, fmtY: (v) => money(v) }), 0);
  else chart.append(h('div', { class: 'chart-empty' }, 'The account line starts after the first full trading day.'));

  const amount = h('input', { type: 'number', id: 'adj-amt', step: 1, placeholder: '500 or -250' });
  const note = h('input', { type: 'text', id: 'adj-note', maxlength: 200, placeholder: 'Bonus for the earnings report' });
  const pin = h('input', { type: 'text', id: 'st-pin', value: st.pin, inputmode: 'numeric', maxlength: 8 });
  const name = h('input', { type: 'text', id: 'st-name', value: st.name, maxlength: 60 });

  return h('div', { class: 'stack' },
    h('div', { class: 'kpi-row' },
      stat('Account value', money0C(a.valueCents), h('span', { class: tone(a.returnPct) }, pct(a.returnPct))),
      stat('Cash', money0C(a.cashCents), a.reservedCents ? `${moneyC(a.reservedCents)} held for orders` : null),
      stat('S&P since start', h('span', { class: tone(a.benchmarkPct) }, pct(a.benchmarkPct))),
      stat('Last active', st.lastActive ? ago(st.lastActive) : 'Never', `PIN ${st.pin}`)),
    h('section', { class: 'panel' }, h('header', {}, h('h2', {}, 'Account value')), h('div', { class: 'body' }, chart)),
    h('section', { class: 'panel' }, h('header', {}, h('h2', {}, 'Holdings')), a.positions.length ? h('div', { class: 'scroll-x' }, h('table', {},
      h('thead', {}, h('tr', {}, h('th', {}, 'Holding'), h('th', { class: 'n' }, 'Shares'), h('th', { class: 'n' }, 'Value'), h('th', { class: 'n' }, 'Gain'))),
      h('tbody', {}, a.positions.map((p) => h('tr', {}, h('td', {}, h('div', { class: 'sym' }, p.symbol), h('div', { class: 'co' }, p.name)), h('td', { class: 'n' }, shares(p.shares)), h('td', { class: 'n' }, moneyC(p.valueCents)), h('td', { class: `n ${tone(p.gainCents)}` }, signedMoneyC(p.gainCents))))))) : h('p', { class: 'body muted' }, 'All cash.')),
    h('section', { class: 'panel' }, h('header', {}, h('h2', {}, 'Orders and reasons')), st.orders.length ? h('div', { class: 'scroll-x' }, h('table', {},
      h('thead', {}, h('tr', {}, h('th', {}, 'Placed'), h('th', {}, 'Order'), h('th', { class: 'n' }, 'Price'), h('th', {}, 'Status'), h('th', {}, 'Reason'), h('th', {}))),
      h('tbody', {}, st.orders.map((o) => h('tr', {},
        h('td', { class: 'mono', style: { fontSize: '12.5px', whiteSpace: 'nowrap' } }, when(o.created)),
        h('td', {}, h('span', { class: o.side === 'buy' ? 'up' : 'down' }, o.side), ' ', shares(o.shares), ' ', h('b', { class: 'mono' }, o.symbol), o.type !== 'market' ? h('span', { class: 'faint' }, ` ${o.type} ${price(o.triggerPrice)}`) : null),
        h('td', { class: 'n' }, o.fillPrice ? price(o.fillPrice) : '—'),
        h('td', {}, o.status === 'filled' ? 'Filled' : o.status === 'open' ? h('span', { class: 'amber' }, 'Waiting') : h('span', { class: 'faint' }, o.note || 'Canceled')),
        h('td', { class: 'muted', style: { minWidth: '200px', fontSize: '13.5px' } }, o.reason || ''),
        h('td', {}, o.status === 'open' ? h('button', { class: 'btn small danger', onclick: () => act(() => api.post(`/teacher/students/${st.id}/cancel/${o.id}`), 'Order canceled.') }, 'Cancel') : null)))))) : h('p', { class: 'body muted' }, 'No orders yet.')),
    st.adjustments.length ? h('section', { class: 'panel' }, h('header', {}, h('h2', {}, 'Cash changes you made')), h('div', { class: 'body' }, st.adjustments.map((x) => h('p', { style: { margin: '0 0 6px' } }, h('span', { class: `mono ${tone(x.amount_cents)}` }, signedMoneyC(x.amount_cents)), ` ${x.note} `, h('span', { class: 'faint' }, ago(x.created)))))) : null,
    h('div', { class: 'grid cols-2' },
      h('section', { class: 'panel' }, h('header', {}, h('h2', {}, 'Give or take cash')), h('form', { class: 'body', onsubmit: (e) => { e.preventDefault(); act(() => api.post(`/teacher/students/${st.id}/adjust`, { amount: Number(amount.value), note: note.value }), 'Cash changed. Returns count it as money added, so rank is fair.'); } },
        h('label', { class: 'field', for: 'adj-amt' }, h('span', {}, 'Amount in dollars'), amount, h('small', {}, 'Use a minus sign to take cash away.')),
        h('label', { class: 'field', for: 'adj-note' }, h('span', {}, 'Note'), note),
        h('button', { class: 'btn', type: 'submit' }, 'Apply'))),
      h('section', { class: 'panel' }, h('header', {}, h('h2', {}, 'Name and PIN')), h('div', { class: 'body' },
        h('label', { class: 'field', for: 'st-name' }, h('span', {}, 'Name'), name),
        h('label', { class: 'field', for: 'st-pin' }, h('span', {}, 'PIN'), pin, h('small', {}, 'Changing the PIN signs the student out everywhere.')),
        h('div', { class: 'pill-list' },
          h('button', { class: 'btn', onclick: () => act(() => api.patch(`/teacher/students/${st.id}`, { name: name.value, pin: pin.value }), 'Saved.') }, 'Save'),
          h('button', { class: 'btn ghost', onclick: () => act(() => api.patch(`/teacher/students/${st.id}`, { pin: 'new' }), 'New PIN made.') }, 'Make a new PIN'))))),
    h('div', { class: 'pill-list' },
      h('button', { class: 'btn danger', onclick: () => { if (window.confirm(`Start ${st.name} over with fresh cash? Their trades are erased.`)) act(() => api.post(`/teacher/students/${st.id}/reset`), 'Account reset.'); } }, 'Reset this account'),
      h('button', { class: 'btn danger', onclick: async () => { if (!window.confirm(`Remove ${st.name} and all their trades from the class?`)) return; try { await api.del(`/teacher/students/${st.id}`); toast('Student removed.'); close(); } catch (error) { toast(error.message); } } }, 'Remove from class')));
}

function stat(label, value, sub) {
  return h('div', { class: 'panel stat' }, h('div', { class: 'label' }, label), h('div', { class: 'value' }, value), sub ? h('div', { class: 'sub' }, sub) : null);
}

// ---------------------------------------------------------------- board --
async function board(id) {
  let c;
  try { c = await loadClass(id); } catch (error) { if (error.status !== 401) failed(error); return; }
  document.title = `${c.name} standings`;
  const rows = [...c.standings].sort((a, b) => a.rank - b.rank);
  const mode = c.settings.leaderboard;
  const bench = rows.find((r) => r.benchmarkPct != null)?.benchmarkPct;
  const nameFor = (r) => (mode === 'names' ? r.display : `Trader ${r.rank}`);
  app.replaceChildren(h('div', { class: 'board' },
    h('div', { class: 'split no-print', style: { marginBottom: '18px' } }, h('a', { class: 'btn small ghost', href: `#/class/${c.id}` }, 'Back to class'), h('span', { class: `status ${(state.me?.market || c.market).state}` }, h('i', { class: 'dot' }), marketLine(c.market))),
    h('div', { class: 'board-head' },
      h('div', {},
        h('h1', {}, c.name, h('span', {}, '.')),
        h('p', { class: 'muted board-sub', style: { fontSize: '24px', margin: '14px 0 0' } }, `${plural(rows.length, 'trader')}. Ranked by return.`)),
      h('div', { class: 'join' }, h('span', { class: 'join-label' }, 'Join code'), h('b', {}, c.code), h('span', {}, `Sign in at ${SITE.label}`))),
    mode === 'hidden' ? h('p', { class: 'muted', style: { fontSize: '28px' } }, 'Standings are hidden for this class.') : h('table', {},
      h('thead', {}, h('tr', {}, h('th', { class: 'n' }, 'Rank'), h('th', {}, 'Trader'), h('th', { class: 'n' }, 'Return'), h('th', { class: 'n' }, 'Value'), h('th', { class: 'n' }, 'Biggest holding'))),
      h('tbody', {}, rows.slice(0, 15).map((r) => h('tr', { class: r.rank <= 3 ? 'top3' : null },
        h('td', { class: 'rank' }, r.rank), h('td', {}, nameFor(r)), h('td', { class: `n ${tone(r.returnPct)}` }, pct(r.returnPct)), h('td', { class: 'n' }, money0C(r.valueCents)), h('td', { class: 'n holding' }, r.biggestSymbol || 'Cash'))))),
    bench != null || c.holdings.length ? h('div', { class: 'board-foot' },
      bench != null ? h('div', {}, h('div', { class: 'label' }, 'S&P 500 since the start'), h('div', { class: `value ${tone(bench)}` }, pct(bench))) : null,
      c.holdings.length ? h('div', {}, h('div', { class: 'label' }, 'Most held'), h('div', { class: 'value' }, c.holdings.slice(0, 5).map((x) => `${x.symbol} (${x.holders})`).join('  ·  '))) : null) : null));
  state.refresh = setInterval(() => { if (!document.hidden) board(id); }, 30_000);
}

// ---------------------------------------------------------------- cards --
async function cards(id) {
  let c;
  try { c = await loadClass(id); } catch (error) { if (error.status !== 401) failed(error); return; }
  document.title = `${c.name} login cards`;
  const rows = [...c.standings].sort((a, b) => a.name.localeCompare(b.name));
  app.replaceChildren(h('main', {},
    h('div', { class: 'split no-print', style: { marginBottom: '14px' } }, h('a', { class: 'btn ghost', href: `#/class/${c.id}` }, 'Back to class'), h('button', { class: 'btn primary', onclick: () => window.print() }, 'Print')),
    h('p', { class: 'muted no-print' }, `${plural(rows.length, 'card')}. Cut along the dashed lines.`),
    h('div', { class: 'print-cards' }, rows.map((r) => h('div', { class: 'print-card' },
      h('div', {}, h('b', {}, r.name)),
      h('div', {}, `Class: ${c.name}`),
      h('div', {}, `Go to ${SITE.label}`),
      h('div', {}, 'Join code ', h('b', {}, c.code), '   PIN ', h('b', {}, r.pin)))))));
}

route();
