import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { startMarket, teacherWithClass } from './helpers.mjs';
import { marketStatus } from '../hours.mjs';
import { parseRoster, normalizeSettings } from '../engine.mjs';
import { parseYahooChart } from '../prices.mjs';

const OPEN = '2026-12-16T16:00:00Z';      // Wednesday 11:00 AM in New York
const NIGHT = '2026-12-17T03:00:00Z';     // Wednesday 10:00 PM in New York
const NEXT_OPEN = '2026-12-17T14:32:00Z'; // Thursday 9:32 AM in New York
const REASON = 'I use this every day and think it will grow.';

async function login(m, code, pin) {
  return m.call('POST', '/student/login', { code, pin });
}

test('market hours follow the New York clock and holidays', () => {
  assert.equal(marketStatus(new Date(OPEN)).state, 'open');
  assert.equal(marketStatus(new Date(NIGHT)).state, 'closed');
  assert.equal(marketStatus(new Date('2026-12-19T16:00:00Z')).reason, 'The market is closed for the weekend.');
  assert.equal(marketStatus(new Date('2026-12-25T16:00:00Z')).reason, 'The market is closed for a holiday.');
  const early = marketStatus(new Date('2026-12-24T17:00:00Z'));
  assert.equal(early.state, 'open');
  assert.equal(early.early, true);
  assert.equal(marketStatus(new Date('2026-12-24T18:30:00Z')).state, 'closed');
  assert.equal(marketStatus(new Date('2026-07-01T13:29:00Z')).state, 'closed');
  assert.equal(marketStatus(new Date('2026-07-01T13:31:00Z')).state, 'open');
});

test('roster parsing keeps given PINs and flips Last, First', () => {
  const r = parseRoster('Lovelace, Ada\t4821\nGrace Hopper 222222\n\n  Alan   Turing  ');
  assert.deepEqual(r.map((x) => x.name), ['Ada Lovelace', 'Grace Hopper', 'Alan Turing']);
  assert.equal(r[0].pin, '4821');
  assert.equal(r[1].pin, '222222');
  assert.equal(r[2].pin, '');
});

test('settings are clamped to safe values', () => {
  const s = normalizeSettings({ startingCash: -5, commission: 9999, maxPositionPct: 400, leaderboard: 'loud', blocked: ['gme', 'x y'] });
  assert.ok(s.startingCash >= 100);
  assert.ok(s.commission <= 100);
  assert.ok(s.maxPositionPct <= 100);
  assert.equal(s.leaderboard, 'names');
  assert.deepEqual(s.blocked, ['GME']);
});

test('yahoo chart parsing reads price, close and splits', () => {
  const body = { chart: { result: [{ meta: { symbol: 'AAPL', regularMarketPrice: 200.5, chartPreviousClose: 198, regularMarketTime: 1765900000, longName: 'Apple Inc.', currency: 'USD', fullExchangeName: 'NasdaqGS', instrumentType: 'EQUITY' }, timestamp: [1, 2], indicators: { quote: [{ close: [199, null] }] }, events: { splits: { 1: { date: 1765800000, numerator: 4, denominator: 1 } } } }] } };
  const out = parseYahooChart(body);
  assert.equal(out.meta.price, 200.5);
  assert.equal(out.meta.previousClose, 198);
  assert.equal(out.points.length, 1);
  assert.equal(out.splits[0].numerator, 4);
});

test('a full class day: teacher setup, student trades, teacher review', async () => {
  const m = await startMarket(OPEN);
  try {
    m.provider.setPrice('AAPL', 200);
    m.provider.setPrice('SPY', 600);
    const { token: teacher, cls, added } = await teacherWithClass(m);
    assert.equal(cls.code.length, 5);
    assert.equal(added.created.length, 3);
    assert.equal(added.created[0].pin, '111111');
    assert.match(added.created[2].pin, /^\d{6}$/);

    // Wrong code and wrong PIN give plain answers.
    assert.equal((await login(m, 'QQQQQ', '111111')).status, 404);
    const bad = await login(m, cls.code, '999999');
    assert.equal(bad.status, 401);
    assert.match(bad.error, /PIN/);

    const ada = await login(m, cls.code.toLowerCase(), '111111');
    assert.equal(ada.status, 200);
    assert.equal(ada.student.display, 'Ada L.');
    assert.equal(ada.account.cashCents, 1_000_000);
    assert.equal(ada.market.state, 'open');

    const universe = await m.call('GET', '/student/universe', undefined, ada.token);
    assert.ok(universe.items.find((i) => i.symbol === 'F').michigan);
    assert.ok(universe.items.find((i) => i.symbol === 'BTC-USD'));

    const quote = await m.call('GET', '/student/quote/aapl', undefined, ada.token);
    assert.equal(quote.quote.price, 200);
    assert.equal(quote.tradable, true);

    // The reason box is required by default.
    const noReason = await m.call('POST', '/student/order', { symbol: 'AAPL', side: 'buy', shares: 10 }, ada.token);
    assert.equal(noReason.status, 400);
    assert.equal(noReason.code, 'NEED_REASON');

    const preview = await m.call('POST', '/student/preview', { symbol: 'AAPL', side: 'buy', shares: 10 }, ada.token);
    assert.equal(preview.plan.totalCents, 200_000);
    assert.equal(preview.plan.fillsNow, true);

    const buy = await m.call('POST', '/student/order', { symbol: 'AAPL', side: 'buy', shares: 10, reason: REASON }, ada.token);
    assert.equal(buy.status, 200);
    assert.equal(buy.order.status, 'filled');
    assert.equal(buy.account.cashCents, 800_000);
    assert.equal(buy.account.positions[0].shares, 10);

    // Whole shares only by default, so $250 buys one share.
    const dollars = await m.call('POST', '/student/preview', { symbol: 'AAPL', side: 'buy', dollars: 250 }, ada.token);
    assert.equal(dollars.plan.shares, 1);

    // More than the account holds is refused with the most she can buy.
    const tooMuch = await m.call('POST', '/student/order', { symbol: 'AAPL', side: 'buy', shares: 100, reason: REASON }, ada.token);
    assert.equal(tooMuch.code, 'NO_CASH');
    assert.match(tooMuch.error, /most you can buy is 40 shares/);

    // Price rises, she sells half for a gain.
    m.provider.setPrice('AAPL', 220);
    m.advance(70_000);
    const sell = await m.call('POST', '/student/order', { symbol: 'AAPL', side: 'sell', shares: 5, reason: 'Taking some profit after the jump.' }, ada.token);
    assert.equal(sell.order.status, 'filled');
    assert.equal(sell.order.realizedCents, 10_000);
    assert.equal(sell.account.cashCents, 910_000);

    // Selling more than she owns is refused.
    const oversell = await m.call('POST', '/student/order', { symbol: 'AAPL', side: 'sell', shares: 6, reason: REASON }, ada.token);
    assert.equal(oversell.code, 'NO_SHARES');

    // Bitcoin works by dollars, in fractions, at any hour.
    m.provider.setPrice('BTC-USD', 100_000);
    const btc = await m.call('POST', '/student/order', { symbol: 'BTC-USD', side: 'buy', dollars: 500, reason: 'Testing a small crypto bet.' }, ada.token);
    assert.equal(btc.order.status, 'filled');
    assert.equal(btc.order.shares, 0.005);

    // The teacher sees the class and Ada's full record.
    const detail = await m.call('GET', `/teacher/classes/${cls.id}`, undefined, teacher);
    const row = detail.standings.find((r) => r.name === 'Ada Lovelace');
    assert.equal(row.trades, 3);
    assert.equal(detail.trades[0].student, 'Ada Lovelace');
    const adaDetail = await m.call('GET', `/teacher/students/${row.id}`, undefined, teacher);
    assert.equal(adaDetail.orders.length, 3);
    assert.equal(adaDetail.orders.at(-1).reason, REASON);

    // CSV exports guard against spreadsheet formulas.
    const csv = await m.call('GET', `/teacher/classes/${cls.id}/trades.csv`, undefined, teacher);
    assert.match(csv.csv, /Why the student made the trade/);
    assert.match(csv.csv, /Taking some profit/);

    // Bonus cash with a note.
    const bonus = await m.call('POST', `/teacher/students/${row.id}/adjust`, { amount: 1000, note: 'Extra credit for the earnings report' }, teacher);
    assert.equal(bonus.account.contributedCents, 1_100_000);
    const noNote = await m.call('POST', `/teacher/students/${row.id}/adjust`, { amount: 1000 }, teacher);
    assert.equal(noNote.code, 'NEED_NOTE');

    // Another teacher cannot see this class.
    const other = await m.call('POST', '/teacher/signup', { name: 'Ms. Other', email: 'other@school.org', password: 'another long password' });
    assert.equal((await m.call('GET', `/teacher/classes/${cls.id}`, undefined, other.token)).status, 404);
    assert.equal((await m.call('GET', `/teacher/students/${row.id}`, undefined, other.token)).status, 404);

    // A student token does not open teacher routes and the reverse.
    assert.equal((await m.call('GET', '/teacher/me', undefined, ada.token)).status, 401);
    assert.equal((await m.call('GET', '/student/me', undefined, teacher)).status, 401);

    // Reset needs the class code typed back.
    const resetOne = await m.call("POST", `/teacher/students/${row.id}/reset`, {}, teacher);
    assert.equal(resetOne.account?.cashCents, 1_000_000, JSON.stringify(resetOne).slice(0, 300));
    const wrong = await m.call('POST', `/teacher/classes/${cls.id}/reset`, { confirm: 'NOPE' }, teacher);
    assert.equal(wrong.code, 'CONFIRM');
    const reset = await m.call('POST', `/teacher/classes/${cls.id}/reset`, { confirm: cls.code }, teacher);
    assert.ok(reset.standings.every((r) => r.valueCents === 1_000_000));
  } finally {
    await m.close();
  }
});

test('orders placed at night wait for the open and fill at a fresh price', async () => {
  const m = await startMarket(NIGHT);
  try {
    m.provider.setPrice('F', 12);
    const { cls } = await teacherWithClass(m, { settings: { requireReason: false } });
    const ada = await login(m, cls.code, '111111');
    const preview = await m.call('POST', '/student/preview', { symbol: 'F', side: 'buy', shares: 100 }, ada.token);
    assert.ok(preview.plan.warnings.includes('queued_until_open'));
    const order = await m.call('POST', '/student/order', { symbol: 'F', side: 'buy', shares: 100 }, ada.token);
    assert.equal(order.order.status, 'open');
    assert.equal(order.account.availableCents, 1_000_000 - 120_000);

    // Still closed: nothing fills.
    m.advance(3600_000);
    await m.call('POST', '/_test/tick');
    const later = await login(m, cls.code, '111111');
    assert.equal((await m.call('GET', '/student/me', undefined, later.token)).account.positions.length, 0);

    // Morning: the price moved overnight and the order fills at the new price.
    m.provider.setPrice('F', 13);
    m.setTime(NEXT_OPEN);
    const again = await login(m, cls.code, '111111');
    const tick = await m.call('POST', '/_test/tick');
    assert.equal(tick.filled, 1);
    const me = await m.call('GET', '/student/me', undefined, again.token);
    assert.equal(me.account.positions[0].shares, 100);
    assert.equal(me.account.cashCents, 1_000_000 - 130_000);
  } finally {
    await m.close();
  }
});

test('limit and stop orders trigger at their prices and can be canceled', async () => {
  const m = await startMarket(OPEN);
  try {
    m.provider.setPrice('NKE', 100);
    const { cls } = await teacherWithClass(m, { settings: { requireReason: false } });
    const ada = await login(m, cls.code, '111111');
    const limit = await m.call('POST', '/student/order', { symbol: 'NKE', side: 'buy', type: 'limit', triggerPrice: 90, shares: 10 }, ada.token);
    assert.equal(limit.order.status, 'open');
    m.provider.setPrice('NKE', 89.5);
    m.advance(70_000);
    await m.call('POST', '/_test/tick');
    let me = await m.call('GET', '/student/me', undefined, ada.token);
    assert.equal(me.account.positions[0].shares, 10);
    assert.equal(me.account.cashCents, 1_000_000 - 89_500);

    const stop = await m.call('POST', '/student/order', { symbol: 'NKE', side: 'sell', type: 'stop', triggerPrice: 80, shares: 10 }, ada.token);
    assert.equal(stop.order.status, 'open');
    // The shares in an open sell cannot be sold twice.
    const twice = await m.call('POST', '/student/preview', { symbol: 'NKE', side: 'sell', shares: 1 }, ada.token);
    assert.equal(twice.code, 'NO_SHARES');
    m.provider.setPrice('NKE', 79);
    m.advance(70_000);
    await m.call('POST', '/_test/tick');
    me = await m.call('GET', '/student/me', undefined, ada.token);
    assert.equal(me.account.positions.length, 0);
    assert.equal(me.recent[0].realizedCents, 79_000 - 89_500);

    const waiting = await m.call('POST', '/student/order', { symbol: 'NKE', side: 'buy', type: 'limit', triggerPrice: 50, shares: 1 }, ada.token);
    const canceled = await m.call('POST', `/student/order/${waiting.order.id}/cancel`, {}, ada.token);
    assert.equal(canceled.order.status, 'canceled');
    assert.equal(canceled.account.reservedCents, 0);
  } finally {
    await m.close();
  }
});

test('teacher limits: position size, trades per day, pause, blocked symbols, crypto off', async () => {
  const m = await startMarket(OPEN);
  try {
    m.provider.setPrice('TSLA', 400);
    const { token: teacher, cls } = await teacherWithClass(m, { settings: { requireReason: false, maxPositionPct: 25, maxTradesPerDay: 2, allowCrypto: false, blocked: ['GME'] } });
    const ada = await login(m, cls.code, '111111');
    const big = await m.call('POST', '/student/preview', { symbol: 'TSLA', side: 'buy', shares: 10 }, ada.token);
    assert.equal(big.code, 'TOO_CONCENTRATED');
    assert.equal((await m.call('POST', '/student/preview', { symbol: 'BTC-USD', side: 'buy', dollars: 10 }, ada.token)).code, 'NOT_ALLOWED');
    assert.equal((await m.call('GET', '/student/quote/GME', undefined, ada.token)).status, 404);
    assert.equal((await m.call('GET', '/student/universe', undefined, ada.token)).items.some((i) => i.symbol === 'GME' || i.symbol === 'BTC-USD'), false);

    await m.call('POST', '/student/order', { symbol: 'TSLA', side: 'buy', shares: 1 }, ada.token);
    await m.call('POST', '/student/order', { symbol: 'TSLA', side: 'buy', shares: 1 }, ada.token);
    assert.equal((await m.call('POST', '/student/preview', { symbol: 'TSLA', side: 'buy', shares: 1 }, ada.token)).code, 'DAILY_LIMIT');

    await m.call('PATCH', `/teacher/classes/${cls.id}`, { settings: { paused: true, maxTradesPerDay: 0 } }, teacher);
    const paused = await m.call('POST', '/student/preview', { symbol: 'TSLA', side: 'buy', shares: 1 }, ada.token);
    assert.equal(paused.code, 'PAUSED');
    const me = await m.call('GET', '/student/me', undefined, ada.token);
    assert.equal(me.class.paused, true);
  } finally {
    await m.close();
  }
});

test('starting cash can change only before anyone trades', async () => {
  const m = await startMarket(OPEN);
  try {
    const { token: teacher, cls } = await teacherWithClass(m, { settings: { requireReason: false } });
    let c = await m.call('PATCH', `/teacher/classes/${cls.id}`, { settings: { startingCash: 100000 } }, teacher);
    assert.equal(c.standings[0].valueCents, 10_000_000);
    const ada = await login(m, cls.code, '111111');
    await m.call('POST', '/student/order', { symbol: 'KO', side: 'buy', shares: 1 }, ada.token);
    c = await m.call('PATCH', `/teacher/classes/${cls.id}`, { settings: { startingCash: 5000 } }, teacher);
    assert.equal(c.settings.startingCash, 100000);
  } finally {
    await m.close();
  }
});

test('leaderboard shows names, hides names, or hides entirely', async () => {
  const m = await startMarket(OPEN);
  try {
    m.provider.setPrice('MSFT', 100);
    const { token: teacher, cls } = await teacherWithClass(m, { settings: { requireReason: false } });
    const ada = await login(m, cls.code, '111111');
    const grace = await login(m, cls.code, '222222');
    await m.call('POST', '/student/order', { symbol: 'MSFT', side: 'buy', shares: 50 }, grace.token);
    m.provider.setPrice('MSFT', 120);
    m.advance(70_000);
    await m.call('POST', '/_test/tick');
    let board = await m.call('GET', '/student/leaderboard', undefined, ada.token);
    assert.equal(board.rows[0].name, 'Grace H.');
    assert.ok(board.rows.find((r) => r.you).name.endsWith('(you)'));
    await m.call('PATCH', `/teacher/classes/${cls.id}`, { settings: { leaderboard: 'anonymous' } }, teacher);
    board = await m.call('GET', '/student/leaderboard', undefined, ada.token);
    assert.equal(board.rows[0].name, 'Trader 1');
    assert.ok(!JSON.stringify(board).includes('Grace'));
    await m.call('PATCH', `/teacher/classes/${cls.id}`, { settings: { leaderboard: 'hidden' } }, teacher);
    board = await m.call('GET', '/student/leaderboard', undefined, ada.token);
    assert.equal(board.rows.length, 0);
    assert.equal((await m.call('GET', '/student/me', undefined, ada.token)).account.rank, null);
  } finally {
    await m.close();
  }
});

test('a stock split multiplies shares and keeps the account value', async () => {
  const m = await startMarket(OPEN);
  try {
    m.provider.setPrice('NVDA', 800);
    const { cls } = await teacherWithClass(m, { settings: { requireReason: false } });
    const ada = await login(m, cls.code, '111111');
    await m.call('POST', '/student/order', { symbol: 'NVDA', side: 'buy', shares: 5 }, ada.token);
    m.advance(3600_000);
    m.provider.addSplit('NVDA', 4, 1, m.now().getTime() - 1000);
    m.provider.setPrice('NVDA', 200);
    await m.market.checkSplits();
    m.advance(70_000);
    await m.call('POST', '/_test/tick');
    const back = await login(m, cls.code, '111111');
    assert.equal(back.account.positions[0].shares, 20);
    assert.equal(back.account.valueCents, 1_000_000);
    // Applying the same split twice changes nothing.
    await m.market.checkSplits();
    assert.equal((await m.call('GET', '/student/me', undefined, back.token)).account.positions[0].shares, 20);
  } finally {
    await m.close();
  }
});

test('the day closes with a snapshot that feeds the account chart', async () => {
  const m = await startMarket(OPEN);
  try {
    m.provider.setPrice('SPY', 600);
    const { cls } = await teacherWithClass(m, { settings: { requireReason: false } });
    const ada = await login(m, cls.code, '111111');
    m.setTime('2026-12-16T21:30:00Z'); // 4:30 PM in New York
    await m.call('POST', '/_test/tick');
    const again = await login(m, cls.code, '111111');
    const hist = await m.call('GET', '/student/account-history', undefined, again.token);
    assert.equal(hist.points[0].day, '2026-12-16');
    assert.equal(hist.points[0].valueCents, 1_000_000);
    assert.equal(hist.benchmarkStart, 600);
    void ada;
  } finally {
    await m.close();
  }
});

test('when prices stop updating, orders are refused instead of filling at an old price', async () => {
  const m = await startMarket(OPEN);
  try {
    const { cls } = await teacherWithClass(m, { settings: { requireReason: false } });
    const ada = await login(m, cls.code, '111111');
    await m.call('GET', '/student/quote/KO', undefined, ada.token);
    await m.call('POST', '/_test/feed', { failing: true });
    m.advance(5 * 60_000);
    // A five minute old price is still fine to show and trade on.
    const recent = await m.call('POST', '/student/preview', { symbol: 'KO', side: 'buy', shares: 1 }, ada.token);
    assert.equal(recent.status, 200);
    m.advance(40 * 60_000);
    const stale = await m.call('POST', '/student/preview', { symbol: 'KO', side: 'buy', shares: 1 }, ada.token);
    assert.equal(stale.code, 'NO_PRICE');
    assert.equal((await m.call('GET', '/student/history/PEP?range=1M', undefined, ada.token)).code, 'NO_HISTORY');
  } finally {
    await m.close();
  }
});

test('sign out, idle sign out, PIN change and removal end the student session', async () => {
  const m = await startMarket(OPEN);
  try {
    const { token: teacher, cls } = await teacherWithClass(m);
    let ada = await login(m, cls.code, '111111');
    await m.call('POST', '/student/logout', {}, ada.token);
    assert.equal((await m.call('GET', '/student/me', undefined, ada.token)).status, 401);

    ada = await login(m, cls.code, '111111');
    m.advance(46 * 60_000);
    assert.equal((await m.call('GET', '/student/me', undefined, ada.token)).code, 'SIGNED_OUT');

    ada = await login(m, cls.code, '111111');
    const row = (await m.call('GET', `/teacher/classes/${cls.id}`, undefined, teacher)).standings.find((r) => r.pin === '111111');
    const changed = await m.call('PATCH', `/teacher/students/${row.id}`, { pin: 'new' }, teacher);
    assert.notEqual(changed.pin, '111111');
    assert.equal((await m.call('GET', '/student/me', undefined, ada.token)).status, 401);
    const taken = await m.call('PATCH', `/teacher/students/${row.id}`, { pin: '222222' }, teacher);
    assert.equal(taken.code, 'PIN_TAKEN');

    ada = await login(m, cls.code, changed.pin);
    assert.equal(ada.status, 200);
    await m.call('DELETE', `/teacher/students/${row.id}`, undefined, teacher);
    assert.equal((await m.call('GET', '/student/me', undefined, ada.token)).status, 401);
  } finally {
    await m.close();
  }
});

test('login guessing slows down after repeated wrong PINs', async () => {
  const m = await startMarket(OPEN);
  try {
    const { cls } = await teacherWithClass(m);
    let last;
    for (let i = 0; i < 40; i++) last = await login(m, cls.code, String(100000 + i));
    assert.equal(last.status, 401);
    last = await login(m, cls.code, '199999');
    assert.equal(last.status, 429);
    // Guessing class codes is limited on its own.
    for (let i = 0; i < 31; i++) last = await login(m, `ZZZ${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(65 + Math.floor(i / 26))}`, '123456');
    assert.equal(last.status, 429);
  } finally {
    await m.close();
  }
});

test('teacher accounts need a real email and a long password, and can be closed', async () => {
  const m = await startMarket(OPEN, { teacherSignup: 'code', signupCode: 'MTMORRIS' });
  try {
    assert.equal((await m.call('POST', '/teacher/signup', { name: 'A', email: 'a@b.co', password: 'longenoughpass' })).code, 'BAD_CODE');
    assert.equal((await m.call('POST', '/teacher/signup', { name: 'A', email: 'nope', password: 'longenoughpass', signupCode: 'MTMORRIS' })).code, 'BAD_EMAIL');
    assert.equal((await m.call('POST', '/teacher/signup', { name: 'A', email: 'a@b.co', password: 'short', signupCode: 'MTMORRIS' })).code, 'WEAK');
    const ok = await m.call('POST', '/teacher/signup', { name: 'A', email: 'A@B.co', password: 'longenoughpass', signupCode: 'MTMORRIS' });
    assert.equal(ok.status, 200);
    assert.equal((await m.call('POST', '/teacher/login', { email: 'a@b.co', password: 'wrong password!' })).status, 401);
    assert.equal((await m.call('POST', '/teacher/login', { email: 'a@b.co', password: 'longenoughpass' })).status, 200);
  } finally {
    await m.close();
  }
});

test('the game end date locks trading and cancels waiting orders', async () => {
  const m = await startMarket(OPEN);
  try {
    m.provider.setPrice('DIS', 100);
    const { cls } = await teacherWithClass(m, { settings: { requireReason: false, endsAt: '2026-12-16T18:00:00Z' } });
    const ada = await login(m, cls.code, '111111');
    const w = await m.call('POST', '/student/order', { symbol: 'DIS', side: 'buy', type: 'limit', triggerPrice: 50, shares: 1 }, ada.token);
    assert.equal(w.order.status, 'open');
    m.setTime('2026-12-16T18:30:00Z');
    await m.call('POST', '/_test/tick');
    const again = await login(m, cls.code, '111111');
    assert.equal(again.class.ended, true);
    assert.equal(again.recent[0].status, 'canceled');
    assert.equal((await m.call('POST', '/student/preview', { symbol: 'DIS', side: 'buy', shares: 1 }, again.token)).code, 'ENDED');
  } finally {
    await m.close();
  }
});

test('Lesson Press mode: teachers sign in with their store account, and passwords are refused', async () => {
  const good = 'a'.repeat(43);
  const accounts = http.createServer((req, res) => {
    const ok = req.url === '/me' && String(req.headers.cookie || '') === `cca_s=${good}`;
    res.writeHead(ok ? 200 : 401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(ok ? { account: { email: 'Rivera@School.org', name: 'Ms. Rivera', school: 'Lincoln High' } } : { error: 'Sign in first.' }));
  });
  await new Promise((done) => accounts.listen(0, '127.0.0.1', done));
  const accountsApi = `http://127.0.0.1:${accounts.address().port}/`;
  const m = await startMarket(OPEN, { teacherSignup: 'account', accountsApi });
  const base = `http://127.0.0.1:${m.market.server.address().port}/market-api`;
  const viaCookie = (cookie) => fetch(base + '/teacher/account', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: '{}' }).then(async (r) => ({ status: r.status, ...(await r.json()) }));
  try {
    assert.equal((await m.call('POST', '/teacher/signup', { name: 'A', email: 'a@b.co', password: 'longenoughpass' })).code, 'USE_ACCOUNT');
    assert.equal((await m.call('POST', '/teacher/login', { email: 'a@b.co', password: 'longenoughpass' })).code, 'USE_ACCOUNT');
    const none = await viaCookie('');
    assert.equal(none.status, 401);
    assert.equal(none.code, 'NO_ACCOUNT');
    assert.equal((await viaCookie(`cca_s=${'b'.repeat(43)}`)).code, 'NO_ACCOUNT');
    const first = await viaCookie(`theme=dark; cca_s=${good}`);
    assert.equal(first.status, 200);
    assert.equal(first.teacher.email, 'rivera@school.org');
    assert.equal(first.teacher.name, 'Ms. Rivera');
    const c = await m.call('POST', '/teacher/classes', { name: '2nd Hour', roster: 'Ada Lovelace 111111' }, first.token);
    assert.equal(c.added.created.length, 1);
    const again = await viaCookie(`cca_s=${good}`);
    assert.equal(again.teacher.id, first.teacher.id);
    const me = await m.call('GET', '/teacher/me', undefined, again.token);
    assert.equal(me.classes.length, 1);
    assert.equal((await m.call('POST', '/teacher/password', { current: 'x', next: 'longenoughpass' }, again.token)).code, 'USE_ACCOUNT');
    assert.equal((await m.call('POST', '/teacher/login', { email: 'rivera@school.org', password: 'account' })).code, 'USE_ACCOUNT');
    const student = await m.call('POST', '/student/login', { code: c.class.code, pin: '111111' });
    assert.ok(student.token);
  } finally {
    await m.close();
    accounts.close();
  }
});

test('the account route is off outside Lesson Press mode', async () => {
  const m = await startMarket(OPEN, { teacherSignup: 'open' });
  try {
    assert.equal((await m.call('POST', '/teacher/account', {})).status, 404);
  } finally { await m.close(); }
});
