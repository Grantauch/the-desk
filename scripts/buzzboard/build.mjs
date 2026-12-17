// Builds public/hubs/buzzboard.html, The Lesson Press Buzzboard game page, from the free Christmas board
// (public/hubs/jeopardy-christmas.html), which already has the Lesson Press Live wiring and the free board rules.
// It swaps in the sample board from bank.mjs, a neutral look and its own browser storage, and teaches the page to
// open a board sent by the Buzzboard editor on thelessonpress.com (/buzzboard/editor/) in the address after #board=.
//
// Run: node scripts/buzzboard/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { SAMPLE } from './bank.mjs';

const SRC = new URL('../../public/hubs/jeopardy-christmas.html', import.meta.url);
const OUT = new URL('../../public/hubs/buzzboard.html', import.meta.url);
let html = readFileSync(SRC, 'utf8');

function swap(from, to, count = 1) {
  const n = html.split(from).length - 1;
  if (n !== count) throw new Error(`expected ${count} of ${JSON.stringify(from.slice(0, 80))}, found ${n}`);
  html = html.split(from).join(to);
}
function swapBetween(start, end, to) {
  const a = html.indexOf(start), b = html.indexOf(end, a);
  if (a < 0 || b < 0) throw new Error(`missing block ${start.slice(0, 60)}`);
  html = html.slice(0, a) + to + html.slice(b);
}

/* ---------- head ---------- */
swap('<html lang="en" data-theme="evergreen">', '<html lang="en" data-theme="studio">');
swap('<title>Christmas History Jeopardy | the desk</title>', '<title>Buzzboard | The Lesson Press</title>');
swap('content="A free holiday history review game: the 1914 Christmas truce, Washington at Trenton, Apollo 8 and winter traditions around the world. Projector mode, live buzzers and a Make your own board start."',
  'content="Buzzboard is a quiz show review game for any subject. Write your own board, play it on the projector and let students buzz in from their Chromebooks."');
swap('<meta property="og:title" content="Christmas History Jeopardy | the desk">', '<meta property="og:title" content="Buzzboard | The Lesson Press">');
swap('<meta property="og:description" content="Sixty clues of holiday history, ready to play on the projector.">', '<meta property="og:description" content="A quiz show review game for any subject, with live Chromebook buzzers.">');
swap('https://grant-desk.com/hubs/jeopardy-christmas.html', 'https://thelessonpress.com/hubs/buzzboard.html', 2);
swap('<meta property="og:image:alt" content="Christmas History Jeopardy">', '<meta property="og:image:alt" content="Buzzboard">');
swap('<meta property="og:site_name" content="GrantDesk">', '<meta property="og:site_name" content="The Lesson Press">');

/* ---------- the sample board ---------- */
const C = (c) => `C(${c.map((x) => JSON.stringify(x)).join(',')})`;
const cats = SAMPLE.cats.map((cat, i) => `const CAT_${i}={name:${JSON.stringify(cat.name)},tag:${JSON.stringify(cat.tag)},clues:[\n${cat.clues.map(C).join(',\n')}\n]};`).join('\n\n');
const bank = `// Buzzboard sample board, built by scripts/buzzboard/build.mjs from scripts/buzzboard/bank.mjs. Original writing.
// Each clue: q = clue, a = answer, why = shown after the reveal, hint = optional, note = teacher only.
const C=(q,a,why,hint,note)=>({q,a,why:why||'',hint:hint||'',note:note||''});

${cats}

const FINALS=${JSON.stringify(SAMPLE.finals.map((f) => ({ cat: f.cat, q: f.q, a: f.a, why: f.why, note: '' })))};
`;
swapBetween('// Christmas history review game clue bank.', 'const BOARD_STD=', bank);
swapBetween('  return [{id:\'xmas-full\'', "\n}\n", `  return [{id:${JSON.stringify(SAMPLE.id)},builtin:true,title:${JSON.stringify(SAMPLE.title)},subtitle:${JSON.stringify(SAMPLE.subtitle)},desc:${JSON.stringify(SAMPLE.desc)},
    rounds:[{name:'Round One',values:BOARD_STD.slice(),dd:1,cats:cp([${SAMPLE.cats.map((_, i) => 'CAT_' + i).join(',')}])}],
    finals:cp(FINALS),finalPick:0}];`);

/* ---------- look, names and storage ---------- */
swap(" {id:'evergreen',name:'Evergreen',desc:'Snowfall and string lights'},\n", '');
swap("const DEFAULT_NAMES=['Snowflakes','Reindeer','Nutcrackers','Elves','Gingerbread','Candy Canes','Sleigh Riders','Mistletoe'];",
  "const DEFAULT_NAMES=['Comets','Rockets','Lightning','Thunder','Wildcats','Falcons','Tigers','Sharks'];");
swap("theme:'evergreen',sound", "theme:'studio',sound");
swap("boardId:'xmas-full'", `boardId:${JSON.stringify(SAMPLE.id).replace(/"/g, "'")}`);
swap("PREFS.theme='evergreen'", "PREFS.theme='studio'");
swap('deskjepxmas.', 'lpbuzz.', 10);
swap("const FREE_BOARD_ID='xmas-full',STORE_GAMES='https://thelessonpress.com/storyhubs/?kind=review-game';",
  `const FREE_BOARD_ID=${JSON.stringify(SAMPLE.id).replace(/"/g, "'")},STORE_GAMES='https://thelessonpress.com/buzzboard/#live';`);
swap("'/hubs/jeopardy-christmas.html'", "'/hubs/buzzboard.html'");

/* ---------- words ---------- */
swap("'The Christmas board plays live for free, exactly as it was written. Live buzzers on boards you write or edit come with every Lesson Press review game, along with cloud saving.'",
  "'The sample board plays live for free, exactly as it was written. Live buzzers on boards you write or edit come with Buzzboard Live, along with cloud saving.'");
swap("'Saving boards to the cloud comes with every Lesson Press review game.", "'Saving boards to the cloud comes with Buzzboard Live.");
swap('<p class="sub">Already own a review game? Sign in at thelessonpress.com/classroom and open it from your Classroom page.</p>',
  '<p class="sub">Already have Buzzboard Live or a Lesson Press review game? Sign in at thelessonpress.com/classroom on this computer, then press Go live again.</p>');
swap('<button class="btn" data-act="use-xmas">Play the Christmas board</button>', '<button class="btn" data-act="use-xmas">Play the sample board</button>');
swap('<a class="btn primary" href="${STORE_GAMES}" target="_blank" rel="noopener">See the review games</a>', '<a class="btn primary" href="${STORE_GAMES}" target="_blank" rel="noopener">See Buzzboard Live</a>');
swap("'Your edits to the Christmas board will be replaced with the original questions.'", "'Your edits to the sample board will be replaced with the original questions.'");
swap("Your boards play on the projector for free. Live buzzers on boards you write come with any Lesson Press review game.",
  "Your boards play on the projector for free. Live buzzers on boards you write come with Buzzboard Live.");
// The make your own card points at the editor, which is the easier way in.
swap('<p class="sub">Turn any unit into a review game. Write the clues in Google Sheets and paste them here. Your board plays with every feature on this page.</p></div><div class="row">',
  '<p class="sub">Turn any unit into a review game. The Buzzboard editor is the easiest way: fill in the board, press Play, and it opens here. You can also write the clues in Google Sheets and paste them in.</p></div><div class="row"><a class="btn primary" href="${(window.JEP_RELAY?\'\':\'https://thelessonpress.com\')+\'/buzzboard/editor/\'}">${icon(\'edit\')}Open the Buzzboard editor</a>');
swap('<button class="btn primary" data-act="board-paste">${icon(\'copy\')}Paste from a spreadsheet</button><button class="btn" data-act="board-new">${icon(\'plus\')}Start a blank board</button></div></div>',
  '<button class="btn" data-act="board-paste">${icon(\'copy\')}Paste from a spreadsheet</button><button class="btn" data-act="board-new">${icon(\'plus\')}Start a blank board</button></div></div>');
// Template rows for any subject instead of winter ones.
const rowsT = [
  ['1', 'Fractions', 'The top number of a fraction.', 'The numerator', 'It counts how many parts you have.', 'Not the denominator.'],
  ['1', 'Fractions', 'One half written as a decimal.', '0.5', '', ''],
  ['2', 'Vocabulary', 'A word that means the opposite of another word.', 'An antonym', 'Hot and cold are antonyms.', ''],
  ['F', 'Your Final Question', 'Write one question that asks students to explain, not just name.', 'Your answer', '', ''],
];
const tsv = ['Round\\tCategory\\tClue\\tAnswer\\tExplanation\\tHint', ...rowsT.map((r) => r.join('\\t'))].join('\\n') + '\\n';
const csvCell = (s) => (/[",]/.test(s) ? '\\"' + s.replace(/"/g, '\\"\\"') + '\\"' : s);
const csv = ['Round,Category,Clue,Answer,Explanation,Hint', ...rowsT.map((r) => r.map(csvCell).join(','))].join('\\r\\n') + '\\r\\n';
swapBetween('\'copy-template\'(){const t="', '";\n', `'copy-template'(){const t="${tsv}`);
swapBetween('new Blob(["Round,Category', '"],{type:\'text/csv\'})', `new Blob(["${csv}`);
swap("a.download='review-game-template.csv'", "a.download='buzzboard-template.csv'");


/* ---------- Buzzboard name on screen ---------- */
// Store products keep the quiz show trademark out of their names, so the page says Final Round.
swap('Final Jeopardy', 'Final Round', 12);
swap("${esc(b.subtitle||'Review game')} · Jeopardy</span><h\\u0031>${esc(b.title)}<span class=\"v3\">V3</span></h1>", "${esc(b.subtitle||'Review game')} · Buzzboard</span><h\\u0031>${esc(b.title)}</h1>");
swap('<a class="brand" href="/games/">the desk<b>.</b></a>', '<a class="brand" href="${(window.JEP_RELAY?\'\':\'https://thelessonpress.com\')+\'/buzzboard/\'}">Buzzboard<b>.</b></a>');

/* ---------- open a board sent by the Buzzboard editor ---------- */
const handoff = `
// The Buzzboard editor (thelessonpress.com/buzzboard/editor/) sends a board in the address: #board= and the board as
// deflated, base64url JSON (or plain JSON when the browser cannot compress). It never reaches a server.
async function readHandoff(){
 const m=/^#board=([A-Za-z0-9_-]+)$/.exec(location.hash);if(!m)return null;
 history.replaceState(null,'',location.pathname+location.search);
 let s=m[1].replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';
 const bytes=Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const text=bytes[0]===123?new TextDecoder().decode(bytes):await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
 return JSON.parse(text);
}
function useHandoff(raw){
 if(!raw||typeof raw!=='object'||!Array.isArray(raw.rounds)||!raw.rounds.length)throw new Error('not a board');
 const str=(v,n)=>String(v??'').slice(0,n);
 const rounds=raw.rounds.slice(0,2).map((rd,ri)=>({name:str(rd&&rd.name,40)||(ri?'Double Round':'Round One'),values:(Array.isArray(rd&&rd.values)?rd.values:[]).slice(0,6),dd:rd&&rd.dd,pins:rd&&rd.pins,
  cats:(Array.isArray(rd&&rd.cats)?rd.cats:[]).slice(0,8).map(c=>({name:str(c&&c.name,60),tag:str(c&&c.tag,60),clues:(Array.isArray(c&&c.clues)?c.clues:[]).slice(0,6).map(k=>({q:str(k&&k.q,600),a:str(k&&k.a,300),why:str(k&&k.why,600),hint:str(k&&k.hint,200),note:str(k&&k.note,600)}))}))}));
 const finals=(Array.isArray(raw.finals)?raw.finals:[]).slice(0,3).map(f=>({cat:str(f&&f.cat,60),q:str(f&&f.q,600),a:str(f&&f.a,300),why:str(f&&f.why,600),note:''}));
 const id=str(raw.id,40).replace(/[^A-Za-z0-9_-]/g,'')||('lp-'+Date.now().toString(36));
 const b=normalize({id,title:str(raw.title,120)||'My board',subtitle:str(raw.subtitle,120),rounds,finals,finalPick:0});
 const old=LIB.user.find(x=>x.id===b.id);if(old&&old.cloud)b.cloud=old.cloud;
 saveBoard(b);PREFS.boardId=b.id;savePrefs();EB=null;
 if(G&&SCREEN==='game'&&G.board&&G.board.id!==b.id)toast('Your board is saved. Finish this game, then pick it under Boards.');
 else toast('Your board from the editor is ready. Name your teams and press Start game.');
}
`;
swap('function boot(){', handoff + 'function boot(){');
swap('  const bl=parseCloudId(location.search);', "  if(/^#board=/.test(location.hash))readHandoff().then(b=>{if(b){useHandoff(b);commit()}}).catch(()=>toast('That board link is damaged. Open it again from the editor.'));\n  const bl=parseCloudId(location.search);");

if (/christmas|xmas|evergreen'/i.test(html.replace(/\[data-theme=evergreen\][^\n]*/g, '').replace(/\/\* ===== Look: Evergreen extras ===== \*\//, '')))
  console.warn('note: the page still mentions Christmas somewhere');
writeFileSync(OUT, html);
console.log('wrote', OUT.pathname, html.length, 'bytes');
