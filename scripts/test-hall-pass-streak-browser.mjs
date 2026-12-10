/**
 * Real-browser check of the Daily Check-In streak hearth: the real Index.html
 * talks to the real Code.gs through the fake Apps Script runtime. Builds a
 * nine-day streak, checks in on day ten (level up to blaze), and checks the
 * held view for a late sign-in. Synthetic students only; nothing leaves the
 * machine.
 */
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const require = createRequire(import.meta.url);
const { classroom, PEOPLE } = require('./lib/hall-pass-fixtures.cjs');
const root = new URL('../', import.meta.url);
const source = await readFile(new URL('apps-script/hall-pass/Index.html', root), 'utf8');
const out = new URL('../browser-results/hall-pass-streak/', import.meta.url);
await mkdir(out, { recursive: true });
const shot = (name) => fileURLToPath(new URL(name, out));
const browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}), args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });

const HISTORY = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'];

async function open(c, width, reducedMotion) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.exposeFunction('__gas', async ({ name, args }) => { c.harness.newRequest(); return JSON.parse(JSON.stringify(c.harness.call(name, ...args))); });
  await page.addInitScript(() => {
    function runner(success, failure) {
      return new Proxy({}, { get(_, name) {
        if (name === 'withSuccessHandler') return (cb) => runner(cb, failure);
        if (name === 'withFailureHandler') return (cb) => runner(success, cb);
        return (...args) => window.__gas({ name, args }).then(success).catch((e) => failure?.({ message: e.message }));
      } });
    }
    window.google = { script: { get run() { return runner(); } } };
  });
  await context.route('**/*', (route) => route.fulfill({ body: source.replace('<?!= JSON.stringify(appMode) ?>', '"checkin"').replace('<?= siteBrand ?>', 'desk'), contentType: 'text/html' }));
  await page.goto('https://hall-checkin.test/');
  await page.locator('#pin').waitFor();
  return { context, page, errors };
}

async function signIn(page, pin, visitOnly = false) {
  await page.locator('#pin').fill(pin);
  await page.locator(visitOnly ? '#visit-checkling' : '#pin-form button[type=submit]').click();
  try { await page.locator('.hearth').waitFor({ timeout: 8000 }); }
  catch (error) { await page.screenshot({ path: shot('debug-signin.png'), fullPage: true }); console.log(await page.locator('body').innerText()); throw error; }
}

try {
  for (const width of [360, 1366]) {
    const c = classroom({ now: new Date('2026-11-30T12:31:00Z') });
    HISTORY.forEach((day) => { c.harness.clock.set(new Date(`${day}T12:31:00Z`)); c.checkIn(PEOPLE.ada, 'Period 1'); });
    // 7:20 AM: class has not started. A Checkling visit shows the streak without recording attendance.
    c.harness.clock.set(new Date('2026-12-11T12:20:00Z'));
    c.harness.signOut();
    const { context, page, errors } = await open(c, width, 'no-preference');

    await signIn(page, c.pin(PEOPLE.ada), true);
    assert.equal(await page.locator('.hearth-number').innerText(), '9');
    assert.equal(await page.locator('.hearth').getAttribute('data-tier'), '2', 'nine days reads as flame');
    assert.match(await page.locator('.hearth-copy').innerText(), /keep it going/i);
    assert.equal(await page.locator('.hearth-shield.is-ready').count(), 1, 'day five earned a shield');
    assert.equal(await page.locator('.hearth-day.is-c').count(), 9);
    assert.equal(await page.locator('.hearth-banner').count(), 0, 'no celebration without a check-in');
    await page.screenshot({ path: shot(`before-${width}.png`), fullPage: true });

    // 7:31 AM: class is meeting. Entering the PIN records today's check-in.
    c.harness.clock.set(new Date('2026-12-11T12:31:00Z'));
    await page.reload();
    await page.locator('#pin').waitFor();
    await page.locator('#pin').fill(c.pin(PEOPLE.ada));
    await page.locator('#pin-form button[type=submit]').click();
    await page.locator('.hearth-banner').waitFor();
    assert.equal(await page.locator('.hearth-banner').innerText(), 'LEVEL UP · BLAZE');
    assert.ok(await page.locator('.hearth-spark').count() >= 20, 'the sign-in throws sparks');
    await page.waitForTimeout(250);
    await page.screenshot({ path: shot(`celebrate-${width}.png`), fullPage: true });
    await page.waitForTimeout(1600);
    assert.equal(await page.locator('.hearth-number').innerText(), '10');
    assert.equal(await page.locator('.hearth').getAttribute('data-tier'), '3');
    assert.equal(await page.locator('.hearth-spark').count(), 0, 'sparks clean themselves up');
    assert.equal(await page.locator('.hearth-shield.is-ready').count(), 2, 'day ten earned the second shield');
    assert.match(await page.locator('.hearth-copy').innerText(), /locked in/i);
    assert.ok(await page.locator('html').evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'no horizontal overflow');
    await page.screenshot({ path: shot(`after-${width}.png`), fullPage: true });
    assert.equal(c.checkIns().filter((row) => String(row.Date) === '2026-12-11').length, 1);
    assert.deepEqual(errors, []);
    await context.close();
  }

  // Reduced motion: same facts, no sparks.
  {
    const c = classroom({ now: new Date('2026-12-10T12:31:00Z') });
    c.checkIn(PEOPLE.ada, 'Period 1');
    c.harness.clock.set(new Date('2026-12-11T12:31:00Z'));
    c.harness.signOut();
    const { context, page, errors } = await open(c, 1366, 'reduce');
    await signIn(page, c.pin(PEOPLE.ada));
    await page.locator('.hearth-copy', { hasText: 'locked in' }).waitFor();
    assert.equal(await page.locator('.hearth-number').innerText(), '2');
    assert.equal(await page.locator('.hearth-spark').count(), 0);
    assert.deepEqual(errors, []);
    await context.close();
  }

  // A late sign-in shows the streak as held, never broken.
  {
    const c = classroom({ now: new Date('2026-12-08T12:31:00Z') });
    for (const day of ['2026-12-08', '2026-12-09', '2026-12-10']) { c.harness.clock.set(new Date(`${day}T12:31:00Z`)); c.checkIn(PEOPLE.ada, 'Period 1'); }
    c.harness.clock.set(new Date('2026-12-11T12:31:00Z'));
    c.checkIn(PEOPLE.alan, 'Period 1');
    c.harness.clock.set(new Date('2026-12-11T12:50:00Z'));
    c.harness.signOut();
    const { context, page, errors } = await open(c, 1366, 'no-preference');
    await signIn(page, c.pin(PEOPLE.ada));
    await page.locator('.hearth-copy', { hasText: 'never break your streak' }).waitFor();
    assert.equal(await page.locator('.hearth-number').innerText(), '3');
    await page.screenshot({ path: shot('late-held-1366.png'), fullPage: true });
    assert.deepEqual(errors, []);
    await context.close();
  }

  // Every level renders: a long-streak gallery for review.
  {
    const c = classroom({ now: new Date('2026-12-11T12:31:00Z') });
    c.harness.signOut();
    const { context, page, errors } = await open(c, 1100, 'no-preference');
    await signIn(page, c.pin(PEOPLE.ada));
    const levels = [0, 3, 7, 15, 25, 40, 66, 120];
    await page.evaluate((list) => {
      const holder = document.createElement('div');
      holder.id = 'gallery';
      holder.style.cssText = 'display:grid;gap:14px;padding:14px;background:#f5f6fb';
      holder.innerHTML = list.map((days) => window.__hearthPreview({ current: days, best: days, shields: Math.min(2, Math.floor(days / 5)), shieldMax: 2, shieldEvery: 5, nextShieldIn: 5 - (days % 5), checkedInToday: true,
        trail: Array.from({ length: 10 }, (_, i) => ({ d: '2026-12-0' + (i % 9 + 1), s: i === 3 ? 'O' : i === 6 ? 'S' : 'C' })) })).join('');
      document.body.prepend(holder);
    }, levels);
    assert.equal(await page.locator('#gallery .hearth').count(), levels.length);
    await page.locator('#gallery').screenshot({ path: shot('levels-gallery.png') });
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('PASS: streak hearth in a real browser at 360 and 1366: nine-day flame, day-ten level up with sparks and banner, count-up, shields, trail, reduced motion, late sign-in held, every level renders.');
} finally {
  await browser.close();
}
