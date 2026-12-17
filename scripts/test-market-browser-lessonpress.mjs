// The Lesson Press copy of the class stock market, end to end in a browser.
// It serves the exact files scripts/export-market-lessonpress.mjs writes, behind
// a small front door that routes paths the way thelessonpress.com's Caddy does:
//   /api/account/stock-market/*  -> the market server's /market-api/*
//   /api/account/*               -> the store's account server (faked here)
//   /trade/*                     -> the exported pages
// A teacher makes a free store account, makes a class, and a student trades.
// Nothing here reaches a price feed or any outside service.
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { createMarket } from '../services/market/server.mjs';
import { fixtureProvider } from '../services/market/prices.mjs';
import { exportLessonPress } from './export-market-lessonpress.mjs';

const out = resolve('browser-results/market-lessonpress');
await mkdir(out, { recursive: true });
const site = await exportLessonPress(resolve(await mkdtemp(resolve(tmpdir(), 'lp-trade-')), 'trade'));

// ------------------------------------------------ fake store accounts --
// Same shapes as the store's account server: a cca_s cookie on /api/account,
// GET /me, POST /signup, /login and /logout.
const people = new Map();
const sessions = new Map();
const sendJson = (res, status, body, extra = {}) => {
  res.writeHead(status, { 'Content-Type': 'application/json', ...extra });
  res.end(JSON.stringify(body));
};
const readBody = (req) => new Promise((ok) => { let s = ''; req.on('data', (c) => { s += c; }); req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { ok({}); } }); });
const cookieOf = (req) => /(?:^|;\s*)cca_s=([^;]+)/.exec(req.headers.cookie || '')?.[1];
const startSession = (email) => {
  const token = randomBytes(32).toString('base64url');
  sessions.set(token, email);
  return { 'Set-Cookie': `cca_s=${token}; Path=/api/account; HttpOnly; SameSite=Lax` };
};
const accountCalls = [];
const accounts = http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  accountCalls.push(`${req.method} ${path}`);
  if (req.method === 'GET' && path === '/me') {
    const email = sessions.get(cookieOf(req));
    if (!email) return sendJson(res, 401, { error: 'Sign in first.' });
    const p = people.get(email);
    return sendJson(res, 200, { account: { email, name: p.name, school: p.school } });
  }
  if (req.method !== 'POST') return sendJson(res, 404, { error: 'Not found.' });
  const body = await readBody(req);
  const email = String(body.email || '').trim().toLowerCase();
  if (path === '/signup') {
    if (String(body.password || '').length < 10) return sendJson(res, 400, { error: 'Use at least 10 characters for your password.' });
    if (people.has(email)) return sendJson(res, 409, { error: 'That email already has an account.' });
    people.set(email, { name: body.name, school: body.school, password: body.password });
    return sendJson(res, 200, { ok: true }, startSession(email));
  }
  if (path === '/login') {
    if (people.get(email)?.password !== body.password) return sendJson(res, 401, { error: 'That email and password do not match.' });
    return sendJson(res, 200, { ok: true }, startSession(email));
  }
  if (path === '/logout') {
    sessions.delete(cookieOf(req));
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': 'cca_s=; Path=/api/account; Max-Age=0' });
  }
  return sendJson(res, 404, { error: 'Not found.' });
});
await new Promise((ok) => accounts.listen(0, '127.0.0.1', ok));
const accountsApi = `http://127.0.0.1:${accounts.address().port}`;

// ---------------------------------------------------------- market --
// Tuesday Dec 15 2026, 10:00 AM Eastern: the market is open.
const clock = Date.parse('2026-12-15T15:00:00Z');
const market = createMarket({
  provider: fixtureProvider({ now: () => clock }), now: () => new Date(clock), tickMs: 0, testHooks: true,
  teacherSignup: 'account', accountsApi,
});
const marketAddr = await market.listen(0, '127.0.0.1');

// ------------------------------------------------------ front door --
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const forward = (req, res, port, path) => {
  const up = http.request({ host: '127.0.0.1', port, path, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
  up.on('error', () => { res.writeHead(502); res.end(); });
  req.pipe(up);
};
const front = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  if (p.startsWith('/api/account/stock-market/')) return forward(req, res, marketAddr.port, '/market-api/' + p.slice('/api/account/stock-market/'.length) + url.search);
  if (p.startsWith('/api/account/')) return forward(req, res, accounts.address().port, '/' + p.slice('/api/account/'.length) + url.search);
  if (p.startsWith('/trade/')) {
    const rel = p.slice('/trade/'.length);
    const file = resolve(site, rel.endsWith('/') || rel === '' ? rel + 'index.html' : rel);
    if (file.startsWith(site)) {
      try {
        const data = await readFile(file);
        res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
        return res.end(data);
      } catch {}
    }
  }
  if (p === '/favicon.svg') { res.writeHead(200, { 'Content-Type': 'image/svg+xml' }); return res.end('<svg xmlns="http://www.w3.org/2000/svg"/>'); }
  res.writeHead(404); res.end('not found');
});
await new Promise((ok) => front.listen(0, '127.0.0.1', ok));
const origin = `http://127.0.0.1:${front.address().port}`;

const browser = await chromium.launch({ headless: true });
const errors = [];
let step = 'start';
const axe = async (page, label) => {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  const bad = result.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  assert.deepEqual(bad.map((v) => `${v.id}: ${v.nodes[0]?.target}`), [], `accessibility problems on ${label}`);
};
const noSideScroll = async (page, label) => {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 ? document.documentElement.scrollWidth : null);
  assert.equal(wide, null, `${label} scrolls sideways (${wide}px)`);
};
const watch = (page, who) => {
  page.on('pageerror', (e) => errors.push(`${who}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) errors.push(`${who} console: ${m.text()}`); });
};
const toastSays = (page, re) => page.locator('.toast').filter({ hasText: re }).waitFor({ state: 'visible', timeout: 8000 });

try {
  step = 'teacher sees the store sign in';
  const tctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const tp = await tctx.newPage();
  watch(tp, 'teacher');
  await tp.goto(`${origin}/trade/teacher/`);
  await tp.getByRole('button', { name: 'Create a free account' }).waitFor();
  await tp.getByText('Same account as Command Center').waitFor();
  assert.equal(await tp.getByLabel('Teacher sign up code').count(), 0, 'no sign up code on the store copy');
  await axe(tp, 'store sign in');
  await tp.screenshot({ path: `${out}/teacher-sign-in.png` });

  step = 'wrong password shows the store message';
  people.set('rivera@school.test', { name: 'Ms. Rivera', school: 'Lincoln High', password: 'already here 123' });
  await tp.getByLabel('Email').fill('rivera@school.test');
  await tp.getByLabel('Password').fill('not the password');
  await tp.getByRole('button', { name: 'Sign in' }).click();
  await tp.getByRole('alert').filter({ hasText: /do not match/ }).waitFor();

  step = 'teacher makes a free store account';
  await tp.getByRole('button', { name: 'Create a free account' }).click();
  await tp.getByLabel('Your name as students know it').fill('Mr. Auch');
  await tp.getByLabel('School').fill('Mt. Morris High');
  await tp.getByLabel('Email').fill('auch@school.test');
  await tp.getByLabel('Password').fill('correct horse battery');
  await axe(tp, 'store sign up');
  await tp.getByRole('button', { name: 'Create my free account' }).click();
  await tp.getByRole('heading', { name: /your classes/ }).waitFor();
  assert.equal(await tp.getByRole('button', { name: 'Password' }).count(), 0, 'no market password button on the store copy');
  const brand = (await tp.locator('.brand').first().innerText()).trim();
  assert.match(brand, /^Opening Bell/, `brand reads ${brand}`);
  await tp.getByText('thelessonpress.com/trade').first().waitFor();
  assert.ok(people.has('auch@school.test'), 'the store made the account');
  await axe(tp, 'teacher home');

  step = 'teacher makes a class';
  await tp.getByRole('link', { name: 'Make your first class' }).click();
  await tp.getByLabel('Class name').fill('2nd Hour');
  await tp.getByLabel('Roster').fill('Ada Lovelace 111111\nGrace Hopper 222222');
  await tp.getByRole('button', { name: 'Make the class' }).click();
  await tp.locator('.join-code').waitFor();
  const code = (await tp.locator('.join-code').innerText()).trim();
  assert.match(code, /^[A-Z]{5}$/);
  await tp.getByText('thelessonpress.com/trade').first().waitFor();
  await axe(tp, 'class page');
  await tp.screenshot({ path: `${out}/teacher-class.png`, fullPage: true });

  step = 'projector and cards point at the store';
  await tp.getByRole('link', { name: 'Projector view' }).click();
  await tp.locator('.board .join').getByText(code).waitFor();
  assert.match(await tp.locator('.board').innerText(), /thelessonpress\.com\/trade/);
  await tp.screenshot({ path: `${out}/projector.png` });
  await tp.getByRole('link', { name: 'Back to class' }).click();
  await tp.getByRole('link', { name: 'Print login cards' }).click();
  await tp.locator('.print-card').first().waitFor();
  assert.match(await tp.locator('.print-card').first().innerText(), /thelessonpress\.com\/trade/);
  await tp.getByRole('link', { name: 'Back to class' }).click();

  step = 'student signs in and buys Ford';
  const sctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const sp = await sctx.newPage();
  watch(sp, 'student');
  await sp.goto(`${origin}/trade/?code=${code}`);
  assert.match(await sp.title(), /Opening Bell \| The Lesson Press/);
  await axe(sp, 'student sign in');
  await sp.screenshot({ path: `${out}/student-sign-in.png` });
  await sp.getByLabel('Your PIN').fill('111111');
  await sp.getByRole('button', { name: 'Sign in' }).click();
  await sp.getByRole('button', { name: 'Yes, that is me' }).click();
  await sp.getByRole('tab', { name: 'My desk' }).waitFor();
  await sp.getByText('$10,000').first().waitFor();
  await noSideScroll(sp, 'student desk at 390');
  await axe(sp, 'student desk');
  await sp.getByRole('tab', { name: 'Market' }).click();
  await sp.getByLabel('Search companies').fill('ford');
  await sp.getByRole('button', { name: /^Ford,/ }).click();
  const drawer = sp.locator('.drawer');
  await drawer.getByLabel('Shares to buy').fill('10');
  await drawer.getByLabel('Why are you making this trade?').fill('Ford sells the most trucks in America.');
  await drawer.getByRole('button', { name: 'Review buy order' }).click();
  await drawer.getByRole('button', { name: 'Place buy order' }).click();
  await toastSays(sp, /Bought 10 shares of Ford/);
  await sp.screenshot({ path: `${out}/student-desk.png`, fullPage: true });

  step = 'teacher sees the trade';
  await tp.reload();
  await tp.getByText(/Ford sells the most trucks in America\./).first().waitFor();

  step = 'sign out ends the store session too';
  await tp.getByRole('button', { name: 'Sign out' }).click();
  await tp.getByRole('button', { name: 'Create a free account' }).waitFor();
  assert.ok(accountCalls.includes('POST /logout'), 'store session was signed out');
  await tp.reload();
  await tp.getByRole('button', { name: 'Create a free account' }).waitFor();

  step = 'returning teacher signs in and finds the class';
  await tp.getByLabel('Email').fill('auch@school.test');
  await tp.getByLabel('Password').fill('correct horse battery');
  await tp.getByRole('button', { name: 'Sign in' }).click();
  await tp.getByRole('heading', { name: /your classes/ }).waitFor();
  await tp.getByText('2nd Hour').waitFor();

  step = 'already signed in to the store skips the form';
  const t2 = await tctx.newPage();
  watch(t2, 'teacher tab 2');
  await t2.goto(`${origin}/trade/teacher/`);
  await t2.getByRole('heading', { name: /your classes/ }).waitFor();

  assert.deepEqual(errors, [], 'page errors');
  console.log('Opening Bell on The Lesson Press: browser journeys passed.');
} catch (error) {
  console.error(`Failed at: ${step}`);
  if (errors.length) console.error(errors.join('\n'));
  for (const ctx of browser.contexts()) for (const p of ctx.pages()) await p.screenshot({ path: `${out}/failure-${ctx.pages().indexOf(p)}-${Date.now()}.png`, fullPage: true }).catch(() => {});
  throw error;
} finally {
  await browser.close();
  await market.close();
  front.close();
  accounts.close();
}
