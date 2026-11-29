// Run every ICEBREAK source regression in this folder. New files are picked up
// without another edit to package.json, so a later batch cannot skip the gate.
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const files = fs.readdirSync(__dirname)
  .filter(name => name.endsWith('.cjs') && name !== 'fixture.cjs' && name !== 'browser.cjs' && !name.endsWith('-browser.cjs') && !name.startsWith('run-'))
  .sort()
  .map(name => path.join(__dirname, name));
const result = spawnSync(process.execPath, ['--test', ...files], {stdio: 'inherit'});
process.exit(result.status == null ? 1 : result.status);
