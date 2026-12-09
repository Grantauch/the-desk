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
await mkdir('browser-results', {recursive:true});
await test('19 local archive images decode; 25 responses; no duplicate IDs', async()=>{
 const cb=await chromebook(world()); const page=await cb.open(HUB);
 await page.evaluate(async()=>{const images=[...document.querySelectorAll('.photo img')];if(images.length!==19)throw Error('plate count '+images.length);images.forEach(i=>i.loading='eager');await Promise.all(images.map(i=>i.decode()));});
 assert.equal(await page.locator('[data-answer]').count(),25);
 assert.equal(await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(x=>x.id);return ids.length-new Set(ids).size}),0);
 for(const width of [320,390,768,1366,1440,1920]){
  await page.setViewportSize({width,height:900});await page.evaluate(()=>window.scrollTo(0,0));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
  if([390,1440].includes(width))await page.screenshot({path:'browser-results/cover-'+width+'.png'});
 }
 await page.setViewportSize({width:1440,height:900});await page.locator('#ordinary').scrollIntoViewIfNeeded();await page.screenshot({path:'browser-results/chapter.png'});
 await page.locator('#munich').scrollIntoViewIfNeeded();await page.screenshot({path:'browser-results/munich.png'});
 const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
 console.log('AXE',JSON.stringify(axe.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))));
 assert.equal(axe.violations.length,0);
 await cb.context.close();
});
await test('interactive controls, classification, vocab, gallery and toolbar',async()=>{
 const cb=await chromebook(world());const page=await cb.open(HUB);
 for(const attr of ['info','compare','border','seat','optic','route','path','diplomacy']){
  const buttons=page.locator('[data-'+attr+']'); for(let i=0;i<await buttons.count();i++){const b=buttons.nth(i);await b.click();assert.equal(await b.getAttribute('aria-pressed'),'true');}
 }
 for(const [i,v] of ['Documented','Speculation','Reasoned inference','Documented'].entries())await page.locator('#evidence'+i).selectOption(v);
 await page.locator('#check-evidence').click();assert.match(await page.locator('#evidence-out').textContent(),/1: Correct · 2: Correct · 3: Correct · 4: Correct/);
 for(const f of await page.locator('[data-correct]').all())await f.fill(await f.getAttribute('data-correct'));
 await page.locator('#vocab-check').click();assert.match(await page.locator('#vocab-out').textContent(),/5 of 5/);
 await page.locator('.photo button').first().click();await page.locator('#zoom-img').evaluate(i=>i.decode());await page.locator('#plate-zoom').click();assert.equal(await page.locator('#plate-zoom').getAttribute('aria-pressed'),'true');await page.keyboard.press('ArrowRight');assert.match(await page.locator('#plate-counter').textContent(),/02 \/ 19/);await page.keyboard.press('Escape');
 for(const [button,dialog] of [['menu','contents'],['notes-btn','notes-dialog'],['glossary-btn','glossary']]){await page.locator('#'+button).click();assert.equal(await page.locator('#'+dialog).evaluate(d=>d.open),true);await page.keyboard.press('Escape');}
 assert.deepEqual(page.deskErrors,[]);await cb.context.close();
});
await test('actual 1938 lesson saves and recovers all 25 fields, submits under correct assignment ID',async()=>{
 const s=world();const cb=await chromebook(s);const page=await cb.open(HUB);
 const resume=page.locator('#desk-save-resume');
 await resume.locator('input[type=password]').fill(s.pin(PEOPLE.ada));await resume.getByRole('button',{name:'Load My Work'}).click();
 await page.waitForFunction(()=>document.querySelector('#desk-save-resume').getAttribute('data-signed-in')==='true');
 const ids=await page.locator('[data-answer]').evaluateAll(a=>a.map(e=>e.id));
 for(const id of ids){const f=page.locator('#'+id);if(id==='notes')await page.locator('#notes-btn').click();await f.fill('QA_FIELD_'+id);if(id==='notes')await page.keyboard.press('Escape');}
 await resume.getByRole('button',{name:'Save now',exact:true}).click();
 await waitFor(()=>s.rows('Progress').some(r=>String(r.Answers).includes('QA_FIELD_notes')));
 const home=await chromebook(s);const recovered=await home.open(HUB);const rr=recovered.locator('#desk-save-resume');
 await rr.locator('input[type=password]').fill(s.pin(PEOPLE.ada));await rr.getByRole('button',{name:'Load My Work'}).click();
 await waitFor(async()=>await recovered.locator('#memo').inputValue()==='QA_FIELD_memo');
 for(const id of ids)assert.equal(await recovered.locator('#'+id).inputValue(),'QA_FIELD_'+id,id);
 const status=await turnIn(recovered,s.pin(PEOPLE.ada));assert.match(status,/Turned in/);
 const row=s.rows('Turn Ins').at(-1);assert.equal(row.Hub,'ush9-1938-the-storm-gathers');
 for(const id of ids)assert.ok(String(row.Answers).includes('QA_FIELD_'+id),id);
 console.log('RECEIPT',status,'fields',ids.length,'hub',row.Hub);
 await cb.context.close();await home.context.close();
});

await test('wrong PIN rejected, answers preserved and no submission', async()=>{
 const s=world(), cb=await chromebook(s), page=await cb.open(HUB);
 await page.locator('#memo').fill('QA unsent work');
 const wrong=s.pin(PEOPLE.ada)==='123456'?'654321':'123456';
 assert.match(await turnIn(page,wrong),/did not match/);
 assert.equal(s.rows('Turn Ins').length,0);assert.equal(await page.locator('#memo').inputValue(),'QA unsent work');
 await cb.context.close();
});
await test('interrupted connection preserves work and retry lands once',async()=>{
 const s=world(),cb=await chromebook(s),page=await cb.open(HUB);
 await page.locator('#memo').fill('QA offline answer');
 cb.net.down=true;assert.match(await turnIn(page,s.pin(PEOPLE.grace)),/go through/);
 assert.equal(await page.locator('#memo').inputValue(),'QA offline answer');assert.equal(s.rows('Turn Ins').length,0);
 cb.net.down=false;assert.match(await turnIn(page,s.pin(PEOPLE.grace)),/Turned in, Grace/);assert.equal(s.rows('Turn Ins').length,1);
 await cb.context.close();
});
await test('shared browser next tab does not inherit previous student work',async()=>{
 const cb=await chromebook(world()),first=await cb.open(HUB);
 await first.locator('#memo').fill('Private draft QA');await first.waitForTimeout(800);await first.close();
 const next=await cb.open(HUB);assert.equal(await next.locator('#memo').inputValue(),'');await cb.context.close();
});
await test('archive comparison, mobile accessibility, reduced motion and no page exceptions',async()=>{
 const cb=await chromebook(world()),page=await cb.open(HUB),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.evaluate(async()=>{const imgs=[...document.querySelectorAll('.photo img')];imgs.forEach(i=>i.loading='eager');await Promise.all(imgs.map(i=>i.decode()))});
 for(const w of [320,390,768,1366]){
  await page.setViewportSize({width:w,height:900});
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  assert.deepEqual(result.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),[]);
 }
 await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior),'auto');
 await page.setViewportSize({width:1440,height:1000});await page.locator('.munich-documentary').scrollIntoViewIfNeeded();await page.screenshot({path:'browser-results/munich-archive-v06.png'});await page.locator('#photo-storefront').scrollIntoViewIfNeeded();await page.screenshot({path:'browser-results/storefront-v06.png'});assert.deepEqual(errors,[]);
 await cb.context.close();
});
await browser.close();await new Promise(r=>server.close(r));console.log('TOTAL',passed,'passed',failures,'failed');process.exitCode=failures?1:0;
