import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { TextEncoder } from 'node:util';
import vm from 'node:vm';

const md5Source = await readFile(new URL('../assets/js/md5.js', import.meta.url), 'utf8');
const htmlSource = await readFile(new URL('../login.html', import.meta.url), 'utf8');
const loginSource = await readFile(new URL('../assets/js/login.js', import.meta.url), 'utf8');
const browserGlobal = { TextEncoder };
browserGlobal.window = browserGlobal;
browserGlobal.globalThis = browserGlobal;
vm.runInNewContext(md5Source, browserGlobal, { filename: 'assets/js/md5.js' });

const vectors = [
  ['', 'd41d8cd98f00b204e9800998ecf8427e'],
  ['a', '0cc175b9c0f1b6a831c399e269772661'],
  ['abc', '900150983cd24fb0d6963f7d28e17f72'],
  ['message digest', 'f96b697d7cb7938d525a2f31aaf161d0'],
  ['abcdefghijklmnopqrstuvwxyz', 'c3fcd3d76192e4007dfb496cca67e13b'],
  ['密码 WebWindows', createHash('md5').update('密码 WebWindows', 'utf8').digest('hex')],
  ['a'.repeat(1000), createHash('md5').update('a'.repeat(1000), 'utf8').digest('hex')]
];

for (const [input, expected] of vectors) {
  assert.equal(browserGlobal.md5(input), expected, `MD5 mismatch for ${JSON.stringify(input)}`);
}

const md5ScriptIndex = htmlSource.indexOf('assets/js/md5.js');
const loginScriptIndex = htmlSource.indexOf('assets/js/login.js');
assert.ok(md5ScriptIndex >= 0 && loginScriptIndex > md5ScriptIndex, 'local MD5 helper must load before login.js');
assert.doesNotMatch(htmlSource, /cdn\.jsdelivr\.net\/npm\/blueimp-md5/, 'login must not depend on an external MD5 CDN');
assert.match(loginSource, /typeof window\.md5 !== 'function'/, 'missing MD5 helper must produce a handled error');
assert.match(loginSource, /window\.location\.replace\('\/'\)/, 'standalone login must visibly navigate after success');

console.log(`login MD5 smoke passed (${vectors.length} vectors)`);
