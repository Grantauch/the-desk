// Screenshots of Opening Bell for its store page on thelessonpress.com.
// Uses real prices from the live feed: each student buys at Tuesday's close and
// the pictures show the class a day later at Wednesday's close, so every gain
// and loss on screen is a real one day move. The class and its students are
// made up for the picture; the store account server is the stand in from
// scripts/lib/lessonpress-store.mjs.
// Writes PNGs to browser-results/market-shots/ and, with SHOT_LOG=1, also prints
// them as base64 between SHOT-BEGIN and SHOT-END lines in the job log.
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { createMarket } from '../services/market/server.mjs';
import { liveProvider } from '../services/market/prices.mjs';
import { storeStandIn } from './lib/lessonpress-store.mjs';

const out = resolve('browser-results/market-shots');
await mkdir(out, { recursive: true });

// Tuesday Dec 15 2026 at 3:55 PM Eastern, then Wednesday at the same time.
let clock = Date.parse('2026-12-15T20:55:00Z');
const live = liveProvider();
let buying = true;
const provider = {
  ...live,
  name: 'live',
  async quote(symbol) {
    const q = await live.quote(symbol);
    return buying && q.previousClose ? { ...q, price: q.previousClose } : q;
  },
};
const store = await storeStandIn((accountsApi) => createMarket({
  provider, now: () => new Date(clock), tickMs: 0, testHooks: true, teacherSignup: 'account', accountsApi,
}));
const { origin } = store;
let cookie = '';
const call = async (path, { method = 'GET', body, token } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.cookie = cookie;
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(origin + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${data?.error}`);
  return data;
};

const roster = [
  ['Maya Brooks', '410221', [['NVDA', 2500, 'Every AI data center runs on Nvidia chips right now.'], ['SPY', 3000, 'A fund of 500 companies keeps the rest of my money safe.']]],
  ['Jalen Carter', '410222', [['F', 2000, 'Ford sells the most trucks in America.'], ['GM', 2000, 'GM builds trucks in Flint, close to home.']]],
  ['Sofia Ramirez', '410223', [['COST', 3000, 'Costco members renew every year, so the money keeps coming.'], ['KO', 1500, 'People buy Coke in good times and bad times.']]],
  ['Ethan Nguyen', '410224', [['TSLA', 4000, 'Tesla could sell robotaxis to every city.']]],
  ['Ava Thompson', '410225', [['AAPL', 2500, 'Most kids at school carry an iPhone.'], ['DIS', 1500, 'Disney owns Marvel, Pixar and Star Wars.']]],
  ['Noah Williams', '410226', [['BTC-USD', 500, 'I want to see how much Bitcoin moves in a week.'], ['MSFT', 3000, 'Microsoft sells cloud computing to most big companies.']]],
  ['Chloe Davis', '410227', [['NKE', 2000, 'Nike shoes are on every team in our league.'], ['SPY', 2500, 'The whole market goes up over long stretches.']]],
  ['Marcus Hill', '410228', [['NVDA', 3000, 'Nvidia earnings beat what people expected last time.'], ['ETH-USD', 400, 'Ethereum runs a lot of other coins.']]],
];

const teacherCookie = async () => {
  await call('/api/account/signup', { method: 'POST', body: { name: 'Ms. Rivera', school: 'Lincoln High', email: 'rivera@school.test', password: 'correct horse battery' } });
  return (await call('/api/account/stock-market/teacher/account', { method: 'POST', body: {} })).token;
};
const teacher = await teacherCookie();
const { class: cls } = await call('/api/account/stock-market/teacher/classes', { method: 'POST', token: teacher, body: { name: '3rd Hour Economics', roster: roster.map(([n, p]) => `${n} ${p}`).join('\n') } });
const studentTokens = {};
for (const [name, pin, trades] of roster) {
  const s = await call('/api/account/stock-market/student/login', { method: 'POST', body: { code: cls.code, pin } });
  studentTokens[name] = s.token;
  for (const [symbol, dollars, reason] of trades) {
    const o = await call('/api/account/stock-market/student/order', { method: 'POST', token: s.token, body: { symbol, side: 'buy', type: 'market', dollars, reason } });
    console.log(name, symbol, o.order.status, o.order.fillPrice);
  }
}

// A day later, at real prices.
buying = false;
clock += 24 * 3600_000;
await fetch(`${origin}/api/account/stock-market/_test/tick`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });

const browser = await chromium.launch({ headless: true });
const shots = [];
const shoot = async (page, name) => { const path = `${out}/${name}.png`; await page.screenshot({ path }); shots.push([name, path]); };
try {
  const tctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, timezoneId: 'America/Detroit' });
  await tctx.addInitScript((t) => localStorage.setItem('openingBell.teacher', t), teacher);
  const tp = await tctx.newPage();
  await tp.goto(`${origin}/trade/teacher/#/class/${cls.id}`);
  await tp.locator('.join-code').waitFor();
  await tp.waitForTimeout(800);
  await shoot(tp, 'teacher-class');
  await tp.goto(`${origin}/trade/teacher/#/class/${cls.id}/board`);
  await tp.locator('.board').waitFor();
  await tp.waitForTimeout(800);
  await shoot(tp, 'projector');

  const sctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, timezoneId: 'America/Detroit' });
  const sp = await sctx.newPage();
  await sp.goto(`${origin}/trade/?code=${cls.code}`);
  await sp.getByLabel('Your PIN').fill(roster[0][1]);
  await sp.getByRole('button', { name: 'Sign in' }).click();
  await sp.getByRole('button', { name: 'Yes, that is me' }).click();
  await sp.getByRole('tab', { name: 'My desk' }).waitFor();
  await sp.locator('.sym', { hasText: /^NVDA$/ }).first().waitFor();
  await sp.waitForTimeout(800);
  await shoot(sp, 'student-desk');
  await sp.getByRole('tab', { name: 'Market' }).click();
  await sp.getByLabel('Search companies').fill('ford');
  await sp.getByRole('button', { name: /^Ford,/ }).click();
  const drawer = sp.locator('.drawer');
  await drawer.getByText('How it makes money').waitFor();
  await drawer.getByLabel('Shares to buy').fill('5');
  await drawer.getByLabel('Why are you making this trade?').fill('Ford is adding more hybrid trucks next year.');
  await drawer.getByRole('button', { name: 'Review buy order' }).click();
  await drawer.getByText(/You are buying 5 shares of Ford/).waitFor();
  await sp.waitForTimeout(500);
  await shoot(sp, 'student-ticket');

  if (process.env.SHOT_LOG === '1') {
    for (const [name, path] of shots) {
      const b64 = (await readFile(path)).toString('base64');
      console.log(`SHOT-BEGIN ${name}`);
      for (let i = 0; i < b64.length; i += 1000) console.log(`SHOT ${b64.slice(i, i + 1000)}`);
      console.log(`SHOT-END ${name}`);
    }
  }
  console.log('Shots written:', shots.map(([n]) => n).join(', '));
} finally {
  await browser.close();
  await store.close();
}
