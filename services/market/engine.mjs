// Trading rules. Everything that changes cash or shares happens here, inside
// one database transaction, at a price the server fetched itself.

import { randomInt } from 'node:crypto';
import { bySymbol, isCrypto, BENCHMARK } from './universe.mjs';
import { marketStatus, nyDateKey, nyParts, nyTime } from './hours.mjs';

export class TradeError extends Error {
  constructor(message, code = 'REJECTED', status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export const DEFAULT_SETTINGS = Object.freeze({
  startingCash: 10000,
  commission: 0,
  fractional: false,
  hours: 'market',
  allowStocks: true,
  allowFunds: true,
  allowCrypto: true,
  allowAnySymbol: false,
  blocked: [],
  maxPositionPct: 0,
  maxTradesPerDay: 0,
  requireReason: true,
  advancedOrders: true,
  leaderboard: 'names',
  paused: false,
  endsAt: null,
});

const clampNum = (v, lo, hi, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
};

export function normalizeSettings(input = {}, base = DEFAULT_SETTINGS) {
  const s = { ...base, ...input };
  const blocked = Array.isArray(s.blocked) ? s.blocked : [];
  return {
    startingCash: Math.round(clampNum(s.startingCash, 100, 10_000_000, base.startingCash)),
    commission: Math.round(clampNum(s.commission, 0, 100, base.commission) * 100) / 100,
    fractional: Boolean(s.fractional),
    hours: s.hours === 'anytime' ? 'anytime' : 'market',
    allowStocks: Boolean(s.allowStocks),
    allowFunds: Boolean(s.allowFunds),
    allowCrypto: Boolean(s.allowCrypto),
    allowAnySymbol: Boolean(s.allowAnySymbol),
    blocked: [...new Set(blocked.map((x) => String(x).toUpperCase()).filter((x) => /^[A-Z0-9-]{1,10}$/.test(x)))].slice(0, 200),
    maxPositionPct: Math.round(clampNum(s.maxPositionPct, 0, 100, 0)),
    maxTradesPerDay: Math.round(clampNum(s.maxTradesPerDay, 0, 200, 0)),
    requireReason: Boolean(s.requireReason),
    advancedOrders: Boolean(s.advancedOrders),
    leaderboard: ['names', 'anonymous', 'hidden'].includes(s.leaderboard) ? s.leaderboard : 'names',
    paused: Boolean(s.paused),
    endsAt: s.endsAt && !Number.isNaN(Date.parse(s.endsAt)) ? new Date(s.endsAt).toISOString() : null,
  };
}

export const cents = (dollars) => Math.round(dollars * 100);
export const roundShares = (n) => Math.round(n * 1e8) / 1e8;

// ---------------------------------------------------------------- roster --
export function displayName(full) {
  const parts = String(full).trim().split(/\s+/);
  if (parts.length < 2) return parts[0] || 'Student';
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export function parseRoster(text) {
  const out = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    let tokens = line.split(/\t|,/).map((t) => t.trim()).filter(Boolean);
    let pin = '';
    if (tokens.length > 1 && /^\d{4,8}$/.test(tokens[tokens.length - 1])) pin = tokens.pop();
    if (tokens.length === 1 && /\s\d{4,8}$/.test(tokens[0])) {
      const m = tokens[0].match(/^(.*\S)\s+(\d{4,8})$/);
      tokens = [m[1]]; pin = m[2];
    }
    let name = tokens.length === 2 ? `${tokens[1]} ${tokens[0]}` : tokens.join(' ');
    name = name.replace(/\s+/g, ' ').slice(0, 60);
    if (name && /[A-Za-z]/.test(name)) out.push({ name, pin });
  }
  return out.slice(0, 200);
}

export function newPin(taken) {
  for (let i = 0; i < 1000; i++) {
    const pin = String(randomInt(100000, 1000000));
    if (!taken.has(pin)) return pin;
  }
  throw new Error('Could not make a unique PIN');
}

export function classCode(db) {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  for (let i = 0; i < 1000; i++) {
    let code = '';
    for (let j = 0; j < 5; j++) code += letters[randomInt(letters.length)];
    if (!db.get('SELECT 1 FROM classes WHERE code = ?', code)) return code;
  }
  throw new Error('Could not make a class code');
}

// --------------------------------------------------------------- symbols --
export function assetKind(symbol) {
  const item = bySymbol.get(symbol);
  if (item) return item.kind;
  return isCrypto(symbol) ? 'crypto' : 'stock';
}

export function symbolAllowed(settings, symbol, extraKnown = null) {
  if (settings.blocked.includes(symbol)) return false;
  const item = bySymbol.get(symbol) || extraKnown;
  if (!item) return false;
  if (item.kind === 'crypto') return settings.allowCrypto;
  if (item.kind === 'etf') return settings.allowFunds;
  if (!bySymbol.has(symbol) && !settings.allowAnySymbol) return false;
  return settings.allowStocks;
}

export function tradableNow(settings, symbol, now = new Date()) {
  if (isCrypto(symbol)) return { ok: true };
  if (settings.hours === 'anytime') return { ok: true };
  const status = marketStatus(now);
  return status.state === 'open' ? { ok: true } : { ok: false, status };
}

// --------------------------------------------------------------- account --
export function loadStudent(db, id) {
  const row = db.get('SELECT s.*, c.settings, c.name AS class_name, c.code, c.teacher_id, c.archived FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ?', id);
  if (!row) return null;
  row.settings = normalizeSettings(JSON.parse(row.settings));
  return row;
}

export function priceFor(book, symbol, fallback) {
  const q = book.peek(symbol);
  return q?.price ?? fallback ?? null;
}

export function account(db, book, student) {
  const positions = db.all('SELECT * FROM positions WHERE student_id = ? ORDER BY symbol', student.id).map((p) => {
    const q = book.peek(p.symbol);
    const price = q?.price ?? p.last_price;
    const valueCents = cents(p.shares * price);
    const prev = q?.previousClose ?? null;
    return {
      symbol: p.symbol,
      name: bySymbol.get(p.symbol)?.name || q?.name || p.symbol,
      kind: assetKind(p.symbol),
      shares: p.shares,
      price,
      previousClose: prev,
      valueCents,
      costCents: p.cost_cents,
      gainCents: valueCents - p.cost_cents,
      dayChangeCents: prev ? cents(p.shares * (price - prev)) : null,
      openedAt: p.opened_at,
    };
  });
  const open = db.all("SELECT * FROM orders WHERE student_id = ? AND status = 'open' ORDER BY created", student.id);
  const reservedCents = open.filter((o) => o.side === 'buy').reduce((a, o) => a + o.reserved_cents, 0);
  const investedCents = positions.reduce((a, p) => a + p.valueCents, 0);
  const valueCents = student.cash_cents + investedCents;
  return {
    cashCents: student.cash_cents,
    availableCents: student.cash_cents - reservedCents,
    reservedCents,
    investedCents,
    valueCents,
    contributedCents: student.contributed_cents,
    returnPct: student.contributed_cents ? (valueCents / student.contributed_cents - 1) * 100 : 0,
    dayChangeCents: positions.reduce((a, p) => a + (p.dayChangeCents || 0), 0),
    positions,
    openOrders: open.map(publicOrder),
  };
}

export function publicOrder(o) {
  return {
    id: o.id, symbol: o.symbol, side: o.side, type: o.type, shares: o.shares,
    triggerPrice: o.trigger_price, status: o.status, reason: o.reason, note: o.note,
    created: o.created, filledAt: o.filled_at, fillPrice: o.fill_price,
    commissionCents: o.commission_cents, totalCents: o.total_cents, realizedCents: o.realized_cents,
  };
}

// ---------------------------------------------------------------- orders --
// Turns a request into an exact order and the checks a student sees before
// pressing Place order. Throws TradeError for anything the rules forbid.
export async function planOrder(db, book, student, request, { now = new Date(), lookup } = {}) {
  const settings = student.settings;
  if (student.archived) throw new TradeError('This class has ended.', 'CLOSED');
  if (settings.paused) throw new TradeError('Your teacher has paused trading for now.', 'PAUSED');
  if (settings.endsAt && now >= new Date(settings.endsAt)) throw new TradeError('The game is over, so trading is closed. Your final results are locked in.', 'ENDED');

  const symbol = String(request.symbol || '').toUpperCase();
  let extra = null;
  if (!bySymbol.has(symbol) && settings.allowAnySymbol && lookup && !isCrypto(symbol)) extra = await lookup(symbol);
  if (!symbolAllowed(settings, symbol, extra)) throw new TradeError(`${symbol || 'That symbol'} is not on your class's trading list.`, 'NOT_ALLOWED');

  const side = request.side === 'sell' ? 'sell' : 'buy';
  const type = ['limit', 'stop'].includes(request.type) ? request.type : 'market';
  if (type !== 'market' && !settings.advancedOrders) throw new TradeError('Your class only uses market orders.', 'NOT_ALLOWED');

  let quote;
  try {
    quote = await book.get(symbol, 60_000, 30 * 60_000);
  } catch {
    throw new TradeError('Prices are not updating right now. Try again in a minute.', 'NO_PRICE', 503);
  }
  const price = quote.price;
  const crypto = isCrypto(symbol);
  const fractional = crypto || settings.fractional;

  let trigger = null;
  if (type !== 'market') {
    trigger = Math.round(Number(request.triggerPrice) * 100) / 100;
    if (!(trigger > 0)) throw new TradeError(type === 'limit' ? 'Enter a limit price above $0.' : 'Enter a stop price above $0.', 'BAD_PRICE');
  }
  const planPrice = type === 'limit' ? (side === 'buy' ? Math.min(trigger, price) : Math.max(trigger, price)) : type === 'stop' ? trigger : price;

  let shares;
  if (request.dollars != null && request.dollars !== '') {
    const dollars = Number(request.dollars);
    if (!(dollars > 0)) throw new TradeError('Enter a dollar amount above $0.', 'BAD_AMOUNT');
    shares = dollars / planPrice;
  } else {
    shares = Number(request.shares);
  }
  shares = fractional ? roundShares(shares) : Math.floor(shares + 1e-9);
  if (!(shares > 0)) {
    throw new TradeError(fractional ? 'Enter how many shares to trade.' : `That is less than one share. One share costs ${money(planPrice)}.`, 'BAD_AMOUNT');
  }
  if (crypto && shares * planPrice < 1) throw new TradeError('Crypto orders must be at least $1.', 'BAD_AMOUNT');

  const commissionCents = cents(settings.commission);
  const estimateCents = cents(shares * planPrice);
  const acct = account(db, book, student);
  const position = acct.positions.find((p) => p.symbol === symbol);
  const warnings = [];

  if (side === 'buy') {
    const need = estimateCents + commissionCents;
    if (need > acct.availableCents) {
      const maxShares = fractional
        ? roundShares(Math.max(0, acct.availableCents - commissionCents) / 100 / planPrice)
        : Math.floor(Math.max(0, acct.availableCents - commissionCents) / 100 / planPrice);
      throw new TradeError(`You need ${money(need / 100)} but have ${money(acct.availableCents / 100)} available. The most you can buy is ${fmtShares(maxShares)} ${maxShares === 1 ? 'share' : 'shares'}.`, 'NO_CASH');
    }
    if (settings.maxPositionPct > 0) {
      const after = (position?.valueCents || 0) + estimateCents;
      const pct = (after / Math.max(1, acct.valueCents)) * 100;
      if (pct > settings.maxPositionPct + 0.001) {
        throw new TradeError(`Your class limits any one holding to ${settings.maxPositionPct}% of your account. This order would make ${symbol} ${pct.toFixed(1)}%.`, 'TOO_CONCENTRATED');
      }
    }
  } else {
    const pending = acct.openOrders.filter((o) => o.side === 'sell' && o.symbol === symbol).reduce((a, o) => a + o.shares, 0);
    const held = roundShares((position?.shares || 0) - pending);
    if (held <= 0) throw new TradeError(pending > 0 ? `All your ${symbol} shares are already in open sell orders.` : `You do not own any ${symbol}.`, 'NO_SHARES');
    if (shares > held + 1e-9) throw new TradeError(`You can sell up to ${fmtShares(held)} ${held === 1 ? 'share' : 'shares'} of ${symbol}.`, 'NO_SHARES');
    if (commissionCents > estimateCents) warnings.push('commission_exceeds');
  }

  if (settings.maxTradesPerDay > 0) {
    const today = nyDateKey(now);
    const count = db.get("SELECT COUNT(*) AS n FROM orders WHERE student_id = ? AND day = ? AND status != 'rejected'", student.id, today).n;
    if (count >= settings.maxTradesPerDay) throw new TradeError(`Your class allows ${settings.maxTradesPerDay} ${settings.maxTradesPerDay === 1 ? 'trade' : 'trades'} a day, and you have used them. Trading opens again tomorrow.`, 'DAILY_LIMIT');
  }

  const when = tradableNow(settings, symbol, now);
  const fillsNow = type === 'market' && when.ok;
  if (type === 'market' && !when.ok) warnings.push('queued_until_open');
  if (type === 'limit' && side === 'buy' && trigger >= price) warnings.push('limit_fills_now');
  if (type === 'limit' && side === 'sell' && trigger <= price) warnings.push('limit_fills_now');
  if (type === 'stop' && side === 'sell' && trigger >= price) warnings.push('stop_fills_now');
  if (type === 'stop' && side === 'buy' && trigger <= price) warnings.push('stop_fills_now');
  if (side === 'buy' && acct.valueCents > 0 && (estimateCents / acct.valueCents) > 0.4) warnings.push('big_bet');
  if (crypto) warnings.push('crypto_volatile');

  return {
    symbol, side, type, shares, trigger, price, planPrice,
    estimateCents, commissionCents,
    totalCents: side === 'buy' ? estimateCents + commissionCents : estimateCents - commissionCents,
    fillsNow, opensAt: when.status?.opensAt || null,
    quoteTime: quote.time, quoteSource: quote.source,
    positionShares: position?.shares || 0,
    accountValueCents: acct.valueCents,
    availableCents: acct.availableCents,
    warnings,
  };
}

export async function placeOrder(db, book, student, request, opts = {}) {
  const now = opts.now || new Date();
  const reason = String(request.reason || '').trim().slice(0, 600);
  if (student.settings.requireReason && reason.length < 10) {
    throw new TradeError('Write a sentence about why you are making this trade before you place it.', 'NEED_REASON');
  }
  const plan = await planOrder(db, book, student, request, opts);
  const reserve = plan.side === 'buy' ? plan.estimateCents + plan.commissionCents : 0;
  const id = db.tx(() => {
    const r = db.run(
      "INSERT INTO orders(student_id, symbol, side, type, shares, trigger_price, status, reason, day, created, reserved_cents) VALUES(?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?)",
      student.id, plan.symbol, plan.side, plan.type, plan.shares, plan.trigger, reason, nyDateKey(now), now.getTime(), reserve,
    );
    db.run('UPDATE students SET last_active = ? WHERE id = ?', now.getTime(), student.id);
    return Number(r.lastInsertRowid);
  });
  if (plan.fillsNow) {
    const quote = book.peek(plan.symbol);
    fill(db, id, quote.price, now);
  } else if (plan.type !== 'market') {
    await matchOrders(db, book, { now, symbols: [plan.symbol], onlyOrder: id });
  }
  return publicOrder(db.get('SELECT * FROM orders WHERE id = ?', id));
}

export function cancelOrder(db, studentId, orderId, note = 'You canceled this order.') {
  const o = db.get("SELECT * FROM orders WHERE id = ? AND student_id = ? AND status = 'open'", orderId, studentId);
  if (!o) throw new TradeError('That order is not open anymore.', 'NOT_OPEN', 404);
  db.run("UPDATE orders SET status = 'canceled', note = ?, reserved_cents = 0 WHERE id = ?", note, orderId);
  return publicOrder(db.get('SELECT * FROM orders WHERE id = ?', orderId));
}

function reject(db, order, note) {
  db.run("UPDATE orders SET status = 'canceled', note = ?, reserved_cents = 0 WHERE id = ?", note, order.id);
}

// Fill one open order at price. All cash and share changes happen here.
export function fill(db, orderId, price, now = new Date()) {
  return db.tx(() => {
    const o = db.get("SELECT * FROM orders WHERE id = ? AND status = 'open'", orderId);
    if (!o) return null;
    const s = db.get('SELECT s.*, c.settings FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ?', o.student_id);
    const settings = normalizeSettings(JSON.parse(s.settings));
    const commission = cents(settings.commission);
    const gross = cents(o.shares * price);
    const pos = db.get('SELECT * FROM positions WHERE student_id = ? AND symbol = ?', o.student_id, o.symbol);
    const t = now.getTime();
    if (o.side === 'buy') {
      const others = db.get("SELECT COALESCE(SUM(reserved_cents), 0) AS r FROM orders WHERE student_id = ? AND status = 'open' AND side = 'buy' AND id != ?", o.student_id, o.id).r;
      const total = gross + commission;
      if (total > s.cash_cents - others) {
        reject(db, o, `Canceled: when this order was ready to fill, ${o.symbol} cost ${money(price)} a share and you did not have enough cash.`);
        return null;
      }
      if (settings.maxPositionPct > 0) {
        const value = accountValueCents(db, o.student_id, o.symbol, price);
        const after = (pos ? cents(pos.shares * price) : 0) + gross;
        if ((after / Math.max(1, value)) * 100 > settings.maxPositionPct + 0.001) {
          reject(db, o, `Canceled: filling it would have put more than ${settings.maxPositionPct}% of your account in ${o.symbol}.`);
          return null;
        }
      }
      db.run('UPDATE students SET cash_cents = cash_cents - ? WHERE id = ?', total, o.student_id);
      if (pos) {
        db.run('UPDATE positions SET shares = ?, cost_cents = cost_cents + ?, last_price = ? WHERE student_id = ? AND symbol = ?', roundShares(pos.shares + o.shares), total, price, o.student_id, o.symbol);
      } else {
        db.run('INSERT INTO positions(student_id, symbol, shares, cost_cents, last_price, opened_at) VALUES(?, ?, ?, ?, ?, ?)', o.student_id, o.symbol, o.shares, total, price, t);
      }
      db.run("UPDATE orders SET status = 'filled', filled_at = ?, fill_price = ?, commission_cents = ?, total_cents = ?, reserved_cents = 0 WHERE id = ?", t, price, commission, total, o.id);
    } else {
      if (!pos || pos.shares + 1e-9 < o.shares) {
        reject(db, o, `Canceled: you no longer owned enough ${o.symbol} to sell.`);
        return null;
      }
      const proceeds = gross - commission;
      const remaining = roundShares(pos.shares - o.shares);
      const removedCost = remaining <= 1e-9 ? pos.cost_cents : Math.round(pos.cost_cents * (o.shares / pos.shares));
      db.run('UPDATE students SET cash_cents = cash_cents + ? WHERE id = ?', proceeds, o.student_id);
      if (remaining <= 1e-9) db.run('DELETE FROM positions WHERE student_id = ? AND symbol = ?', o.student_id, o.symbol);
      else db.run('UPDATE positions SET shares = ?, cost_cents = cost_cents - ?, last_price = ? WHERE student_id = ? AND symbol = ?', remaining, removedCost, price, o.student_id, o.symbol);
      db.run("UPDATE orders SET status = 'filled', filled_at = ?, fill_price = ?, commission_cents = ?, total_cents = ?, realized_cents = ? WHERE id = ?", t, price, commission, proceeds, proceeds - removedCost, o.id);
    }
    db.run('UPDATE students SET last_active = COALESCE(last_active, ?) WHERE id = ?', t, o.student_id);
    return publicOrder(db.get('SELECT * FROM orders WHERE id = ?', o.id));
  });
}

function accountValueCents(db, studentId, symbol, price) {
  const s = db.get('SELECT cash_cents FROM students WHERE id = ?', studentId);
  const rows = db.all('SELECT symbol, shares, last_price FROM positions WHERE student_id = ?', studentId);
  return s.cash_cents + rows.reduce((a, p) => a + cents(p.shares * (p.symbol === symbol ? price : p.last_price)), 0);
}

// Check every open order against fresh prices and fill the ones that trigger.
export async function matchOrders(db, book, { now = new Date(), symbols = null, onlyOrder = null } = {}) {
  let open = db.all("SELECT o.*, c.settings, c.archived FROM orders o JOIN students s ON s.id = o.student_id JOIN classes c ON c.id = s.class_id WHERE o.status = 'open'");
  if (symbols) open = open.filter((o) => symbols.includes(o.symbol));
  if (onlyOrder) open = open.filter((o) => o.id === onlyOrder);
  let filled = 0;
  for (const o of open) {
    const settings = normalizeSettings(JSON.parse(o.settings));
    if (o.archived || settings.paused) continue;
    if (settings.endsAt && now >= new Date(settings.endsAt)) {
      reject(db, o, 'Canceled: the game ended before this order filled.');
      continue;
    }
    const when = tradableNow(settings, o.symbol, now);
    if (!when.ok) continue;
    const quote = book.peek(o.symbol);
    if (!quote) continue;
    // An order waiting overnight fills at a price from this session, not last night's close.
    if (!isCrypto(o.symbol) && settings.hours === 'market') {
      const p0 = nyParts(now);
      const openAt = nyTime(p0.year, p0.month, p0.day, 9, 30).getTime();
      if (o.created < openAt && (quote.fetchedAt < openAt + 60_000 || quote.time < openAt)) continue;
    }
    const p = quote.price;
    let go = false;
    if (o.type === 'market') go = true;
    else if (o.type === 'limit') go = o.side === 'buy' ? p <= o.trigger_price : p >= o.trigger_price;
    else if (o.type === 'stop') go = o.side === 'sell' ? p <= o.trigger_price : p >= o.trigger_price;
    if (go && fill(db, o.id, p, now)) filled++;
  }
  return filled;
}

// ---------------------------------------------------------------- splits --
// When a company splits its stock, every share becomes several. Shares held
// before the split multiply, open orders adjust, and cost basis stays the same.
export function applySplit(db, symbol, split) {
  const ratio = split.numerator / split.denominator;
  if (!(ratio > 0) || ratio === 1) return 0;
  if (db.get('SELECT 1 FROM splits_applied WHERE symbol = ? AND time = ?', symbol, split.time)) return 0;
  return db.tx(() => {
    let changed = 0;
    for (const p of db.all('SELECT * FROM positions WHERE symbol = ? AND opened_at < ?', symbol, split.time)) {
      const after = db.all("SELECT side, shares FROM orders WHERE student_id = ? AND symbol = ? AND status = 'filled' AND filled_at >= ?", p.student_id, symbol, split.time)
        .reduce((a, o) => a + (o.side === 'buy' ? o.shares : -o.shares), 0);
      const before = p.shares - after;
      if (before <= 1e-9) continue;
      db.run('UPDATE positions SET shares = ?, last_price = ? WHERE student_id = ? AND symbol = ?', roundShares(p.shares + before * (ratio - 1)), p.last_price / ratio, p.student_id, symbol);
      changed++;
    }
    for (const o of db.all("SELECT * FROM orders WHERE symbol = ? AND status = 'open' AND created < ?", symbol, split.time)) {
      db.run('UPDATE orders SET shares = ?, trigger_price = ? WHERE id = ?', roundShares(o.shares * ratio), o.trigger_price ? Math.round((o.trigger_price / ratio) * 100) / 100 : null, o.id);
    }
    db.run('INSERT INTO splits_applied(symbol, time, ratio, applied_at) VALUES(?, ?, ?, ?)', symbol, split.time, ratio, Date.now());
    return changed;
  });
}

// -------------------------------------------------------------- snapshots --
export function snapshot(db, book, day, studentRows = null) {
  const bench = book.peek(BENCHMARK)?.price ?? null;
  const rows = studentRows || db.all('SELECT s.* FROM students s JOIN classes c ON c.id = s.class_id WHERE c.archived = 0');
  for (const s of rows) {
    const acct = account(db, book, s);
    db.run('INSERT INTO snapshots(student_id, day, value_cents, contributed_cents, benchmark) VALUES(?, ?, ?, ?, ?) ON CONFLICT(student_id, day) DO UPDATE SET value_cents = excluded.value_cents, contributed_cents = excluded.contributed_cents, benchmark = COALESCE(excluded.benchmark, snapshots.benchmark)', s.id, day, acct.valueCents, acct.contributedCents, bench);
    for (const p of acct.positions) db.run('UPDATE positions SET last_price = ? WHERE student_id = ? AND symbol = ?', p.price, s.id, p.symbol);
  }
  return rows.length;
}

// ------------------------------------------------------------ standings --
export function standings(db, book, classId) {
  const rows = db.all('SELECT * FROM students WHERE class_id = ? ORDER BY name', classId);
  const bench = book.peek(BENCHMARK)?.price ?? null;
  const list = rows.map((s) => {
    const acct = account(db, book, s);
    const trades = db.get("SELECT COUNT(*) AS n FROM orders WHERE student_id = ? AND status = 'filled'", s.id).n;
    const top = [...acct.positions].sort((a, b) => b.valueCents - a.valueCents)[0];
    return {
      id: s.id,
      name: s.name,
      display: displayName(s.name),
      pin: s.pin,
      valueCents: acct.valueCents,
      cashCents: acct.cashCents,
      contributedCents: acct.contributedCents,
      returnPct: acct.returnPct,
      benchmarkPct: bench && s.benchmark_start ? (bench / s.benchmark_start - 1) * 100 : null,
      holdings: acct.positions.length,
      biggestSymbol: top?.symbol || null,
      biggestPct: top ? (top.valueCents / Math.max(1, acct.valueCents)) * 100 : 0,
      trades,
      lastActive: s.last_active,
    };
  });
  const ranked = [...list].sort((a, b) => b.returnPct - a.returnPct || a.name.localeCompare(b.name));
  ranked.forEach((r, i) => { r.rank = i + 1; });
  return list.map((r) => ({ ...r, rank: ranked.find((x) => x.id === r.id).rank }));
}

// ----------------------------------------------------------------- format --
export function money(dollars) {
  return Number(dollars).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

export function fmtShares(n) {
  return Number.isInteger(n) ? String(n) : String(roundShares(n));
}
