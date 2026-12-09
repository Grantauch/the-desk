/**
 * the desk · desk-save.js browser suite.
 *
 * Opens the real hub pages from public/ in Chromium and drives them the way a
 * class would: typing, refreshing, sharing a Chromebook, losing WiFi, turning
 * in at the bell. Network calls to Turn In are answered by the real
 * apps-script/turn-in/Code.gs running in the fake Apps Script runtime, with
 * a roster of invented students. Nothing contacts Google.
 *
 *   node scripts/test-desk-save-browser.mjs            full run
 *   node scripts/test-desk-save-browser.mjs --labels   also print every question label
 */

import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, readdir, stat, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const require = createRequire(import.meta.url);
const { world, crowd, PEOPLE } = require('./lib/turn-in-harness.cjs');

const ROOT = fileURLToPath(new URL('../public/', import.meta.url));
const ENDPOINT = 'https://turnin.test/exec';
const SHOW_LABELS = process.argv.includes('--labels');

/* ---------------------------------------------------------- static server -- */

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) throw new Error('outside');
    const info = await stat(file);
    if (!info.isFile()) throw new Error('not a file');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
// A hosted run verifies the published HTML/runtime with isolated invented accounts.
// Real student service calls remain intercepted by the same harness below.
const BASE = (process.env.DESK_SAVE_ORIGIN || `http://127.0.0.1:${server.address().port}`).replace(/\/$/, '');

/* ------------------------------------------------------------- the rig -- */

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
let failures = 0;
let passed = 0;

async function test(name, fn) {
  if (process.env.DESK_SAVE_TEST_FILTER && !name.includes(process.env.DESK_SAVE_TEST_FILTER)) return;
  try {
    await fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`  ✗ ${name}`);
    String(error && error.stack || error).split('\n').slice(0, 8).forEach((line) => console.log(`      ${line}`));
  }
}

/**
 * A Chromebook: one browser context. `server` is the fake Turn In web app,
 * shared between Chromebooks in a test the way the real one is.
 */
async function chromebook(server, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  // The PIN gate is off unless a test turns it on, so the older tests can keep
  // driving the tab-only and optional sign in paths that still exist behind it.
  const hooks = { endpoint: options.endpoint === false ? '' : ENDPOINT, debounceMs: 300, snapshotMs: 300, gate: false, ...(options.hooks || {}) };
  await context.addInitScript((h) => { window.__deskSaveTest = h; }, hooks);
  const net = { down: false, flaky: 0, calls: [], delayMs: options.delayMs || 0, legacySignIn: false, signInGate: null };
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === new URL(BASE).origin) return route.continue();
    if (url.hostname === 'turnin.test') {
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors() });
      const body = route.request().postData() || '{}';
      const { action } = JSON.parse(body);
      net.calls.push(action);
      if (action === 'signin' && net.signInGate) {
        await net.signInGate;
        return;
      }
      if (net.delayMs) await new Promise((r) => setTimeout(r, Math.random() * net.delayMs));
      if (net.down) return route.abort('internetdisconnected');
      if (net.flaky && Math.random() < net.flaky) {
        // Half the flaky failures happen after the server already wrote the row.
        if (Math.random() < 0.5) server.post(body);
        return route.abort('connectionreset');
      }
      const out = server.post(body);
      if (net.legacySignIn && JSON.parse(body).action === 'signin') delete out.supportId;
      return route.fulfill({ status: 200, headers: { ...cors(), 'content-type': 'application/json' }, body: JSON.stringify(out) });
    }
    return route.abort('blockedbyclient');
  });
  return { context, net, open: (hub) => openHub(context, hub) };
}

function cors() {
  return { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' };
}

async function openHub(context, hub, page) {
  page = page || await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => { if (String(error.stack || '').includes('desk-save')) errors.push(error); });
  await page.goto(`${BASE}/${hub}`, { waitUntil: 'load' });
  try {
    await page.waitForFunction(() => window.__deskSave && window.__deskSave.ready, null, { timeout: 10000 });
  } catch (error) { throw new Error(`${hub}: shared work runtime did not start (${errors.map(e => e.message).join('; ')})`, { cause: error }); }
  page.deskErrors = errors;
  return page;
}

const panel = (page) => page.locator('#desk-save-panel');
const chip = (page) => page.locator('#desk-save-chip');

async function typeInto(page, selector, text) {
  const box = page.locator(selector).first();
  await box.scrollIntoViewIfNeeded();
  await box.click();
  await box.fill('');
  await page.keyboard.type(text, { delay: 2 });
}

async function turnIn(page, pin) {
  await panel(page).locator('input[type="password"]').fill(pin);
  await panel(page).getByRole('button', { name: 'Turn In' }).click();
  await page.waitForFunction(() => {
    const status = document.querySelector('#desk-save-panel').shadowRoot.querySelector('.status');
    return status && status.textContent.trim().length > 0;
  }, null, { timeout: 30000 });
  return (await panel(page).locator('.status').textContent()).trim();
}

async function waitFor(fn, timeout = 8000) {
  const start = Date.now();
  for (;;) {
    if (await fn()) return;
    if (Date.now() - start > timeout) throw new Error('timed out waiting');
    await new Promise((r) => setTimeout(r, 100));
  }
}


const HUB='storyhub/curriculum-redo/1938-the-storm-gathers/index.html';
const gate=(page)=>page.locator('#desk-save-gate');
async function passGate(page,pin){
 await gate(page).locator('input[type="password"]').fill(pin);
 await gate(page).getByRole('button',{name:'Start',exact:true}).click();
 await gate(page).getByRole('button',{name:'Yes, that is me'}).waitFor({timeout:12000});
 await gate(page).getByRole('button',{name:'Yes, that is me'}).click();
 await waitFor(()=>page.evaluate(()=>!window.__deskSave.gate()));
}
await test('PIN-first entry and synthetic identity confirmation on actual served runtime',async()=>{
 const s=world(),cb=await chromebook(s,{hooks:{gate:true}});try{
 const page=await cb.open(HUB);
 assert.equal(await page.evaluate(()=>window.__deskSave.mode),'assignment');
 assert.equal(await page.evaluate(()=>window.__deskSave.gate()),true);
 assert.deepEqual(cb.net.calls,[]);
 await passGate(page,s.pin(PEOPLE.ada));
 assert.equal(await page.locator('#desk-save-resume').getAttribute('data-signed-in'),'true');
 await page.locator('#memo').fill('Gate QA recovery answer');

 await waitFor(()=>s.rows('Progress').some(r=>String(r.Answers).includes('Gate QA recovery answer')),20000);
 const home=await chromebook(s,{hooks:{gate:true}});try{
 const recovered=await home.open(HUB);await passGate(recovered,s.pin(PEOPLE.ada));
 await waitFor(async()=>await recovered.locator('#memo').inputValue()==='Gate QA recovery answer');
 }finally{await home.context.close();}
 }finally{await cb.context.close();}
});
await test('offline recovery, export, and keyboard navigation without GrantDesk',async()=>{
 const ctx=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});try{
 await ctx.route('**/*',r=>r.request().url().endsWith('/desk-save.js')?r.abort('blockedbyclient'):new URL(r.request().url()).origin===new URL(BASE).origin?r.continue():r.abort('blockedbyclient'));
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(BASE+'/'+HUB,{waitUntil:'load'});
 await page.locator('#memo').fill('Offline QA draft');
 const dlPromise=page.waitForEvent('download');await page.locator('#backup').click();const dl=await dlPromise;
 const path=await dl.path();assert.ok(path);
 await page.locator('#memo').fill('');
 await page.locator('#draft-file').setInputFiles(path);
 await waitFor(async()=>await page.locator('#memo').inputValue()==='Offline QA draft');
 await page.locator('#menu').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('#contents').evaluate(d=>d.open),true);await page.keyboard.press('Escape');assert.equal(await page.locator('#contents').evaluate(d=>d.open),false);
 await page.locator('#text-size').click();assert.equal(await page.locator('html').evaluate(e=>e.classList.contains('large')),true);
 assert.deepEqual(errors,[]);
 }finally{await ctx.close();}
});
await browser.close();await new Promise(r=>server.close(r));console.log('TOTAL',passed,'passed',failures,'failed');process.exitCode=failures?1:0;
