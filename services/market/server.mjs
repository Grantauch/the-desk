// Opening Bell: the class stock market server for grant-desk.com.
// Node 22, no dependencies beyond the standard library (node:sqlite).
//
//   PORT=4310 HOST=127.0.0.1 MARKET_DB=/srv/market/data/market.db node server.mjs
//
// Every route lives under /market-api so Caddy can pass that one path from
// grant-desk.com straight to this server. Set STATIC_DIR to also serve the
// site's public folder for local development and the browser tests.

import http from 'node:http';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openDb } from './db.mjs';
import { liveProvider, fixtureProvider, priceBook, RANGES } from './prices.mjs';
import { UNIVERSE, SECTORS, BENCHMARK, bySymbol, isCrypto, normalizeSymbol } from './universe.mjs';
import { marketStatus, nyDateKey, afterCloseOf, isOpen } from './hours.mjs';
import {
  TradeError, DEFAULT_SETTINGS, normalizeSettings, parseRoster, newPin, classCode, displayName,
  loadStudent, account, planOrder, placeOrder, cancelOrder, matchOrders, publicOrder, standings,
  snapshot, applySplit, symbolAllowed, cents, assetKind,
} from './engine.mjs';

const API = '/market-api';
const STUDENT_IDLE_MS = 45 * 60_000;
const TEACHER_TTL_MS = 30 * 86400_000;

class HttpError extends Error {
  constructor(status, message, code = 'ERROR') { super(message); this.status = status; this.code = code; }
}

// --------------------------------------------------------------- helpers --
const sha = (s) => createHash('sha256').update(s).digest('hex');

function hashPassword(password) {
  const salt = randomBytes(16);
  const key = scryptSync(password, salt, 32);
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}

function checkPassword(password, stored) {
  const [, salt, key] = String(stored).split('$');
  if (!salt || !key) return false;
  const want = Buffer.from(key, 'base64');
  const got = scryptSync(password, Buffer.from(salt, 'base64'), want.length);
  return timingSafeEqual(want, got);
}

function limiter(max, windowMs) {
  const hits = new Map();
  return {
    blocked(key, now = Date.now()) {
      const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
      hits.set(key, list);
      return list.length >= max;
    },
    hit(key, now = Date.now()) {
      const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
      list.push(now);
      hits.set(key, list);
      if (hits.size > 5000) hits.delete(hits.keys().next().value);
    },
  };
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

// ---------------------------------------------------------------- server --
export function createMarket({
  dbFile = ':memory:', provider = null, now = () => new Date(), staticDir = null,
  origins = [], teacherSignup = 'open', signupCode = '', testHooks = false, tickMs = 30_000,
  accountsApi = '', accountLookup = null,
} = {}) {
  const db = openDb(dbFile);
  const prov = provider || liveProvider();
  const book = priceBook(prov, { now: () => now().getTime() });
  const viewed = new Map();
  const extraKnown = new Map(JSON.parse(db.kvGet('extraKnown') || '[]'));
  // A whole school reaches us from one address, so wrong PINs count per class from
  // each address. One class mistyping cannot lock out another class or the school.
  const studentFails = limiter(40, 10 * 60_000);
  const codeFails = limiter(30, 10 * 60_000);
  const classFails = limiter(100, 10 * 60_000);
  const teacherFails = limiter(10, 15 * 60_000);
  const orderRate = limiter(30, 60_000);
  const signupRate = limiter(5, 3600_000);
  const accountRate = limiter(60, 15 * 60_000);
  const accountMode = teacherSignup === 'account';

  // TEACHER_SIGNUP=account (The Lesson Press): teachers sign in with their store account. The page sends the
  // store's sign in cookie along, and the account server says whose it is. Only the email and name are kept.
  const findAccount = accountLookup || (async (cookieHeader) => {
    const m = /(?:^|;\s*)cca_s=([A-Za-z0-9_-]{43})(?:;|$)/.exec(cookieHeader || '');
    if (!m || !accountsApi) return null;
    let res;
    try {
      res = await fetch(accountsApi.replace(/\/+$/, '') + '/me', { headers: { cookie: `cca_s=${m[1]}`, accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(6000) });
    } catch { throw new HttpError(503, 'The Lesson Press account server could not be reached. Try again in a minute.', 'ACCOUNTS_DOWN'); }
    if (res.status === 401 || res.status === 403) return null;
    if (!res.ok) throw new HttpError(503, 'The Lesson Press account server could not be reached. Try again in a minute.', 'ACCOUNTS_DOWN');
    const body = await res.json().catch(() => null);
    return body?.account || null;
  });
  const useAccount = () => new HttpError(403, 'Sign in with your Lesson Press account.', 'USE_ACCOUNT');

  const lookup = async (symbol) => {
    if (extraKnown.has(symbol)) return extraKnown.get(symbol);
    const found = await prov.lookup(symbol).catch(() => null);
    if (found) {
      extraKnown.set(symbol, found);
      db.kvSet('extraKnown', JSON.stringify([...extraKnown]));
    }
    return found;
  };
  const infoFor = (symbol) => bySymbol.get(symbol) || extraKnown.get(symbol) || null;

  // ----------------------------------------------------------- sessions --
  function issue(kind, id) {
    const token = randomBytes(32).toString('base64url');
    const t = now().getTime();
    db.run('INSERT INTO sessions(token_hash, kind, subject_id, created, last_seen, expires) VALUES(?, ?, ?, ?, ?, ?)', sha(token), kind, id, t, t, t + (kind === 'teacher' ? TEACHER_TTL_MS : 12 * 3600_000));
    return token;
  }

  function session(req, kind) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) throw new HttpError(401, 'Sign in first.', 'SIGNED_OUT');
    const row = db.get('SELECT * FROM sessions WHERE token_hash = ?', sha(token));
    const t = now().getTime();
    if (!row || row.kind !== kind) throw new HttpError(401, 'Sign in first.', 'SIGNED_OUT');
    if (row.expires < t || (kind === 'student' && t - row.last_seen > STUDENT_IDLE_MS)) {
      db.run('DELETE FROM sessions WHERE token_hash = ?', row.token_hash);
      throw new HttpError(401, 'You were signed out. Sign in again.', 'SIGNED_OUT');
    }
    if (t - row.last_seen > 30_000) db.run('UPDATE sessions SET last_seen = ? WHERE token_hash = ?', t, row.token_hash);
    return row;
  }

  function currentStudent(req) {
    const s = session(req, 'student');
    const student = loadStudent(db, s.subject_id);
    if (!student) throw new HttpError(401, 'Your account was removed from this class.', 'SIGNED_OUT');
    return student;
  }

  function currentTeacher(req) {
    const s = session(req, 'teacher');
    const teacher = db.get('SELECT id, name, email FROM teachers WHERE id = ?', s.subject_id);
    if (!teacher) throw new HttpError(401, 'Sign in again.', 'SIGNED_OUT');
    return teacher;
  }

  function ownClass(teacher, id) {
    const c = db.get('SELECT * FROM classes WHERE id = ? AND teacher_id = ?', Number(id), teacher.id);
    if (!c) throw new HttpError(404, 'That class was not found.', 'NOT_FOUND');
    c.settings = normalizeSettings(JSON.parse(c.settings));
    return c;
  }

  function ownStudent(teacher, id) {
    const s = loadStudent(db, Number(id));
    if (!s || s.teacher_id !== teacher.id) throw new HttpError(404, 'That student was not found.', 'NOT_FOUND');
    return s;
  }

  // ------------------------------------------------------------- views --
  const status = () => {
    const m = marketStatus(now());
    return { ...m, now: now().toISOString(), feed: book.health().lastError && now().getTime() - book.health().lastSuccess > 10 * 60_000 ? 'down' : 'ok' };
  };

  function quoteView(symbol) {
    const q = book.peek(symbol);
    const info = infoFor(symbol);
    return {
      symbol,
      name: info?.name || q?.name || symbol,
      kind: info?.kind || assetKind(symbol),
      sector: info?.sector || null,
      michigan: info?.michigan || null,
      price: q?.price ?? null,
      previousClose: q?.previousClose ?? null,
      changePct: q?.price && q?.previousClose ? (q.price / q.previousClose - 1) * 100 : null,
      dayHigh: q?.dayHigh ?? null,
      dayLow: q?.dayLow ?? null,
      yearHigh: q?.yearHigh ?? null,
      yearLow: q?.yearLow ?? null,
      time: q?.time ?? null,
      source: q?.source ?? null,
    };
  }

  function studentClassView(st) {
    const s = st.settings;
    return {
      name: st.class_name,
      code: st.code,
      startingCash: s.startingCash,
      commission: s.commission,
      fractional: s.fractional,
      hours: s.hours,
      allowStocks: s.allowStocks,
      allowFunds: s.allowFunds,
      allowCrypto: s.allowCrypto,
      allowAnySymbol: s.allowAnySymbol,
      maxPositionPct: s.maxPositionPct,
      maxTradesPerDay: s.maxTradesPerDay,
      requireReason: s.requireReason,
      advancedOrders: s.advancedOrders,
      leaderboard: s.leaderboard,
      paused: s.paused,
      endsAt: s.endsAt,
      ended: Boolean(st.archived) || Boolean(s.endsAt && now() >= new Date(s.endsAt)),
    };
  }

  function benchmarkPct(st) {
    const bench = book.peek(BENCHMARK)?.price;
    return bench && st.benchmark_start ? (bench / st.benchmark_start - 1) * 100 : null;
  }

  function me(st) {
    const acct = account(db, book, st);
    const rows = standings(db, book, st.class_id);
    const mine = rows.find((r) => r.id === st.id);
    const recent = db.all("SELECT * FROM orders WHERE student_id = ? AND status != 'open' ORDER BY COALESCE(filled_at, created) DESC LIMIT 12", st.id).map(publicOrder);
    return {
      student: { name: st.name, display: displayName(st.name) },
      class: studentClassView(st),
      market: status(),
      account: { ...acct, benchmarkPct: benchmarkPct(st), rank: st.settings.leaderboard === 'hidden' ? null : mine?.rank ?? null, classSize: rows.length },
      recent,
    };
  }

  function allowedUniverse(settings) {
    const list = UNIVERSE.filter((u) => symbolAllowed(settings, u.symbol));
    if (settings.allowAnySymbol) for (const [sym, info] of extraKnown) if (symbolAllowed(settings, sym, info)) list.push({ ...info, symbol: sym });
    return list;
  }

  function leaderboardFor(st) {
    const mode = st.settings.leaderboard;
    if (mode === 'hidden') return { mode, rows: [] };
    const rows = standings(db, book, st.class_id).sort((a, b) => a.rank - b.rank);
    return {
      mode,
      rows: rows.map((r) => ({
        rank: r.rank,
        name: r.id === st.id ? `${r.display} (you)` : mode === 'names' ? r.display : `Trader ${r.rank}`,
        you: r.id === st.id,
        returnPct: r.returnPct,
        valueCents: r.valueCents,
        holdings: r.holdings,
      })),
      benchmarkPct: benchmarkPct(st),
    };
  }

  function accountHistory(st) {
    const snaps = db.all('SELECT day, value_cents, contributed_cents, benchmark FROM snapshots WHERE student_id = ? ORDER BY day', st.id);
    const acct = account(db, book, st);
    const bench = book.peek(BENCHMARK)?.price ?? null;
    const points = snaps.map((s) => ({ day: s.day, valueCents: s.value_cents, contributedCents: s.contributed_cents, benchmark: s.benchmark }));
    const today = nyDateKey(now());
    const last = points.at(-1);
    if (!last || last.day !== today) points.push({ day: today, valueCents: acct.valueCents, contributedCents: acct.contributedCents, benchmark: bench, live: true });
    else Object.assign(last, { valueCents: acct.valueCents, benchmark: bench ?? last.benchmark, live: true });
    return { startDay: nyDateKey(new Date(st.created)), benchmarkStart: st.benchmark_start, startingCents: cents(st.settings.startingCash), points };
  }

  function classSummary(c) {
    const rows = standings(db, book, c.id);
    const avg = rows.length ? rows.reduce((a, r) => a + r.returnPct, 0) / rows.length : 0;
    return { id: c.id, name: c.name, code: c.code, archived: Boolean(c.archived), created: c.created, students: rows.length, averageReturnPct: avg, leader: rows.sort((a, b) => a.rank - b.rank)[0]?.display || null, settings: normalizeSettings(typeof c.settings === 'string' ? JSON.parse(c.settings) : c.settings) };
  }

  function classDetail(c) {
    const rows = standings(db, book, c.id);
    const holdings = db.all('SELECT p.symbol, COUNT(*) AS holders, SUM(p.shares) AS shares FROM positions p JOIN students s ON s.id = p.student_id WHERE s.class_id = ? GROUP BY p.symbol ORDER BY holders DESC, p.symbol LIMIT 15', c.id)
      .map((h) => ({ ...h, name: infoFor(h.symbol)?.name || h.symbol, valueCents: cents(h.shares * (book.peek(h.symbol)?.price ?? 0)) }));
    const trades = db.all("SELECT o.*, s.name AS student FROM orders o JOIN students s ON s.id = o.student_id WHERE s.class_id = ? AND o.status IN ('filled','open','canceled') ORDER BY o.created DESC LIMIT 40", c.id)
      .map((o) => ({ ...publicOrder(o), student: o.student }));
    const bench = book.peek(BENCHMARK)?.price ?? null;
    return { ...classSummary(c), settings: c.settings, standings: rows, holdings, trades, benchmarkPrice: bench, market: status() };
  }

  function studentDetail(st) {
    const acct = account(db, book, st);
    const orders = db.all('SELECT * FROM orders WHERE student_id = ? ORDER BY created DESC LIMIT 200', st.id).map(publicOrder);
    const adjustments = db.all('SELECT amount_cents, note, created FROM adjustments WHERE student_id = ? ORDER BY created DESC', st.id);
    return { id: st.id, name: st.name, pin: st.pin, display: displayName(st.name), classId: st.class_id, lastActive: st.last_active, account: { ...acct, benchmarkPct: benchmarkPct(st) }, orders, adjustments, history: accountHistory(st) };
  }

  async function benchmarkNow() {
    try { return (await book.get(BENCHMARK, 10 * 60_000, 24 * 3600_000)).price; } catch { return null; }
  }

  async function addStudents(c, roster) {
    const parsed = parseRoster(roster);
    if (!parsed.length) throw new HttpError(400, 'Paste at least one student name, one per line.', 'EMPTY');
    const taken = new Set(db.all('SELECT pin FROM students WHERE class_id = ?', c.id).map((r) => r.pin));
    const bench = await benchmarkNow();
    const start = cents(c.settings.startingCash);
    const created = []; const skipped = [];
    db.tx(() => {
      for (const entry of parsed) {
        let pin = entry.pin;
        if (pin && taken.has(pin)) { skipped.push({ name: entry.name, reason: `PIN ${pin} is already used in this class` }); continue; }
        if (!pin) pin = newPin(taken);
        taken.add(pin);
        const r = db.run('INSERT INTO students(class_id, name, pin, cash_cents, contributed_cents, benchmark_start, created) VALUES(?, ?, ?, ?, ?, ?, ?)', c.id, entry.name, pin, start, start, bench, now().getTime());
        created.push({ id: Number(r.lastInsertRowid), name: entry.name, pin });
      }
    });
    return { created, skipped };
  }

  function resetStudent(id, startCents) {
    db.run('DELETE FROM positions WHERE student_id = ?', id);
    db.run('DELETE FROM orders WHERE student_id = ?', id);
    db.run('DELETE FROM adjustments WHERE student_id = ?', id);
    db.run('DELETE FROM snapshots WHERE student_id = ?', id);
    db.run('UPDATE students SET cash_cents = ?, contributed_cents = ?, benchmark_start = ?, created = ? WHERE id = ?', startCents, startCents, book.peek(BENCHMARK)?.price ?? null, now().getTime(), id);
  }

  const csvCell = (v) => {
    const s = v == null ? '' : String(v);
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const csv = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';

  // ------------------------------------------------------------ routes --
  const routes = [];
  const route = (method, pattern, handler) => {
    const keys = [];
    const re = new RegExp(`^${API}${pattern.replace(/:([a-z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; })}$`);
    routes.push({ method, re, keys, handler });
  };

  route('GET', '/health', () => ({ ok: true, prices: book.health(), market: marketStatus(now()).state }));
  route('GET', '/status', () => status());

  // Students
  route('POST', '/student/login', ({ body, ip }) => {
    const code = String(body.code || '').trim().toUpperCase().replace(/[^A-Z]/g, '');
    const pin = String(body.pin || '').trim().replace(/\D/g, '');
    const who = `${ip}|${code}`;
    if (codeFails.blocked(ip) || studentFails.blocked(who) || classFails.blocked(code)) throw new HttpError(429, 'Too many tries. Wait a few minutes, then try again.', 'SLOW_DOWN');
    const c = db.get('SELECT * FROM classes WHERE code = ?', code);
    const st = c && pin ? db.get('SELECT id FROM students WHERE class_id = ? AND pin = ?', c.id, pin) : null;
    if (!c) { codeFails.hit(ip); throw new HttpError(404, 'That class code was not found. Check the code on the board.', 'NO_CLASS'); }
    if (!st) { studentFails.hit(who); classFails.hit(code); throw new HttpError(401, 'That PIN does not match anyone in this class.', 'BAD_PIN'); }
    db.run('UPDATE students SET last_active = ? WHERE id = ?', now().getTime(), st.id);
    const student = loadStudent(db, st.id);
    return { token: issue('student', st.id), ...me(student) };
  });
  route('POST', '/student/logout', ({ req }) => {
    const header = req.headers.authorization || '';
    if (header.startsWith('Bearer ')) db.run('DELETE FROM sessions WHERE token_hash = ?', sha(header.slice(7).trim()));
    return { ok: true };
  });
  route('GET', '/student/me', ({ req }) => me(currentStudent(req)));
  route('GET', '/student/universe', ({ req }) => {
    const st = currentStudent(req);
    return { sectors: SECTORS, items: allowedUniverse(st.settings).map((u) => ({ ...quoteView(u.symbol), about: u.about || '', money: u.money || '' })) };
  });
  route('GET', '/student/quote/:symbol', async ({ req, params }) => {
    const st = currentStudent(req);
    const symbol = normalizeSymbol(params.symbol);
    let info = bySymbol.get(symbol);
    if (!info && st.settings.allowAnySymbol && symbol && !isCrypto(symbol)) info = await lookup(symbol);
    if (!info || !symbolAllowed(st.settings, symbol, info)) throw new HttpError(404, `${symbol || 'That symbol'} is not on your class's trading list.`, 'NOT_ALLOWED');
    viewed.set(symbol, now().getTime());
    try { await book.get(symbol, 60_000, 6 * 3600_000); } catch { /* the view shows the missing price */ }
    const acct = account(db, book, st);
    return {
      quote: quoteView(symbol),
      about: info.about || '', money: info.money || '',
      position: acct.positions.find((p) => p.symbol === symbol) || null,
      openOrders: acct.openOrders.filter((o) => o.symbol === symbol),
      tradable: !isCrypto(symbol) && st.settings.hours === 'market' ? isOpen(now()) : true,
    };
  });
  route('GET', '/student/history/:symbol', async ({ req, params, query }) => {
    const st = currentStudent(req);
    const symbol = normalizeSymbol(params.symbol);
    const info = infoFor(symbol);
    if (!info || !symbolAllowed(st.settings, symbol, info)) throw new HttpError(404, 'Not on your trading list.', 'NOT_ALLOWED');
    const range = RANGES[query.range] ? query.range : '1M';
    try {
      return { symbol, range, points: await book.history(symbol, range) };
    } catch {
      throw new HttpError(503, 'The chart could not load right now.', 'NO_HISTORY');
    }
  });
  route('GET', '/student/account-history', ({ req }) => accountHistory(currentStudent(req)));
  route('GET', '/student/leaderboard', ({ req }) => leaderboardFor(currentStudent(req)));
  route('GET', '/student/orders', ({ req }) => {
    const st = currentStudent(req);
    return { orders: db.all('SELECT * FROM orders WHERE student_id = ? ORDER BY created DESC LIMIT 300', st.id).map(publicOrder) };
  });
  route('POST', '/student/preview', async ({ req, body }) => {
    const st = currentStudent(req);
    return { plan: await planOrder(db, book, st, body, { now: now(), lookup }) };
  });
  route('POST', '/student/order', async ({ req, body }) => {
    const st = currentStudent(req);
    if (orderRate.blocked(st.id)) throw new HttpError(429, 'Slow down. Wait a moment before placing another order.', 'SLOW_DOWN');
    orderRate.hit(st.id);
    const order = await placeOrder(db, book, st, body, { now: now(), lookup });
    return { order, ...me(loadStudent(db, st.id)) };
  });
  route('POST', '/student/order/:id/cancel', ({ req, params }) => {
    const st = currentStudent(req);
    const order = cancelOrder(db, st.id, Number(params.id));
    return { order, ...me(loadStudent(db, st.id)) };
  });

  // Teachers
  route('GET', '/teacher/signup-mode', () => ({ mode: teacherSignup }));
  route('POST', '/teacher/account', async ({ req, ip }) => {
    if (!accountMode) throw new HttpError(404, 'Not found.', 'NOT_FOUND');
    if (accountRate.blocked(ip)) throw new HttpError(429, 'Too many tries. Wait a few minutes, then try again.', 'SLOW_DOWN');
    accountRate.hit(ip);
    const found = await findAccount(String(req.headers.cookie || ''));
    const email = String(found?.email || '').trim().toLowerCase().slice(0, 160);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(401, 'Sign in to your Lesson Press account first.', 'NO_ACCOUNT');
    const name = String(found.name || '').trim().slice(0, 80) || email.split('@')[0];
    let t = db.get('SELECT id, name FROM teachers WHERE email = ?', email);
    if (!t) {
      const r = db.run('INSERT INTO teachers(name, email, pass_hash, created) VALUES(?, ?, ?, ?)', name, email, 'account', now().getTime());
      t = { id: Number(r.lastInsertRowid), name };
    } else if (t.name !== name) {
      db.run('UPDATE teachers SET name = ? WHERE id = ?', name, t.id);
    }
    return { token: issue('teacher', t.id), teacher: { id: t.id, name, email } };
  });
  route('POST', '/teacher/signup', ({ body, ip }) => {
    if (accountMode) throw useAccount();
    if (teacherSignup === 'closed') throw new HttpError(403, 'New teacher accounts are closed on this server.', 'CLOSED');
    if (teacherSignup === 'code' && String(body.signupCode || '') !== signupCode) throw new HttpError(403, 'That teacher sign up code is not right.', 'BAD_CODE');
    if (signupRate.blocked(ip)) throw new HttpError(429, 'Too many new accounts from here. Try later.', 'SLOW_DOWN');
    const name = String(body.name || '').trim().slice(0, 80);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
    const password = String(body.password || '');
    if (!name) throw new HttpError(400, 'Enter your name.', 'BAD_NAME');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a real email address.', 'BAD_EMAIL');
    if (password.length < 10) throw new HttpError(400, 'Use a password of at least 10 characters.', 'WEAK');
    if (db.get('SELECT 1 FROM teachers WHERE email = ?', email)) throw new HttpError(409, 'An account with that email already exists. Sign in instead.', 'EXISTS');
    signupRate.hit(ip);
    const r = db.run('INSERT INTO teachers(name, email, pass_hash, created) VALUES(?, ?, ?, ?)', name, email, hashPassword(password), now().getTime());
    const id = Number(r.lastInsertRowid);
    return { token: issue('teacher', id), teacher: { id, name, email } };
  });
  route('POST', '/teacher/login', ({ body, ip }) => {
    if (accountMode) throw useAccount();
    if (teacherFails.blocked(ip)) throw new HttpError(429, 'Too many tries. Wait 15 minutes, then try again.', 'SLOW_DOWN');
    const email = String(body.email || '').trim().toLowerCase();
    const t = db.get('SELECT * FROM teachers WHERE email = ?', email);
    if (!t || !checkPassword(String(body.password || ''), t.pass_hash)) {
      teacherFails.hit(ip);
      throw new HttpError(401, 'That email and password do not match.', 'BAD_LOGIN');
    }
    return { token: issue('teacher', t.id), teacher: { id: t.id, name: t.name, email: t.email } };
  });
  route('POST', '/teacher/logout', ({ req }) => {
    const header = req.headers.authorization || '';
    if (header.startsWith('Bearer ')) db.run('DELETE FROM sessions WHERE token_hash = ?', sha(header.slice(7).trim()));
    return { ok: true };
  });
  route('POST', '/teacher/password', ({ req, body }) => {
    if (accountMode) throw useAccount();
    const teacher = currentTeacher(req);
    const row = db.get('SELECT pass_hash FROM teachers WHERE id = ?', teacher.id);
    if (!checkPassword(String(body.current || ''), row.pass_hash)) throw new HttpError(401, 'Your current password is not right.', 'BAD_LOGIN');
    if (String(body.next || '').length < 10) throw new HttpError(400, 'Use a password of at least 10 characters.', 'WEAK');
    db.run('UPDATE teachers SET pass_hash = ? WHERE id = ?', hashPassword(String(body.next)), teacher.id);
    return { ok: true };
  });
  route('GET', '/teacher/me', ({ req }) => {
    const teacher = currentTeacher(req);
    const classes = db.all('SELECT * FROM classes WHERE teacher_id = ? ORDER BY archived, created', teacher.id).map(classSummary);
    return { teacher, classes, market: status(), defaults: DEFAULT_SETTINGS, universe: UNIVERSE.map((u) => ({ symbol: u.symbol, name: u.name, kind: u.kind, sector: u.sector, michigan: u.michigan || null })), sectors: SECTORS };
  });
  route('POST', '/teacher/classes', async ({ req, body }) => {
    const teacher = currentTeacher(req);
    const name = String(body.name || '').trim().slice(0, 60);
    if (!name) throw new HttpError(400, 'Give the class a name, like 3rd Hour.', 'BAD_NAME');
    const count = db.get('SELECT COUNT(*) AS n FROM classes WHERE teacher_id = ? AND archived = 0', teacher.id).n;
    if (count >= 30) throw new HttpError(400, 'You have 30 active classes. End one before adding another.', 'TOO_MANY');
    const settings = normalizeSettings(body.settings || {});
    const code = classCode(db);
    const r = db.run('INSERT INTO classes(teacher_id, name, code, settings, created) VALUES(?, ?, ?, ?, ?)', teacher.id, name, code, JSON.stringify(settings), now().getTime());
    const c = ownClass(teacher, Number(r.lastInsertRowid));
    const added = body.roster ? await addStudents(c, body.roster) : { created: [], skipped: [] };
    return { class: classDetail(ownClass(teacher, c.id)), added };
  });
  route('GET', '/teacher/classes/:id', ({ req, params }) => classDetail(ownClass(currentTeacher(req), params.id)));
  route('PATCH', '/teacher/classes/:id', ({ req, params, body }) => {
    const teacher = currentTeacher(req);
    const c = ownClass(teacher, params.id);
    const name = body.name != null ? String(body.name).trim().slice(0, 60) || c.name : c.name;
    const settings = body.settings ? normalizeSettings(body.settings, c.settings) : c.settings;
    if (settings.startingCash !== c.settings.startingCash) {
      const traded = db.get("SELECT COUNT(*) AS n FROM orders o JOIN students s ON s.id = o.student_id WHERE s.class_id = ?", c.id).n;
      if (traded) settings.startingCash = c.settings.startingCash;
      else {
        const start = cents(settings.startingCash);
        db.run('UPDATE students SET cash_cents = ?, contributed_cents = ? WHERE class_id = ?', start, start, c.id);
      }
    }
    const archived = body.archived != null ? (body.archived ? 1 : 0) : c.archived;
    db.run('UPDATE classes SET name = ?, settings = ?, archived = ? WHERE id = ?', name, JSON.stringify(settings), archived, c.id);
    if (settings.paused !== c.settings.paused || archived) { /* open orders wait while paused */ }
    return classDetail(ownClass(teacher, c.id));
  });
  route('POST', '/teacher/classes/:id/students', async ({ req, params, body }) => {
    const teacher = currentTeacher(req);
    const c = ownClass(teacher, params.id);
    const added = await addStudents(c, body.roster);
    return { added, class: classDetail(ownClass(teacher, c.id)) };
  });
  route('POST', '/teacher/classes/:id/reset', ({ req, params, body }) => {
    const teacher = currentTeacher(req);
    const c = ownClass(teacher, params.id);
    if (body.confirm !== c.code) throw new HttpError(400, 'Type the class code to confirm the reset.', 'CONFIRM');
    const start = cents(c.settings.startingCash);
    db.tx(() => { for (const s of db.all('SELECT id FROM students WHERE class_id = ?', c.id)) resetStudent(s.id, start); });
    return classDetail(ownClass(teacher, c.id));
  });
  route('DELETE', '/teacher/classes/:id', ({ req, params, body }) => {
    const teacher = currentTeacher(req);
    const c = ownClass(teacher, params.id);
    if (body.confirm !== c.code) throw new HttpError(400, 'Type the class code to confirm.', 'CONFIRM');
    db.tx(() => {
      const ids = db.all('SELECT id FROM students WHERE class_id = ?', c.id).map((r) => r.id);
      for (const id of ids) db.run("DELETE FROM sessions WHERE kind = 'student' AND subject_id = ?", id);
      db.run('DELETE FROM students WHERE class_id = ?', c.id);
      db.run('DELETE FROM classes WHERE id = ?', c.id);
    });
    return { ok: true };
  });
  route('GET', '/teacher/classes/:id/standings.csv', ({ req, params }) => {
    const c = ownClass(currentTeacher(req), params.id);
    const rows = standings(db, book, c.id).sort((a, b) => a.rank - b.rank);
    return {
      csv: csv([
        ['Rank', 'Student', 'Account value', 'Cash', 'Return %', 'S&P 500 since start %', 'Holdings', 'Largest holding', 'Largest holding %', 'Filled trades', 'Last active'],
        ...rows.map((r) => [r.rank, r.name, (r.valueCents / 100).toFixed(2), (r.cashCents / 100).toFixed(2), r.returnPct.toFixed(2), r.benchmarkPct == null ? '' : r.benchmarkPct.toFixed(2), r.holdings, r.biggestSymbol || '', r.biggestPct.toFixed(1), r.trades, r.lastActive ? new Date(r.lastActive).toISOString() : '']),
      ]),
      filename: `${c.name.replace(/[^A-Za-z0-9]+/g, '-')}-standings.csv`,
    };
  });
  route('GET', '/teacher/classes/:id/trades.csv', ({ req, params }) => {
    const c = ownClass(currentTeacher(req), params.id);
    const rows = db.all('SELECT o.*, s.name AS student FROM orders o JOIN students s ON s.id = o.student_id WHERE s.class_id = ? ORDER BY o.created', c.id);
    return {
      csv: csv([
        ['Placed', 'Student', 'Symbol', 'Side', 'Order type', 'Shares', 'Limit or stop price', 'Status', 'Filled at', 'Fill price', 'Total', 'Gain or loss on sale', 'Why the student made the trade', 'Note'],
        ...rows.map((o) => [new Date(o.created).toISOString(), o.student, o.symbol, o.side, o.type, o.shares, o.trigger_price ?? '', o.status, o.filled_at ? new Date(o.filled_at).toISOString() : '', o.fill_price ?? '', o.total_cents == null ? '' : (o.total_cents / 100).toFixed(2), o.realized_cents == null ? '' : (o.realized_cents / 100).toFixed(2), o.reason, o.note]),
      ]),
      filename: `${c.name.replace(/[^A-Za-z0-9]+/g, '-')}-trades.csv`,
    };
  });
  route('GET', '/teacher/students/:id', ({ req, params }) => studentDetail(ownStudent(currentTeacher(req), params.id)));
  route('PATCH', '/teacher/students/:id', ({ req, params, body }) => {
    const teacher = currentTeacher(req);
    const st = ownStudent(teacher, params.id);
    const name = body.name != null ? String(body.name).trim().replace(/\s+/g, ' ').slice(0, 60) : st.name;
    if (!name) throw new HttpError(400, 'Enter a name.', 'BAD_NAME');
    let pin = st.pin;
    if (body.pin === 'new') pin = newPin(new Set(db.all('SELECT pin FROM students WHERE class_id = ?', st.class_id).map((r) => r.pin)));
    else if (body.pin != null) {
      pin = String(body.pin).replace(/\D/g, '');
      if (!/^\d{4,8}$/.test(pin)) throw new HttpError(400, 'A PIN is 4 to 8 digits.', 'BAD_PIN');
      if (db.get('SELECT 1 FROM students WHERE class_id = ? AND pin = ? AND id != ?', st.class_id, pin, st.id)) throw new HttpError(409, 'Another student in this class already uses that PIN.', 'PIN_TAKEN');
    }
    db.run('UPDATE students SET name = ?, pin = ? WHERE id = ?', name, pin, st.id);
    if (pin !== st.pin) db.run("DELETE FROM sessions WHERE kind = 'student' AND subject_id = ?", st.id);
    return studentDetail(loadStudent(db, st.id));
  });
  route('POST', '/teacher/students/:id/adjust', ({ req, params, body }) => {
    const teacher = currentTeacher(req);
    const st = ownStudent(teacher, params.id);
    const amount = cents(Number(body.amount));
    const note = String(body.note || '').trim().slice(0, 200);
    if (!amount || Math.abs(amount) > 100_000_000) throw new HttpError(400, 'Enter an amount, like 500 or -250.', 'BAD_AMOUNT');
    if (!note) throw new HttpError(400, 'Add a short note so the student knows why.', 'NEED_NOTE');
    if (st.cash_cents + amount < 0) throw new HttpError(400, 'That would leave the student with less than $0 in cash.', 'BAD_AMOUNT');
    db.tx(() => {
      db.run('UPDATE students SET cash_cents = cash_cents + ?, contributed_cents = contributed_cents + ? WHERE id = ?', amount, amount, st.id);
      db.run('INSERT INTO adjustments(student_id, amount_cents, note, created) VALUES(?, ?, ?, ?)', st.id, amount, note, now().getTime());
    });
    return studentDetail(loadStudent(db, st.id));
  });
  route('POST', '/teacher/students/:id/reset', ({ req, params }) => {
    const teacher = currentTeacher(req);
    const st = ownStudent(teacher, params.id);
    db.tx(() => resetStudent(st.id, cents(st.settings.startingCash)));
    return studentDetail(loadStudent(db, st.id));
  });
  route('POST', '/teacher/students/:id/cancel/:order', ({ req, params }) => {
    const teacher = currentTeacher(req);
    const st = ownStudent(teacher, params.id);
    cancelOrder(db, st.id, Number(params.order), 'Your teacher canceled this order.');
    return studentDetail(loadStudent(db, st.id));
  });
  route('DELETE', '/teacher/students/:id', ({ req, params }) => {
    const teacher = currentTeacher(req);
    const st = ownStudent(teacher, params.id);
    db.tx(() => {
      db.run("DELETE FROM sessions WHERE kind = 'student' AND subject_id = ?", st.id);
      db.run('DELETE FROM students WHERE id = ?', st.id);
    });
    return { ok: true };
  });

  if (testHooks) {
    route('POST', '/_test/price', ({ body }) => { prov.setPrice(body.symbol, Number(body.price)); return { ok: true }; });
    route('POST', '/_test/tick', async () => ({ ok: true, ...(await tick()) }));
    route('POST', '/_test/feed', ({ body }) => { prov.setFailing(body.failing); return { ok: true }; });
  }

  // -------------------------------------------------------- background --
  function activeSymbols() {
    const set = new Set([BENCHMARK]);
    for (const r of db.all('SELECT DISTINCT symbol FROM positions')) set.add(r.symbol);
    for (const r of db.all("SELECT DISTINCT symbol FROM orders WHERE status = 'open'")) set.add(r.symbol);
    const t = now().getTime();
    for (const [s, at] of viewed) { if (t - at < 10 * 60_000) set.add(s); else viewed.delete(s); }
    return [...set];
  }

  let lastUniverse = 0;
  let lastSplitDay = '';
  let ticking = false;
  async function tick() {
    if (ticking) return { skipped: true };
    ticking = true;
    try {
      const t = now().getTime();
      const open = isOpen(now());
      const symbols = activeSymbols().filter((s) => {
        const q = book.peek(s);
        if (!q) return true;
        const age = t - q.fetchedAt;
        if (isCrypto(s)) return age > 55_000;
        return open ? age > 55_000 : age > 30 * 60_000;
      });
      const refreshed = await book.refreshMany(symbols);
      const universeEvery = open ? 10 * 60_000 : 60 * 60_000;
      if (t - lastUniverse > universeEvery) {
        lastUniverse = t;
        const extra = [...extraKnown.keys()];
        book.refreshMany([...UNIVERSE.map((u) => u.symbol), ...extra].filter((s) => !symbols.includes(s))).catch(() => {});
      }
      const bench = book.peek(BENCHMARK)?.price;
      if (bench) db.run('UPDATE students SET benchmark_start = ? WHERE benchmark_start IS NULL', bench);
      const filled = await matchOrders(db, book, { now: now() });
      const day = nyDateKey(now());
      if (afterCloseOf(day, now()) && db.kvGet('snapshotDay') !== day) {
        snapshot(db, book, day);
        db.kvSet('snapshotDay', day);
      }
      if (lastSplitDay !== day && (open || afterCloseOf(day, now()))) {
        lastSplitDay = day;
        checkSplits().catch(() => { lastSplitDay = ''; });
      }
      db.run('DELETE FROM sessions WHERE expires < ?', t);
      return { refreshed, filled };
    } finally {
      ticking = false;
    }
  }

  async function checkSplits() {
    const held = db.all('SELECT DISTINCT symbol FROM positions').map((r) => r.symbol).filter((s) => !isCrypto(s));
    let applied = 0;
    for (const symbol of held) {
      const splits = await prov.splits(symbol).catch(() => []);
      for (const s of splits) applied += applySplit(db, symbol, s);
    }
    return applied;
  }

  // ------------------------------------------------------------ http --
  async function readBody(req) {
    if (req.method === 'GET' || req.method === 'HEAD') return {};
    const chunks = []; let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 200_000) throw new HttpError(413, 'That request is too large.', 'TOO_LARGE');
      chunks.push(chunk);
    }
    if (!size) return {};
    try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new HttpError(400, 'Bad request.', 'BAD_JSON'); }
  }

  async function serveStatic(req, res, path) {
    if (!staticDir) return false;
    let rel = decodeURIComponent(path);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = resolve(staticDir, '.' + rel);
    if (!file.startsWith(resolve(staticDir))) return false;
    try {
      let f = file;
      if ((await stat(f)).isDirectory()) f = join(f, 'index.html');
      const data = await readFile(f);
      res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(data);
      return true;
    } catch { return false; }
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://local');
    const origin = req.headers.origin;
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
    if (origin && origins.includes(origin)) Object.assign(headers, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE', Vary: 'Origin' });
    if (!url.pathname.startsWith(API)) {
      if (await serveStatic(req, res, url.pathname)) return;
      res.writeHead(404, headers); res.end(JSON.stringify({ error: 'Not found' })); return;
    }
    if (req.method === 'OPTIONS') { res.writeHead(204, headers); res.end(); return; }
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    try {
      const r = routes.find((x) => x.method === req.method && x.re.test(url.pathname));
      if (!r) throw new HttpError(404, 'Not found.', 'NOT_FOUND');
      const m = url.pathname.match(r.re);
      const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
      const body = await readBody(req);
      const out = await r.handler({ req, body, params, query: Object.fromEntries(url.searchParams), ip });
      res.writeHead(200, headers);
      res.end(JSON.stringify(out));
    } catch (error) {
      const known = error instanceof HttpError || error instanceof TradeError;
      if (!known) console.error(new Date().toISOString(), req.method, url.pathname, error);
      res.writeHead(known ? error.status : 500, headers);
      res.end(JSON.stringify({ error: known ? error.message : 'Something went wrong on the market server. Try again.', code: known ? error.code : 'SERVER' }));
    }
  });

  let timer = null;
  return {
    server, db, book, provider: prov, tick, checkSplits,
    listen(port, host) {
      return new Promise((done) => server.listen(port, host, () => {
        if (tickMs) { tick().catch(() => {}); timer = setInterval(() => tick().catch((e) => console.error('tick', e)), tickMs); }
        done(server.address());
      }));
    },
    close() {
      clearInterval(timer);
      return new Promise((done) => server.close(() => { db.close(); done(); }));
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const fixture = process.env.MARKET_PRICES === 'fixture';
  const market = createMarket({
    dbFile: process.env.MARKET_DB || './market.db',
    provider: fixture ? fixtureProvider() : null,
    staticDir: process.env.STATIC_DIR || null,
    origins: (process.env.ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
    teacherSignup: process.env.TEACHER_SIGNUP || 'open',
    signupCode: process.env.TEACHER_SIGNUP_CODE || '',
    accountsApi: process.env.ACCOUNTS_API || '',
    testHooks: process.env.MARKET_TEST_HOOKS === '1' && fixture,
  });
  const port = Number(process.env.PORT || 4310);
  const host = process.env.HOST || '127.0.0.1';
  market.listen(port, host).then((a) => console.log(`Opening Bell market server on http://${a.address}:${a.port}${API} (${fixture ? 'practice prices' : 'live prices'})`));
  const stop = () => market.close().then(() => process.exit(0));
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}
