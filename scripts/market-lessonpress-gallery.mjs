// Before and after pictures of every Opening Bell screen on The Lesson Press.
// Practice prices, a made up class and the store stand in, so two runs on two
// commits show the same data and only the design differs. Nothing here reaches
// a price feed or any outside service.
// Sizes: a Chromebook (1366 by 768), a Promethean board (1920 by 1080) for the
// projector view, and a phone (390 by 844) for the student desk.
// Writes JPEGs to browser-results/market-gallery/ and, with SHOT_LOG=1, also
// prints them as base64 between SHOT-BEGIN and SHOT-END lines in the job log.
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { createMarket } from '../services/market/server.mjs';
import { fixtureProvider } from '../services/market/prices.mjs';
import { storeStandIn } from './lib/lessonpress-store.mjs';

const out = resolve('browser-results/market-gallery');
await mkdir(out, { recursive: true });

// Monday Dec 14 2026 at 10:00 AM Eastern, then four more trading days.
let clock = Date.parse('2026-12-14T15:00:00Z');
const provider = fixtureProvider({ now: () => clock });
const store = await storeStandIn((accountsApi) => createMarket({
  provider, now: () => new Date(clock), tickMs: 0, testHooks: true, teacherSignup: 'account', accountsApi,
}));
const { origin } = store;
const base = `${origin}/api/account/stock-market`;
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
const test = (path, body) => fetch(`${base}/_test/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });

const roster = [
  ['Maya Brooks', '410221', [['NVDA', 2500, 'Every AI data center runs on Nvidia chips right now.'], ['SPY', 3000, 'A fund of 500 companies keeps the rest of my money safe.']]],
  ['Jalen Carter', '410222', [['F', 2000, 'Ford sells the most trucks in America.'], ['GM', 2000, 'GM builds trucks in Flint, close to home.']]],
  ['Sofia Ramirez', '410223', [['COST', 3000, 'Costco members renew every year, so the money keeps coming.'], ['KO', 1500, 'People buy Coke in good times and bad times.']]],
  ['Ethan Nguyen', '410224', [['TSLA', 4000, 'Tesla could sell robotaxis to every city.']]],
  ['Ava Thompson', '410225', [['AAPL', 2500, 'Most kids at school carry an iPhone.'], ['DIS', 1500, 'Disney owns Marvel, Pixar and Star Wars.']]],
  ['Noah Williams', '410226', [['MSFT', 3000, 'Microsoft sells cloud computing to most big companies.']]],
  ['Chloe Davis', '410227', [['NKE', 2000, 'Nike shoes are on every team in our league.'], ['SPY', 2500, 'The whole market goes up over long stretches.']]],
  ['Marcus Hill', '410228', [['NVDA', 3000, 'Nvidia earnings beat what people expected last time.']]],
  ['Lena Park', '410229', []],
];
const symbols = [...new Set(roster.flatMap(([, , t]) => t.map(([s]) => s)))];
const prices = Object.fromEntries(await Promise.all(symbols.map(async (s) => [s, (await provider.quote(s)).price])));

await call('/api/account/signup', { method: 'POST', body: { name: 'Ms. Rivera', school: 'Lincoln High', email: 'rivera@school.test', password: 'correct horse battery' } });
const teacher = (await call('/api/account/stock-market/teacher/account', { method: 'POST', body: {} })).token;
const { class: cls } = await call('/api/account/stock-market/teacher/classes', { method: 'POST', token: teacher, body: { name: '3rd Hour Economics', roster: roster.map(([n, p]) => `${n} ${p}`).join('\n') } });
await call('/api/account/stock-market/teacher/classes', { method: 'POST', token: teacher, body: { name: '6th Hour Economics', roster: 'Owen Reed 510221\nZoe Hart 510222' } });
for (const [, pin, trades] of roster) {
  const s = await call('/api/account/stock-market/student/login', { method: 'POST', body: { code: cls.code, pin } });
  for (const [symbol, dollars, reason] of trades) await call('/api/account/stock-market/student/order', { method: 'POST', token: s.token, body: { symbol, side: 'buy', type: 'market', dollars, reason } });
}
// Four days of moves, a little different for each stock, with a snapshot each close.
const drift = { NVDA: [1.8, -0.9, 2.4, 1.1], SPY: [0.4, -0.2, 0.6, 0.3], F: [-1.2, 0.8, -0.6, 1.5], GM: [0.9, -1.4, 0.7, -0.3], COST: [0.3, 0.5, -0.2, 0.8], KO: [-0.2, 0.1, 0.3, -0.1], TSLA: [-2.6, 3.1, -1.9, -2.2], AAPL: [0.7, -0.4, 1.0, -0.6], DIS: [-0.8, -0.5, 0.4, -1.1], MSFT: [0.5, 0.9, -0.3, 0.6], NKE: [-1.5, 0.6, -0.9, 0.4] };
for (let d = 0; d < 4; d++) {
  clock += 24 * 3600_000;
  for (const s of symbols) { prices[s] = Math.round(prices[s] * (1 + (drift[s]?.[d] ?? 0) / 100) * 100) / 100; await test('price', { symbol: s, price: prices[s] }); }
  clock += 6 * 3600_000; await test('tick');
  clock -= 6 * 3600_000; await test('tick');
}

const browser = await chromium.launch({ headless: true });
const shots = [];
const shoot = async (page, name, opts = {}) => {
  await page.waitForTimeout(400);
  const path = `${out}/${name}.jpg`;
  await page.screenshot({ path, type: 'jpeg', quality: 78, ...opts });
  shots.push([name, path]);
};
const CHROMEBOOK = { width: 1366, height: 768 };
const BOARD = { width: 1920, height: 1080 };
const PHONE = { width: 390, height: 844 };
const ctxFor = (viewport) => browser.newContext({ viewport, timezoneId: 'America/Detroit', deviceScaleFactor: 1 });
try {
  // Teacher, signed out.
  const gctx = await ctxFor(CHROMEBOOK);
  const gp = await gctx.newPage();
  await gp.goto(`${origin}/trade/teacher/`);
  await gp.getByRole('button', { name: 'Create a free account' }).waitFor();
  await shoot(gp, '01-teacher-sign-in');

  // Teacher, signed in.
  const tctx = await ctxFor(CHROMEBOOK);
  await tctx.addInitScript((t) => localStorage.setItem('openingBell.teacher', t), teacher);
  const tp = await tctx.newPage();
  await tp.goto(`${origin}/trade/teacher/#/`);
  await tp.getByRole('heading', { name: /your classes/i }).waitFor();
  await shoot(tp, '02-teacher-classes');
  await tp.goto(`${origin}/trade/teacher/#/new`);
  await tp.getByLabel('Class name').waitFor();
  await shoot(tp, '03-teacher-new-class');
  await tp.goto(`${origin}/trade/teacher/#/class/${cls.id}`);
  await tp.locator('.join-code').waitFor();
  await shoot(tp, '04-teacher-class');
  await shoot(tp, '05-teacher-class-full', { fullPage: true });
  await tp.getByRole('button', { name: 'Settings' }).click();
  await tp.locator('.modal, .drawer').first().waitFor();
  await shoot(tp, '06-teacher-settings');
  await tp.keyboard.press('Escape');
  await tp.locator('table tbody tr.click').first().click();
  await tp.locator('.drawer').waitFor();
  await tp.waitForTimeout(400);
  await shoot(tp, '07-teacher-student');
  await tp.keyboard.press('Escape');

  const bctx = await ctxFor(BOARD);
  await bctx.addInitScript((t) => localStorage.setItem('openingBell.teacher', t), teacher);
  const bp = await bctx.newPage();
  await bp.goto(`${origin}/trade/teacher/#/class/${cls.id}/board`);
  await bp.locator('.board').waitFor();
  await shoot(bp, '08-projector-board');

  // Student.
  const sctx = await ctxFor(CHROMEBOOK);
  const sp = await sctx.newPage();
  await sp.goto(`${origin}/trade/?code=${cls.code}`);
  await sp.getByLabel('Your PIN').waitFor();
  await shoot(sp, '09-student-sign-in');
  await sp.getByLabel('Your PIN').fill(roster[0][1]);
  await sp.getByRole('button', { name: 'Sign in' }).click();
  await sp.getByRole('button', { name: 'Yes, that is me' }).waitFor();
  await shoot(sp, '10-student-confirm');
  await sp.getByRole('button', { name: 'Yes, that is me' }).click();
  await sp.getByRole('tab', { name: 'My desk' }).waitFor();
  await sp.locator('.sym', { hasText: /^NVDA$/ }).first().waitFor();
  await shoot(sp, '11-student-desk');
  await shoot(sp, '12-student-desk-full', { fullPage: true });
  await sp.getByRole('tab', { name: 'Market' }).click();
  await sp.getByLabel('Search companies').waitFor();
  await shoot(sp, '13-student-market');
  await sp.getByLabel('Search companies').fill('ford');
  await sp.getByRole('button', { name: /^Ford,/ }).click();
  const drawer = sp.locator('.drawer');
  await drawer.getByText('How it makes money').waitFor();
  await shoot(sp, '14-student-company');
  await drawer.getByLabel('Shares to buy').fill('5');
  await drawer.getByLabel('Why are you making this trade?').fill('Ford is adding more hybrid trucks next year.');
  await drawer.getByRole('button', { name: 'Review buy order' }).click();
  await drawer.getByText(/You are buying 5 shares of Ford/).waitFor();
  await shoot(sp, '15-student-ticket');
  await sp.keyboard.press('Escape');
  await sp.getByRole('tab', { name: 'Orders' }).click();
  await shoot(sp, '16-student-orders');
  await sp.getByRole('tab', { name: 'Standings' }).click();
  await sp.getByText(/standings/i).first().waitFor();
  await shoot(sp, '17-student-standings');
  await sp.getByRole('tab', { name: 'Learn' }).click();
  await shoot(sp, '18-student-learn');

  // A student who has not traded yet: the empty states.
  const ectx = await ctxFor(CHROMEBOOK);
  const ep = await ectx.newPage();
  await ep.goto(`${origin}/trade/?code=${cls.code}`);
  await ep.getByLabel('Your PIN').fill('410229');
  await ep.getByRole('button', { name: 'Sign in' }).click();
  await ep.getByRole('button', { name: 'Yes, that is me' }).click();
  await ep.getByRole('tab', { name: 'My desk' }).waitFor();
  await ep.getByText('$10,000').first().waitFor();
  await shoot(ep, '19-student-desk-empty');

  const pctx = await ctxFor(PHONE);
  const pp = await pctx.newPage();
  await pp.goto(`${origin}/trade/?code=${cls.code}`);
  await pp.getByLabel('Your PIN').fill(roster[0][1]);
  await pp.getByRole('button', { name: 'Sign in' }).click();
  await pp.getByRole('button', { name: 'Yes, that is me' }).click();
  await pp.locator('.sym', { hasText: /^NVDA$/ }).first().waitFor();
  await shoot(pp, '20-student-desk-phone', { fullPage: true });

  if (process.env.SHOT_LOG === '1') {
    for (const [name, path] of shots) {
      const b64 = (await readFile(path)).toString('base64');
      console.log(`SHOT-BEGIN ${name}`);
      for (let i = 0; i < b64.length; i += 1000) console.log(`SHOT ${b64.slice(i, i + 1000)}`);
      console.log(`SHOT-END ${name}`);
    }
  }
  console.log('Gallery written:', shots.map(([n]) => n).join(', '));
} finally {
  await browser.close();
  await store.close();
}
