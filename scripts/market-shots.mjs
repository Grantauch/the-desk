// Screenshots of every opening bell. screen on grant-desk.com, for design review.
// Runs the real market server with practice prices on a clock this script
// controls, builds a made up class that has traded for two weeks, then
// photographs the student and teacher screens at Chromebook, phone and
// projector sizes. Nothing here reaches a price feed or any outside service.
// Writes JPEGs to browser-results/market-review/ and, with SHOT_LOG=1, also
// prints them as base64 between SHOT-BEGIN and SHOT-END lines in the job log.
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { createMarket } from '../services/market/server.mjs';
import { fixtureProvider } from '../services/market/prices.mjs';

const out = resolve('browser-results/market-review');
await mkdir(out, { recursive: true });

// Monday Nov 30 2026, 10:00 AM Eastern.
let clock = Date.parse('2026-11-30T15:00:00Z');
const provider = fixtureProvider({ now: () => clock });
const market = createMarket({ provider, now: () => new Date(clock), tickMs: 0, testHooks: true, staticDir: resolve('public') });
const addr = await market.listen(0, '127.0.0.1');
const origin = `http://127.0.0.1:${addr.port}`;
const call = async (path, { method = 'GET', body, token } = {}) => {
  const r = await fetch(`${origin}/market-api${path}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${data?.error}`);
  return data;
};
const tick = () => call('/_test/tick', { method: 'POST', body: {} });

const roster = [
  ['Maya Brooks', '410221', [['NVDA', 2500, 'Every AI data center runs on Nvidia chips right now.'], ['SPY', 3000, 'A fund of 500 companies keeps the rest of my money safe.'], ['F', 1200, 'Ford sells the most trucks in America.']]],
  ['Jalen Carter', '410222', [['F', 2000, 'Ford sells the most trucks in America.'], ['GM', 2000, 'GM builds trucks in Flint, close to home.']]],
  ['Sofia Ramirez', '410223', [['COST', 3000, 'Costco members renew every year.'], ['KO', 1500, 'People buy Coke in good times and bad times.']]],
  ['Ethan Nguyen', '410224', [['TSLA', 4000, 'Tesla could sell robotaxis to every city.']]],
  ['Ava Thompson', '410225', [['AAPL', 2500, 'Most kids at school carry an iPhone.'], ['DIS', 1500, 'Disney owns Marvel, Pixar and Star Wars.']]],
  ['Noah Williams', '410226', [['BTC-USD', 500, 'I want to see how much Bitcoin moves in a week.'], ['MSFT', 3000, 'Microsoft sells cloud computing to most big companies.']]],
  ['Chloe Davis', '410227', [['NKE', 2000, 'Nike shoes are on every team in our league.'], ['SPY', 2500, 'The whole market goes up over long stretches.']]],
  ['Marcus Hill', '410228', [['NVDA', 3000, 'Nvidia beat what people expected last time.']]],
];
const symbols = [...new Set(roster.flatMap(([, , t]) => t.map(([s]) => s)).concat(['SPY']))];
const level = Object.fromEntries(symbols.map((s) => [s, null]));
let seed = 11;
const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return (seed % 2001) / 1000 - 1; };

const teacher = (await call('/teacher/signup', { method: 'POST', body: { name: 'Mr. Auch', email: 'auch@school.test', password: 'correct horse battery' } })).token;
const made = await call('/teacher/classes', { method: 'POST', token: teacher, body: { name: '3rd Hour Economics', roster: roster.map(([n, p]) => `${n} ${p}`).join('\n') } });
const cls = made.class.class || made.class;
for (const [, pin, trades] of roster) {
  const s = await call('/student/login', { method: 'POST', body: { code: cls.code, pin } });
  for (const [symbol, dollars, reason] of trades) await call('/student/order', { method: 'POST', token: s.token, body: { symbol, side: 'buy', type: 'market', dollars, reason } });
}
for (const s of symbols) level[s] = (await call(`/student/quote/${s}`, { token: (await call('/student/login', { method: 'POST', body: { code: cls.code, pin: roster[0][1] } })).token })).quote.price;
// Ten trading days of small moves, each recorded at the close.
for (let d = 0; d < 12; d++) {
  clock += 24 * 3600_000;
  const wd = new Date(clock).getUTCDay();
  if (wd === 0 || wd === 6) continue;
  for (const s of symbols) { level[s] = Math.round(level[s] * (1 + rand() * (s === 'BTC-USD' ? 0.05 : 0.025)) * 100) / 100; provider.setPrice(s, level[s]); }
  clock = Math.floor(clock / 86400000) * 86400000 + Date.parse('1970-01-01T21:05:00Z');
  await tick();
  clock = Math.floor(clock / 86400000) * 86400000 + Date.parse('1970-01-01T15:00:00Z');
  await tick();
}
// Tuesday Dec 15, 11:20 AM Eastern, market open.
clock = Date.parse('2026-12-15T16:20:00Z');
await tick();

const browser = await chromium.launch({ headless: true });
const shots = [];
const shoot = async (page, name, full = true) => {
  await page.waitForTimeout(400);
  const path = `${out}/${name}.jpg`;
  await page.screenshot({ path, fullPage: full, type: 'jpeg', quality: 70 });
  shots.push([name, path]);
};
const sizes = { chromebook: { width: 1366, height: 768 }, phone: { width: 390, height: 844 }, board: { width: 1920, height: 1080 } };

try {
  // ------------------------------------------------------------ student --
  const sctx = await browser.newContext({ viewport: sizes.chromebook, timezoneId: 'America/Detroit' });
  const sp = await sctx.newPage();
  await sp.goto(`${origin}/market/`);
  await sp.getByLabel('Class code').waitFor();
  await shoot(sp, 'student-gate-1366', false);
  await sp.goto(`${origin}/market/?code=${cls.code}`);
  await sp.getByLabel('Your PIN').fill(roster[0][1]);
  await sp.getByRole('button', { name: 'Sign in' }).click();
  await sp.getByRole('button', { name: 'Yes, that is me' }).waitFor();
  await shoot(sp, 'student-confirm-1366', false);
  await sp.getByRole('button', { name: 'Yes, that is me' }).click();
  await sp.getByRole('tab', { name: 'My desk' }).waitFor();
  await sp.locator('.sym', { hasText: /^NVDA$/ }).first().waitFor();
  await sp.locator('.chart svg, .chart-empty').first().waitFor();
  await shoot(sp, 'student-desk-1366');
  await sp.setViewportSize(sizes.board);
  await shoot(sp, 'student-desk-1920', false);
  await sp.setViewportSize(sizes.chromebook);
  await sp.getByRole('tab', { name: 'Market' }).click();
  await shoot(sp, 'student-market-1366', false);
  await sp.getByLabel('Search companies').fill('ford');
  await sp.getByRole('button', { name: /^Ford,/ }).click();
  const drawer = sp.locator('.drawer');
  await drawer.getByText('How it makes money').waitFor();
  await drawer.locator('.chart svg').waitFor();
  await shoot(sp, 'student-quote-1366', false);
  await drawer.getByLabel('Shares to buy').fill('5');
  await drawer.getByLabel('Why are you making this trade?').fill('Ford is adding more hybrid trucks next year.');
  await drawer.getByRole('button', { name: 'Review buy order' }).click();
  await drawer.getByText(/You are buying 5 shares of Ford/).waitFor();
  await drawer.locator('.ticket').scrollIntoViewIfNeeded();
  await shoot(sp, 'student-review-1366', false);
  await drawer.getByRole('button', { name: 'Close' }).click();
  await sp.getByRole('tab', { name: 'Orders' }).click();
  await sp.locator('table').waitFor();
  await shoot(sp, 'student-orders-1366', false);
  await sp.getByRole('tab', { name: 'Standings' }).click();
  await sp.locator('table').waitFor();
  await shoot(sp, 'student-standings-1366', false);
  await sp.getByRole('tab', { name: 'Learn' }).click();
  await shoot(sp, 'student-learn-1366', false);

  await sp.setViewportSize(sizes.phone);
  await sp.getByRole('tab', { name: 'My desk' }).click();
  await sp.locator('.sym', { hasText: /^NVDA$/ }).first().waitFor();
  await shoot(sp, 'student-desk-390');
  await sp.getByRole('tab', { name: 'Market' }).click();
  await shoot(sp, 'student-market-390', false);
  await sp.getByLabel('Search companies').fill('bitcoin');
  await sp.getByRole('button', { name: /^Bitcoin,/ }).click();
  await drawer.locator('.chart svg').waitFor();
  await shoot(sp, 'student-quote-390', false);

  // ------------------------------------------------------------ teacher --
  const tctx = await browser.newContext({ viewport: sizes.chromebook, timezoneId: 'America/Detroit' });
  const tp = await tctx.newPage();
  await tp.goto(`${origin}/market/teacher/`);
  await tp.getByRole('button', { name: 'Create a teacher account' }).waitFor();
  await shoot(tp, 'teacher-signin-1366', false);
  await tp.evaluate((t) => localStorage.setItem('openingBell.teacher', t), teacher);
  await tp.goto(`${origin}/market/teacher/?signed=1#/`);
  await tp.getByRole('heading', { name: /your classes/ }).waitFor();
  await shoot(tp, 'teacher-home-1366', false);
  await tp.goto(`${origin}/market/teacher/#/class/${cls.id}`);
  await tp.locator('.join-code').waitFor();
  await shoot(tp, 'teacher-class-1366');
  await tp.locator('tr', { hasText: 'Maya Brooks' }).click();
  await tp.locator('.drawer').getByText('Every AI data center').waitFor();
  await shoot(tp, 'teacher-student-1366', false);
  await tp.locator('.drawer').getByRole('button', { name: 'Close' }).click();
  await tp.getByRole('button', { name: 'Settings' }).click();
  await tp.locator('.drawer').getByRole('button', { name: 'Save settings' }).waitFor();
  await shoot(tp, 'teacher-settings-1366', false);
  await tp.locator('.drawer').getByRole('button', { name: 'Close' }).click();
  await tp.goto(`${origin}/market/teacher/#/new`);
  await tp.getByLabel('Class name').waitFor();
  await shoot(tp, 'teacher-new-1366', false);
  await tp.setViewportSize(sizes.board);
  await tp.goto(`${origin}/market/teacher/#/class/${cls.id}/board`);
  await tp.locator('.board').waitFor();
  await shoot(tp, 'teacher-board-1920', false);
  await tp.setViewportSize(sizes.phone);
  await tp.goto(`${origin}/market/teacher/#/class/${cls.id}`);
  await tp.locator('.join-code').waitFor();
  await shoot(tp, 'teacher-class-390', false);

} finally {
  if (process.env.SHOT_LOG === '1') {
    for (const [name, path] of shots) {
      const b64 = (await readFile(path)).toString('base64');
      console.log(`SHOT-BEGIN ${name}`);
      for (let i = 0; i < b64.length; i += 1000) console.log(`SHOT ${b64.slice(i, i + 1000)}`);
      console.log(`SHOT-END ${name}`);
    }
  }
  console.log('Shots written:', shots.map(([n]) => n).join(', '));
  await browser.close();
  await market.close();
}
