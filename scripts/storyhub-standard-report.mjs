// StoryHub standard report: checks every catalogued StoryHub page against the six
// requirements every hub is moving toward (Dec 17 2026 standardization plan).
//
//   npm run storyhub:standard                 summary and one line per hub that misses something
//   npm run storyhub:standard -- --hub <slug> every check for one hub
//   npm run storyhub:standard -- --json       machine-readable results
//   npm run storyhub:standard -- --strict     exit 1 if any hub misses a requirement
//
// It only reads files. It is a report for now, so it is not part of `verify`; switch
// --strict on in CI once every hub meets the standard.
//
// The six requirements:
//   1. length      about one 55 minute period: 40 to 70 minutes by the storyhub-class-periods.ts formula
//                  (visible words / 150 + 4 per written answer, 2 per short "mini" box, + 10). Aim for 45 to 65.
//   2. standalone  not a "part one" / "part two" of a set, by catalog title and page title
//   3. canvas      HTML-in-Canvas (living-canvas.js, data-living, or its own layoutsubtree code)
//   4. standard    a learning standard named on the page: a Michigan USHG code
//                  (F1.1 to 9.3.1) or a Common Core RH.9-10 code
//   5. turn-in     loads desk-save.js and has at least five written answers
//   6. context     the Who / What / When / Where bar (context-bar.js with data-who sections,
//                  or its own data-k="who" or .cast data-w="who" bar)
import fs from 'node:fs';
import path from 'node:path';
import { storyHubs } from '../src/data/storyhubs.ts';

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const asJson = args.includes('--json');
const only = args.includes('--hub') ? args[args.indexOf('--hub') + 1] : null;
const pub = path.join(process.cwd(), 'public');

function pagePath(href) {
  if (!href.startsWith('/')) return null;
  let p = path.join(pub, href);
  if (!href.endsWith('.html')) p = path.join(p, 'index.html');
  return fs.existsSync(p) ? p : null;
}

function ownScripts(html) {
  let out = '';
  for (const m of html.matchAll(/<script[^>]+src="(\/[^"]+\.js)"/g)) {
    if (/desk-save\.js|living-canvas\.js|context-bar\.js/.test(m[1])) continue;
    const p = path.join(pub, m[1]);
    if (fs.existsSync(p)) out += fs.readFileSync(p, 'utf8');
  }
  return out;
}

function words(html) {
  const t = html
    .replace(/<(script|style|svg|noscript)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ');
  return (t.match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).length;
}

const STANDARD = /\b(?:Michigan[^<"]{0,24}?(?:F[1-3]\.[1-3]|[6-9]\.[1-3]\.[1-5])|(?:RH|W)\.9-10\.\d{1,2})\b/i;
const PART = /\bpart[\s-]*(one|two|three|1|2|3|ii|iii)\b/i;

const results = [];
for (const hub of storyHubs) {
  if (only && hub.slug !== only) continue;
  const file = pagePath(hub.href);
  const r = { slug: hub.slug, title: hub.title, href: hub.href, checked: !!file, fails: [] };
  if (!file) {
    r.note = 'page not in public/ (built by Astro); check it by hand';
    results.push(r);
    continue;
  }
  let html = fs.readFileSync(file, 'utf8');
  // A loader page fetches its text from part files, so judge the assembled page.
  const loader = html.match(/base='(\/hubs\/[^']+\/)';const files=\[([^\]]*)\]/);
  if (loader) {
    const names = [...loader[2].matchAll(/'([^']+)'/g)].map(m => m[1]);
    html += names.map(n => { const f = path.join(pub, loader[1], n); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; }).join('');
  }
  const all = html + ownScripts(html);
  // Same rule as storyhub-class-periods.ts: a short answer box (class "mini") is 2 minutes,
  // a full written answer 4. Boxes marked data-desk-uncounted are notes, not answers.
  const boxes = (html.match(/<textarea\b[^>]*>/gi) || []).filter(t => !/\bdata-desk-uncounted\b/i.test(t));
  const answers = boxes.length;
  const short = boxes.filter(t => /\bclass="[^"]*\bmini\b/i.test(t)).length;
  const w = words(html);
  // A page whose few visible words sit beside big own scripts builds its story in the browser, so its length cannot be read here.
  const jsBuilt = w < 900 && (answers <= 1 || all.length - html.length > 40000);
  r.words = w;
  r.answers = answers;
  if (short) r.shortAnswers = short;
  r.minutes = jsBuilt ? null : Math.round(w / 150 + 4 * (answers - short) + 2 * short + 10);

  r.length = jsBuilt ? null : r.minutes >= 40 && r.minutes <= 70;
  // Split sets keep their old -part-two URLs so saved work survives, so judge by the names a student sees.
  const pageTitle = (html.match(/<title>([^<]*)<\/title>/i) || [])[1] || '';
  r.standalone = !PART.test(hub.title) && !PART.test(pageTitle);
  r.canvas = /living-canvas\.js/.test(html) && /data-living(?:=|['"]\s*:)|LivingCanvas\./.test(all) || /layoutsubtree|drawElementImage/.test(all);
  r.standard = STANDARD.test(html) || STANDARD.test(hub.status || '');
  r.turnIn = /\/hubs\/desk-save\.js/.test(html) && answers >= 5;
  r.context = (/context-bar\.js/.test(html) && /data-(who|what|when|where)(?:=|['"]\s*:)/.test(all)) || /data-k="who"/.test(all) || /class="cast"[^]{0,600}data-w="who"/.test(all);

  if (r.length === false) r.fails.push(r.minutes < 40 ? `short (${r.minutes} min)` : `long (${r.minutes} min)`);
  if (r.length === null) r.notes = 'text built by JavaScript; length not measured';
  if (!r.standalone) r.fails.push('part of a set');
  if (!r.canvas) r.fails.push('no HTML-in-Canvas');
  if (!r.standard) r.fails.push('no stated standard');
  if (!r.turnIn) r.fails.push(/desk-save\.js/.test(html) ? `${answers} written answers` : 'no Turn In');
  if (!r.context) r.fails.push('no context bar');
  results.push(r);
}

if (asJson) {
  console.log(JSON.stringify(results, null, 2));
} else if (only) {
  if (!results.length) { console.error(`No catalogued StoryHub with slug ${only}`); process.exit(2); }
  const r = results[0];
  console.log(`${r.title} (${r.slug})`);
  if (!r.checked) console.log(`  ${r.note}`);
  else {
    const mark = (v) => (v === null ? '?' : v ? 'yes' : 'NO');
    console.log(`  length      ${mark(r.length)}  ${r.minutes ?? '?'} min, ${r.words} words, ${r.answers} written answers`);
    console.log(`  standalone  ${mark(r.standalone)}`);
    console.log(`  canvas      ${mark(r.canvas)}`);
    console.log(`  standard    ${mark(r.standard)}`);
    console.log(`  turn in     ${mark(r.turnIn)}`);
    console.log(`  context bar ${mark(r.context)}`);
  }
} else {
  const checked = results.filter((r) => r.checked);
  const pass = checked.filter((r) => r.fails.length === 0);
  const count = (k) => checked.filter((r) => r[k] === true).length;
  console.log(`StoryHub standard: ${pass.length} of ${checked.length} checked hubs meet all six requirements.`);
  console.log(`  length ${count('length')} · standalone ${count('standalone')} · canvas ${count('canvas')} · standard ${count('standard')} · turn in ${count('turnIn')} · context bar ${count('context')}`);
  const unchecked = results.filter((r) => !r.checked);
  if (unchecked.length) console.log(`  not checked (Astro pages): ${unchecked.map((r) => r.slug).join(', ')}`);
  console.log('');
  for (const r of checked) if (r.fails.length) console.log(`${r.slug}: ${r.fails.join(', ')}`);
}

if (strict && results.some((r) => r.checked && r.fails.length)) process.exit(1);
