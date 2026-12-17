import { createMarket } from '../server.mjs';
import { fixtureProvider } from '../prices.mjs';

// A market on a clock the test controls, listening on a random port.
export async function startMarket(startIso, options = {}) {
  let t = new Date(startIso).getTime();
  const clock = () => new Date(t);
  const provider = fixtureProvider({ now: () => t });
  const market = createMarket({ provider, now: clock, tickMs: 0, testHooks: true, ...options });
  const addr = await market.listen(0, '127.0.0.1');
  const base = `http://127.0.0.1:${addr.port}/market-api`;
  async function call(method, path, body, token) {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json();
    return { status: res.status, ...data };
  }
  return {
    market, provider, call,
    setTime(iso) { t = new Date(iso).getTime(); },
    advance(ms) { t += ms; },
    now: clock,
    close: () => market.close(),
  };
}

export async function teacherWithClass(m, { settings = {}, roster = 'Ada Lovelace 111111\nGrace Hopper 222222\nAlan Turing' } = {}) {
  const email = `t${Math.random().toString(36).slice(2)}@school.org`;
  const t = await m.call('POST', '/teacher/signup', { name: 'Mr. Auch', email, password: 'correct horse battery' });
  const c = await m.call('POST', '/teacher/classes', { name: '3rd Hour', settings, roster }, t.token);
  return { token: t.token, email, cls: c.class, added: c.added };
}
