// Price data. The server is the only place prices come from, so every trade
// in a class fills at the same price no matter what a student's browser shows.
//
// Live provider: Yahoo Finance chart data (stocks, funds, BTC-USD, ETH-USD),
// with Coinbase spot prices as a backup for crypto and Stooq as a backup for
// stock quotes. Fixture provider: deterministic prices for tests and local work.

import { isCrypto } from './universe.mjs';

// Yahoo refuses a full browser user agent from a server with 429, so the server names itself.
const UA = 'opening-bell/1.0 (grant-desk.com classroom market)';

export const RANGES = {
  '1D': { range: '1d', interval: '5m', ttl: 4 * 60_000 },
  '1W': { range: '5d', interval: '30m', ttl: 15 * 60_000 },
  '1M': { range: '1mo', interval: '1d', ttl: 3 * 3600_000 },
  '6M': { range: '6mo', interval: '1d', ttl: 6 * 3600_000 },
  '1Y': { range: '1y', interval: '1d', ttl: 6 * 3600_000 },
  '5Y': { range: '5y', interval: '1wk', ttl: 12 * 3600_000 },
};

async function getJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(9000) });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return res.json();
}

async function getText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(9000) });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return res.text();
}

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function yahooUrl(symbol, range, interval, events = '') {
  const host = Math.random() < 0.5 ? 'query1' : 'query2';
  return `https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false${events ? `&events=${events}` : ''}`;
}

export function parseYahooChart(body) {
  const result = body?.chart?.result?.[0];
  if (!result) throw new Error(body?.chart?.error?.description || 'No chart data');
  const meta = result.meta || {};
  const closes = result.indicators?.quote?.[0]?.close || [];
  const times = result.timestamp || [];
  const points = [];
  for (let i = 0; i < times.length; i++) {
    const c = num(closes[i]);
    if (c != null && c > 0) points.push({ t: times[i] * 1000, c: Math.round(c * 10000) / 10000 });
  }
  const splits = Object.values(result.events?.splits || {}).map((s) => ({
    time: s.date * 1000, numerator: Number(s.numerator), denominator: Number(s.denominator),
  })).filter((s) => s.numerator > 0 && s.denominator > 0);
  const price = num(meta.regularMarketPrice) ?? (points.length ? points[points.length - 1].c : null);
  return {
    meta: {
      symbol: meta.symbol,
      price,
      previousClose: num(meta.chartPreviousClose) ?? num(meta.previousClose),
      dayHigh: num(meta.regularMarketDayHigh),
      dayLow: num(meta.regularMarketDayLow),
      yearHigh: num(meta.fiftyTwoWeekHigh),
      yearLow: num(meta.fiftyTwoWeekLow),
      time: num(meta.regularMarketTime) ? meta.regularMarketTime * 1000 : Date.now(),
      name: meta.longName || meta.shortName || meta.symbol,
      currency: meta.currency,
      exchange: meta.fullExchangeName || meta.exchangeName,
      type: meta.instrumentType,
    },
    points,
    splits,
  };
}

const US_EXCHANGES = new Set(['NMS', 'NYQ', 'NGM', 'NCM', 'PCX', 'ASE', 'BTS', 'NYS', 'NAS', 'PNK', 'OQB', 'OQX', 'NasdaqGS', 'NasdaqGM', 'NasdaqCM', 'NYSE', 'NYSEArca', 'Cboe US', 'OTC Markets']);

export function liveProvider() {
  return {
    name: 'live',
    async quote(symbol) {
      try {
        const chart = parseYahooChart(await getJson(yahooUrl(symbol, '1d', '5m')));
        if (!chart.meta.price) throw new Error('No price');
        return { ...chart.meta, symbol, source: 'Yahoo Finance' };
      } catch (error) {
        if (isCrypto(symbol)) {
          const body = await getJson(`https://api.coinbase.com/v2/prices/${symbol}/spot`);
          const price = Number(body?.data?.amount);
          if (!(price > 0)) throw error;
          return { symbol, price, previousClose: null, time: Date.now(), name: symbol, currency: 'USD', type: 'CRYPTOCURRENCY', source: 'Coinbase' };
        }
        const csv = await getText(`https://stooq.com/q/l/?s=${symbol.toLowerCase()}.us&f=sd2t2ohlcv&h&e=csv`);
        const row = csv.trim().split('\n')[1]?.split(',');
        const price = Number(row?.[6]);
        if (!(price > 0)) throw error;
        return { symbol, price, previousClose: null, dayHigh: Number(row[4]) || null, dayLow: Number(row[5]) || null, time: Date.now(), name: symbol, currency: 'USD', source: 'Stooq' };
      }
    },
    async history(symbol, key) {
      const r = RANGES[key] || RANGES['1M'];
      return parseYahooChart(await getJson(yahooUrl(symbol, r.range, r.interval))).points;
    },
    async splits(symbol) {
      return parseYahooChart(await getJson(yahooUrl(symbol, '1mo', '1d', 'split'))).splits;
    },
    // Used when a class allows any US listed stock or fund beyond the curated list.
    async lookup(symbol) {
      const chart = parseYahooChart(await getJson(yahooUrl(symbol, '1d', '1d')));
      const m = chart.meta;
      const type = m.type === 'ETF' ? 'etf' : m.type === 'EQUITY' ? 'stock' : null;
      if (!type || m.currency !== 'USD' || !m.price) return null;
      if (m.exchange && !US_EXCHANGES.has(m.exchange) && !/nasdaq|nyse|cboe|arca/i.test(m.exchange)) return null;
      return { symbol, name: m.name || symbol, kind: type };
    },
  };
}

// Deterministic prices for tests and local development. setPrice lets a test
// move the market. A small seeded walk gives charts something to draw.
export function fixtureProvider({ now = () => Date.now() } = {}) {
  const overrides = new Map();
  const splitEvents = new Map();
  let failing = false;
  const seed = (symbol) => [...symbol].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const base = (symbol) => {
    if (symbol === 'BTC-USD') return 90000;
    if (symbol === 'ETH-USD') return 3200;
    return 20 + (seed(symbol) % 480);
  };
  const walk = (symbol, steps) => {
    let x = seed(symbol) || 1;
    let p = base(symbol);
    const out = [];
    for (let i = 0; i < steps; i++) {
      x = (x * 1103515245 + 12345) >>> 0;
      p = Math.max(1, p * (1 + ((x % 2001) - 1000) / 100000));
      out.push(Math.round(p * 100) / 100);
    }
    return out;
  };
  const priceOf = (symbol) => overrides.get(symbol) ?? walk(symbol, 60).at(-1);
  return {
    name: 'fixture',
    setPrice(symbol, price) { overrides.set(symbol, price); },
    addSplit(symbol, numerator, denominator, time = now()) {
      const list = splitEvents.get(symbol) || [];
      list.push({ time, numerator, denominator });
      splitEvents.set(symbol, list);
    },
    setFailing(value) { failing = Boolean(value); },
    async quote(symbol) {
      if (failing) throw new Error('fixture feed is down');
      const price = priceOf(symbol);
      const prev = walk(symbol, 59).at(-1);
      return { symbol, price, previousClose: prev, dayHigh: Math.max(price, prev), dayLow: Math.min(price, prev), time: now(), name: symbol, currency: 'USD', source: 'Practice data' };
    },
    async history(symbol, key) {
      if (failing) throw new Error('fixture feed is down');
      const steps = { '1D': 78, '1W': 65, '1M': 22, '6M': 126, '1Y': 252, '5Y': 260 }[key] || 22;
      const span = { '1D': 6.5 * 3600_000, '1W': 7 * 86400_000, '1M': 30 * 86400_000, '6M': 182 * 86400_000, '1Y': 365 * 86400_000, '5Y': 5 * 365 * 86400_000 }[key] || 30 * 86400_000;
      const values = walk(symbol + key, steps);
      const scale = priceOf(symbol) / values.at(-1);
      const end = now();
      return values.map((c, i) => ({ t: end - span + (span * i) / (steps - 1), c: Math.round(c * scale * 100) / 100 }));
    },
    async splits(symbol) {
      return splitEvents.get(symbol) || [];
    },
    async lookup(symbol) {
      if (symbol === 'ZZZZ') return null;
      return { symbol, name: `${symbol} Corp`, kind: 'stock' };
    },
  };
}

// The cache every request reads from. Only one fetch per symbol is ever in
// flight, and a small pool keeps the server polite to the data providers.
export function priceBook(provider, { now = () => Date.now(), concurrency = 3 } = {}) {
  const quotes = new Map();
  const histories = new Map();
  const inflight = new Map();
  let active = 0;
  const queue = [];
  let lastError = null;
  let lastSuccess = 0;

  const slot = () => new Promise((resolve) => {
    if (active < concurrency) { active++; resolve(); } else queue.push(resolve);
  });
  const release = () => {
    const next = queue.shift();
    if (next) next(); else active--;
  };
  const limited = async (fn) => {
    await slot();
    try { return await fn(); } finally { release(); }
  };

  async function refresh(symbol) {
    if (inflight.has(symbol)) return inflight.get(symbol);
    const p = limited(async () => {
      const q = await provider.quote(symbol);
      const entry = { ...q, fetchedAt: now() };
      quotes.set(symbol, entry);
      lastSuccess = now();
      return entry;
    }).catch((error) => {
      lastError = { message: error.message, at: now() };
      throw error;
    }).finally(() => inflight.delete(symbol));
    inflight.set(symbol, p);
    return p;
  }

  return {
    provider,
    peek: (symbol) => quotes.get(symbol) || null,
    // Fresh enough or fetched now. Falls back to the cached value when the
    // fetch fails and the cache is younger than staleOk.
    async get(symbol, maxAge = 60_000, staleOk = 0) {
      const cached = quotes.get(symbol);
      if (cached && now() - cached.fetchedAt <= maxAge) return cached;
      try {
        return await refresh(symbol);
      } catch (error) {
        if (cached && now() - cached.fetchedAt <= staleOk) return cached;
        throw error;
      }
    },
    async refreshMany(symbols) {
      const results = await Promise.allSettled(symbols.map((s) => refresh(s)));
      return results.filter((r) => r.status === 'fulfilled').length;
    },
    async history(symbol, key) {
      const r = RANGES[key] || RANGES['1M'];
      const id = `${symbol}|${key}`;
      const cached = histories.get(id);
      if (cached && now() - cached.at < r.ttl) return cached.points;
      try {
        const points = await limited(() => provider.history(symbol, key));
        histories.set(id, { points, at: now() });
        if (histories.size > 600) histories.delete(histories.keys().next().value);
        return points;
      } catch (error) {
        if (cached) return cached.points;
        throw error;
      }
    },
    health: () => ({ provider: provider.name, cached: quotes.size, lastSuccess, lastError }),
  };
}
