// Run every ICEBREAK browser scenario in this folder, one after another.
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const files = fs.readdirSync(__dirname)
  .filter(name => !name.startsWith('run-') && (name === 'browser.cjs' || name.endsWith('-browser.cjs')))
  .sort();
for (const name of files) {
  const result = spawnSync(process.execPath, [path.join(__dirname, name)], {stdio: 'inherit'});
  if (result.status) process.exit(result.status);
  if (result.status == null) process.exit(1);
}
