const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const svg = read('app-ui/src/nadi.svg');
const mark = svg.match(/ d="([^"]+)"/)[1];
for (const asset of ['nadi_mark', 'nadi_foreground']) {
  assert.ok(read('mobile/android/app/src/main/res/drawable/' + asset + '.xml').includes(mark));
}
const html = read('mobile/assets/index.html');
assert.equal(html, read('preview/index.html'));
assert.ok(html.includes(Buffer.from(svg).toString('base64')));
assert.ok(!html.includes('%%NADI_MARK%%'));
console.log('PASS Nadi launcher, splash and bundled web logo');
