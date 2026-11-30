const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const names=fs.readdirSync(__dirname).filter(name=>name.endsWith('.cjs'));
const pkg=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../package.json'),'utf8')).scripts;
const unitRunner=fs.readFileSync(path.join(__dirname,'run-unit.cjs'),'utf8');
const browserRunner=fs.readFileSync(path.join(__dirname,'run-browser.cjs'),'utf8');

test('every ICEBREAK source regression is part of the standard npm test command',()=>{
 assert.match(pkg['icebreak:test'],/node tests\/icebreak\/run-unit\.cjs/);
 assert.match(unitRunner,/readdirSync\(__dirname\)/);
 assert.doesNotMatch(unitRunner,/difficulty|progression|integration|switching/);
 const covered=names.filter(name=>name.endsWith('.cjs')&&name!=='fixture.cjs'&&name!=='browser.cjs'&&!name.endsWith('-browser.cjs')&&!name.startsWith('run-'));
 assert.ok(covered.includes('checks.cjs')&&covered.includes('difficulty.cjs')&&covered.includes('integration.cjs'));
});

test('every ICEBREAK browser regression is part of the standard npm browser command',()=>{
 assert.match(pkg['icebreak:browser'],/node tests\/icebreak\/run-browser\.cjs/);
 assert.match(browserRunner,/readdirSync\(__dirname\)/);
 assert.match(browserRunner,/startsWith\('run-'\)/);
 assert.match(browserRunner,/browser\.cjs/);
 const covered=names.filter(name=>name==='browser.cjs'||name.endsWith('-browser.cjs'));
 assert.ok(covered.includes('browser.cjs')&&covered.includes('difficulty-browser.cjs')&&covered.includes('local-multiplayer-browser.cjs'));
});
