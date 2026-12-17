// Opening Bell end to end: a teacher builds a class and students trade in it.
// Runs the real market server with practice prices on a clock this script
// controls. Nothing here reaches a price feed or any outside service.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { createMarket } from '../services/market/server.mjs';
import { fixtureProvider } from '../services/market/prices.mjs';

const out = resolve('browser-results/market');
await mkdir(out, { recursive: true });

// Tuesday Dec 15 2026, 10:00 AM Eastern: the market is open.
let clock = Date.parse('2026-12-15T15:00:00Z');
const now = () => new Date(clock);
const provider = fixtureProvider({ now: () => clock });
const market = createMarket({ provider, now, tickMs: 0, testHooks: true, staticDir: resolve('public') });
const addr = await market.listen(0, '127.0.0.1');
const origin = `http://127.0.0.1:${addr.port}`;
const browser = await chromium.launch({ headless: true });
const errors = [];
let step = 'start';

const axe = async (page, label) => {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  const bad = result.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  assert.deepEqual(bad.map((v) => `${v.id}: ${v.nodes[0]?.target}`), [], `accessibility problems on ${label}`);
};
const noSideScroll = async (page, label) => {
  const wide = await page.evaluate(() => {
    if (document.documentElement.scrollWidth <= innerWidth + 1) return null;
    const over = [...document.querySelectorAll('body *')]
      .filter((el) => el.getBoundingClientRect().right > innerWidth + 1 && !el.closest('.scroll-x, .tabs'))
      .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} right=${Math.round(el.getBoundingClientRect().right)}`);
    return `${document.documentElement.scrollWidth}px wide: ${over.slice(-6).join(' | ')}`;
  });
  assert.equal(wide, null, `${label} scrolls sideways (${wide})`);
};
const watch = (page, who) => {
  page.on('pageerror', (e) => errors.push(`${who}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) errors.push(`${who} console: ${m.text()}`); });
};
const toastSays = async (page, re) => {
  await page.locator('.toast').filter({ hasText: re }).waitFor({ state: 'visible', timeout: 8000 });
};
async function studentLogin(page, pin) {
  await page.getByLabel('Your PIN').fill(pin);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('button', { name: 'Yes, that is me' }).click();
  await page.getByRole('tab', { name: 'My desk' }).waitFor();
}
const tick = () => fetch(`${origin}/market-api/_test/tick`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });

try {
  // ---------------------------------------------------------- teacher --
  step = 'teacher signs up';
  const tctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const tp = await tctx.newPage();
  watch(tp, 'teacher');
  await tp.goto(`${origin}/market/teacher/`);
  await tp.getByRole('button', { name: 'Create a teacher account' }).click();
  await tp.getByLabel('Your name').fill('Mr. Auch');
  await tp.getByLabel('Email').fill('auch@school.test');
  await tp.getByLabel('Password').fill('correct horse battery');
  await tp.getByRole('button', { name: 'Create account' }).click();
  await tp.getByRole('heading', { name: /your classes/ }).waitFor();
  await axe(tp, 'teacher home');

  step = 'teacher makes a class';
  await tp.getByRole('link', { name: 'Make your first class' }).click();
  await tp.getByLabel('Class name').fill('3rd Hour');
  await tp.getByLabel('Roster').fill('Ada Lovelace 111111\nGrace Hopper 222222\nAlan Turing');
  await tp.getByLabel('Largest share of an account in one holding').fill('50');
  await axe(tp, 'new class form');
  await tp.getByRole('button', { name: 'Make the class' }).click();
  await tp.locator('.join-code').waitFor();
  const code = (await tp.locator('.join-code').innerText()).trim();
  assert.match(code, /^[A-Z]{5}$/);
  const rows = tp.locator('table tbody tr');
  assert.equal(await rows.count(), 3);
  const alanPin = (await tp.locator('tr', { hasText: 'Alan Turing' }).locator('td.mono').innerText()).trim();
  assert.match(alanPin, /^\d{6}$/);
  await axe(tp, 'class page');
  await tp.screenshot({ path: `${out}/teacher-class.png`, fullPage: true });

  // ---------------------------------------------------------- student --
  step = 'student signs in';
  const sctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const sp = await sctx.newPage();
  watch(sp, 'student');
  await sp.goto(`${origin}/market/?code=${code}`);
  assert.equal(await sp.getByLabel('Class code').inputValue(), code);
  await sp.getByLabel('Your PIN').fill('999999');
  await sp.getByRole('button', { name: 'Sign in' }).click();
  await sp.getByRole('alert').filter({ hasText: /PIN/ }).waitFor();
  await sp.getByLabel('Your PIN').fill('111111');
  await sp.getByRole('button', { name: 'Sign in' }).click();
  await sp.getByText('Ada Lovelace').waitFor();
  await axe(sp, 'confirm name');
  await sp.getByRole('button', { name: 'Yes, that is me' }).click();
  await sp.getByRole('tab', { name: 'My desk' }).waitFor();
  await sp.getByText('$10,000').first().waitFor();
  const deskText = await sp.locator('main').innerText();
  assert.doesNotMatch(deskText, /teacher|fixture|practice data/i, 'student desk shows meta text');
  await axe(sp, 'student desk');

  step = 'student buys Ford';
  await sp.getByRole('tab', { name: 'Market' }).click();
  await sp.getByLabel('Search companies').fill('ford');
  await sp.getByRole('button', { name: /^Ford,/ }).click();
  const drawer = sp.locator('.drawer');
  await drawer.waitFor();
  await drawer.getByText('How it makes money').waitFor();
  await drawer.getByLabel('Shares to buy').fill('10');
  await drawer.getByLabel('Why are you making this trade?').fill('Ford sells the most trucks in America.');
  await drawer.getByRole('button', { name: 'Review buy order' }).click();
  await drawer.getByText(/You are buying 10 shares of Ford/).waitFor();
  await axe(sp, 'trade ticket');
  await sp.screenshot({ path: `${out}/student-ticket.png` });
  await drawer.getByRole('button', { name: 'Place buy order' }).click();
  await toastSays(sp, /Bought 10 shares of Ford/);
  await sp.getByRole('tab', { name: 'My desk' }).click();
  await sp.locator('.sym', { hasText: /^F$/ }).first().waitFor();
  await sp.getByText(/If everything you own fell 20 percent/).waitFor();

  step = 'reason is required';
  await sp.getByRole('tab', { name: 'Market' }).click();
  await sp.getByLabel('Search companies').fill('');
  await sp.getByRole('button', { name: /^Apple,/ }).click();
  await drawer.getByLabel('Shares to buy').fill('1');
  await drawer.getByRole('button', { name: 'Review buy order' }).click();
  await drawer.getByRole('button', { name: 'Place buy order' }).click();
  await drawer.getByRole('alert').filter({ hasText: /why you are making this trade/ }).waitFor();

  step = 'limit order waits and is canceled';
  await drawer.getByRole('button', { name: 'Limit', exact: true }).click();
  await drawer.getByLabel('Limit price').fill('1');
  await drawer.getByLabel('Why are you making this trade?').fill('I want Apple only if it gets very cheap.');
  await drawer.getByRole('button', { name: 'Review buy order' }).click();
  await drawer.getByText(/only if the price drops to \$1\.00/).waitFor();
  await drawer.getByRole('button', { name: 'Place buy order' }).click();
  await toastSays(sp, /waiting in your orders/);
  await sp.getByRole('tab', { name: 'Orders' }).click();
  await sp.getByText('Waiting to fill').waitFor();
  await sp.getByRole('button', { name: 'Cancel' }).first().click();
  await toastSays(sp, /Order canceled/);

  step = 'position limit and big bet warnings';
  await sp.getByRole('tab', { name: 'Market' }).click();
  await sp.getByRole('button', { name: /^Microsoft,/ }).click();
  await drawer.getByRole('button', { name: 'Dollars' }).click();
  await drawer.getByLabel('Dollars to buy').fill('4500');
  await drawer.getByLabel('Why are you making this trade?').fill('Microsoft sells cloud computing to most big companies.');
  await drawer.getByRole('button', { name: 'Review buy order' }).click();
  await drawer.getByText(/This one trade is \d+ percent of your whole account/).waitFor();
  await drawer.getByLabel('Dollars to buy').fill('7000');
  await drawer.getByRole('button', { name: 'Review buy order' }).click();
  await drawer.getByRole('alert').filter({ hasText: /limits any one holding to 50%/ }).waitFor();
  await drawer.getByRole('button', { name: 'Close' }).click();

  step = 'student buys bitcoin';
  await sp.getByRole('button', { name: 'Crypto', exact: true }).click();
  await sp.getByRole('button', { name: /^Bitcoin,/ }).click();
  await drawer.getByLabel('Dollars to buy').fill('100');
  await drawer.getByLabel('Why are you making this trade?').fill('I want to see how much Bitcoin moves in a week.');
  await drawer.getByRole('button', { name: 'Review buy order' }).click();
  await drawer.getByText(/risen or fallen more than 10 percent/).waitFor();
  await drawer.getByRole('button', { name: 'Place buy order' }).click();
  await toastSays(sp, /Bought .* of Bitcoin/);

  step = 'student sells part of Ford';
  await sp.getByRole('button', { name: 'All', exact: true }).click();
  await sp.getByLabel('Search companies').fill('ford');
  await sp.getByRole('button', { name: /^Ford,/ }).click();
  await drawer.locator('.seg.side').getByRole('button', { name: 'Sell' }).click();
  await drawer.getByLabel('Shares to sell').fill('4');
  await drawer.getByLabel('Why are you making this trade?').fill('Taking some money off the table before earnings.');
  await drawer.getByRole('button', { name: 'Review sell order' }).click();
  await drawer.getByText(/You would still own 6 shares/).waitFor();
  await drawer.getByRole('button', { name: 'Place sell order' }).click();
  await toastSays(sp, /Sold 4 shares of Ford/);

  step = 'closed market queues an order';
  clock = Date.parse('2026-12-19T17:00:00Z'); // Saturday. The jump ends the old session.
  await sp.reload();
  await sp.getByText(/You were signed out/).waitFor();
  await studentLogin(sp, '111111');
  await sp.getByRole('tab', { name: 'Market' }).click();
  await sp.getByLabel('Search companies').fill('ford');
  await sp.getByRole('button', { name: /^Ford,/ }).click();
  await drawer.getByLabel('Shares to buy').fill('2');
  await drawer.getByLabel('Why are you making this trade?').fill('Buying a little more Ford for next week.');
  await drawer.getByRole('button', { name: 'Review buy order' }).click();
  await drawer.getByText(/The stock market is closed right now/).waitFor();
  await drawer.getByRole('button', { name: 'Place buy order' }).click();
  await toastSays(sp, /waiting in your orders/);
  clock = Date.parse('2026-12-21T14:31:00Z'); // Monday 9:31 AM Eastern
  await tick();
  await sp.reload();
  await studentLogin(sp, '111111');
  await sp.getByRole('tab', { name: 'Orders' }).click();
  await sp.locator('tr', { hasText: 'Buying a little more Ford' }).getByText('$').first().waitFor();
  assert.equal(await sp.getByText('Waiting to fill').count(), 0);

  step = 'standings and handbook';
  await sp.getByRole('tab', { name: 'Standings' }).click();
  await sp.getByText('Ada L. (you)').waitFor();
  await sp.getByRole('tab', { name: 'Learn' }).click();
  await sp.getByRole('heading', { name: /./ }).first().waitFor();
  await axe(sp, 'learn');
  await sp.getByRole('button', { name: 'Words to know' }).click();
  await sp.getByText('Dividend').first().waitFor();

  step = 'phone width';
  await sp.setViewportSize({ width: 390, height: 844 });
  for (const tab of ['My desk', 'Market', 'Orders', 'Standings', 'Learn']) {
    await sp.getByRole('tab', { name: tab }).click();
    await sp.waitForTimeout(150);
    await noSideScroll(sp, `student ${tab} at 390`);
  }
  await sp.setViewportSize({ width: 1440, height: 900 });
  await sp.getByRole('tab', { name: 'My desk' }).click();

  // ------------------------------------------------- teacher controls --
  step = 'teacher pauses trading';
  await tp.reload();
  await tp.getByRole('button', { name: 'Pause trading' }).click();
  await toastSays(tp, /Trading is paused/);
  await sp.reload();
  await sp.getByText('Your teacher has paused trading').first().waitFor();
  await tp.getByRole('button', { name: 'Turn trading back on' }).click();
  await toastSays(tp, /back on/);

  step = 'teacher reads a student account';
  await tp.locator('tr', { hasText: 'Ada Lovelace' }).click();
  const tdrawer = tp.locator('.drawer');
  await tdrawer.getByText('Ford sells the most trucks in America.').waitFor();
  await axe(tp, 'student drawer');
  await tdrawer.getByLabel('Amount in dollars').fill('500');
  await tdrawer.getByLabel('Note').fill('Bonus for the earnings report');
  await tdrawer.getByRole('button', { name: 'Apply' }).click();
  await toastSays(tp, /Cash changed/);
  await tdrawer.getByText('Bonus for the earnings report').waitFor();

  step = 'teacher makes a new PIN and the student is signed out';
  await tdrawer.getByRole('button', { name: 'Make a new PIN' }).click();
  await toastSays(tp, /New PIN made/);
  const newPin = await tdrawer.getByLabel('PIN').inputValue();
  assert.notEqual(newPin, '111111');
  await sp.getByRole('tab', { name: 'Orders' }).click();
  await sp.getByRole('button', { name: 'Sign in' }).waitFor({ timeout: 25000 });
  await tdrawer.getByRole('button', { name: 'Close' }).click();

  step = 'teacher changes settings';
  await tp.getByRole('button', { name: 'Settings' }).click();
  await tdrawer.getByText(/Locked because students have already traded/).waitFor();
  await tdrawer.getByLabel('Class standings').selectOption('anonymous');
  await tdrawer.getByRole('button', { name: 'Save settings' }).click();
  await toastSays(tp, /Settings saved/);

  step = 'student sees anonymous standings and Not me works';
  await studentLogin(sp, newPin);
  await sp.getByRole('tab', { name: 'Standings' }).click();
  await sp.getByText('Trader 1').or(sp.getByText('Trader 2')).first().waitFor();
  assert.equal(await sp.getByText('Grace H.').count(), 0);
  await sp.getByRole('button', { name: 'Sign out' }).click();
  await sp.getByLabel('Class code').fill(code);
  await sp.getByLabel('Your PIN').fill(alanPin);
  await sp.getByRole('button', { name: 'Sign in' }).click();
  await sp.getByRole('button', { name: 'Not me' }).click();
  await sp.getByRole('button', { name: 'Sign in' }).waitFor();

  step = 'teacher adds a student, projector, cards and downloads';
  await tp.getByRole('button', { name: 'Add students' }).click();
  await tp.locator('.modal').getByLabel('Names').fill('Katherine Johnson');
  await tp.locator('.modal').getByRole('button', { name: 'Add' }).click();
  await tp.locator('.modal').getByText(/Added 1 student: Katherine Johnson/).waitFor();
  await tp.locator('.modal').getByRole('button', { name: 'Done' }).click();
  const [download] = await Promise.all([tp.waitForEvent('download'), tp.getByRole('button', { name: 'Download trades' }).click()]);
  const csv = await readFile(await download.path(), 'utf8');
  assert.match(csv, /^Placed,Student,Symbol/);
  assert.match(csv, /Ford sells the most trucks in America\./);
  const [download2] = await Promise.all([tp.waitForEvent('download'), tp.getByRole('button', { name: 'Download standings' }).click()]);
  assert.match(await readFile(await download2.path(), 'utf8'), /Katherine Johnson/);
  await tp.getByRole('link', { name: 'Projector view' }).click();
  await tp.locator('.board .join').getByText(code).waitFor();
  await axe(tp, 'projector view');
  await tp.screenshot({ path: `${out}/projector.png` });
  await tp.getByRole('link', { name: 'Back to class' }).click();
  await tp.getByRole('link', { name: 'Print login cards' }).click();
  await tp.locator('.print-card').first().waitFor();
  assert.equal(await tp.locator('.print-card').count(), 4);
  await tp.locator('.print-card', { hasText: 'Alan Turing' }).getByText(alanPin).waitFor();
  await tp.getByRole('link', { name: 'Back to class' }).click();

  step = 'idle sign out';
  const ictx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const ip = await ictx.newPage();
  watch(ip, 'idle student');
  await ip.clock.install();
  await ip.goto(`${origin}/market/?code=${code}`);
  await ip.getByLabel('Your PIN').fill('222222');
  await ip.getByRole('button', { name: 'Sign in' }).click();
  await ip.getByRole('button', { name: 'Yes, that is me' }).click();
  await ip.getByRole('tab', { name: 'My desk' }).waitFor();
  await ip.clock.fastForward('21:00');
  await ip.getByText(/signed out after 20 minutes/).waitFor();
  await ictx.close();

  step = 'teacher ends and deletes the class';
  await tp.getByRole('button', { name: 'Reset or end' }).click();
  await tp.locator('.modal').getByRole('button', { name: 'End the class' }).click();
  await toastSays(tp, /Class ended/);
  await tp.getByText(/This class has ended/).waitFor();
  await tp.setViewportSize({ width: 390, height: 844 });
  await noSideScroll(tp, 'teacher class page at 390');
  await tp.setViewportSize({ width: 1440, height: 900 });
  await tp.getByRole('button', { name: 'Reset or end' }).click();
  await tp.locator('.modal').getByLabel(/Type the join code/).fill(code);
  await tp.locator('.modal').getByRole('button', { name: 'Delete class' }).click();
  await toastSays(tp, /Class deleted/);
  await tp.getByRole('link', { name: 'Make your first class' }).waitFor();

  assert.deepEqual(errors, [], 'page errors');
  console.log('Opening Bell browser journeys passed.');
} catch (error) {
  console.error(`Failed at: ${step}`);
  if (errors.length) console.error(errors.join('\n'));
  for (const ctx of browser.contexts()) for (const p of ctx.pages()) await p.screenshot({ path: `${out}/failure-${ctx.pages().indexOf(p)}-${Date.now()}.png`, fullPage: true }).catch(() => {});
  throw error;
} finally {
  await browser.close();
  await market.close();
}
