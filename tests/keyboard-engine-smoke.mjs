import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const context = { window: {} };
const started = performance.now();
vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/js/keyboard-engines.js'), 'utf8'), context);
const registry = context.window.WebWindowsKeyboardEngines;
const pinyin = registry.get('pinyin');
const lookup = text => Array.from(pinyin.lookup(text).candidates);
let assertions = 0;
const check = callback => { callback(); assertions++; };

// Verify corpus export/ranking rather than just mirroring engine functions.
check(() => assert.ok(pinyin.dictionarySize > 49000));
check(() => assert.equal(lookup('ni')[9], '霓'));
check(() => assert.deepEqual(lookup('nihao').slice(0, 3), ['你好', '你号', '泥豪']));
check(() => assert.equal(lookup('nh')[0], '你好'));
check(() => assert.equal(lookup('niha')[0], '你好'));
check(() => assert.equal(lookup('beij')[0], '北京'));
check(() => assert.equal(lookup('xiexie')[0], '谢谢'));
check(() => assert.equal(lookup('shoudaoxiexie')[0], '收到谢谢'));
check(() => assert.equal(lookup('zaoshanghao')[0], '早上好'));
check(() => assert.equal(lookup('wangluoliuxingyu')[0], '网络流行语'));
check(() => assert.equal(lookup('yyds')[0], '永远的神'));
check(() => assert.ok(lookup('xswl').includes('笑死我了')));
check(() => assert.ok(lookup('juejuezi').includes('绝绝子')));
check(() => assert.equal(lookup('woxiangqubeijing')[0], '我想去北京'));
check(() => assert.equal(lookup("xi'an")[0], '西安'));
check(() => assert.equal(lookup('xian')[0], '先'));
check(() => assert.equal(lookup('lvyou')[0], '旅游'));
check(() => assert.equal(lookup('lüyou')[0], '旅游'));
check(() => assert.equal(lookup('LU:YOU')[0], '旅游'));
check(() => assert.deepEqual(lookup('<script>'), []));
check(() => assert.deepEqual(lookup('z'.repeat(97)), []));
check(() => assert.ok(lookup('a').length <= 48));
check(() => assert.deepEqual(Array.from(registry.predict('祝你')), ['生日快乐', '一路平安', '一切顺利', '心想事成', '身体健康']));
check(() => assert.equal(registry.predict('你好')[0], '，很高兴认识你'));
check(() => assert.deepEqual(Array.from(registry.predict('没有固定衔接词')), []));
check(() => assert.equal(registry.predict('我')[0], '们'));
check(() => assert.ok(registry.lexicons().some(pack => pack.id === 'sime-common' && pack.entryCount === 49231)));
check(() => assert.ok(['life', 'office', 'chat'].every(category => registry.lexicons().some(pack => pack.category === category))));

// DeskTalk-reviewed packs are supplied as data; late registration and atomic
// replacement must invalidate indexes without leaving stale words behind.
registry.registerLexicon({ id: 'test-pack', category: 'custom', entries: [{ pinyin: "zhuo'xun'ce'shi", text: '桌讯测试专用词', weight: 1900 }] });
check(() => assert.equal(lookup('zhuoxunceshi')[0], '桌讯测试专用词'));
check(() => assert.equal(lookup('zxcs')[0], '桌讯测试专用词'));
registry.registerLexicon({ id: 'test-pack', rows: "zhuo'xun\t桌讯新词\t1900\n" });
check(() => assert.equal(lookup('zhuoxun')[0], '桌讯新词'));
check(() => assert.ok(!lookup('zhuoxunceshi').includes('桌讯测试专用词')));
check(() => assert.throws(() => registry.registerLexicon({ id: 'test-pack', entries: [{ pinyin: '../bad', text: '坏数据' }] })));
check(() => assert.equal(lookup('zhuoxun')[0], '桌讯新词'));

// Bound repeated long compositions; no fetch/window event APIs exist in this
// VM, so the offline engine also proves it has no network/DOM dependency.
const decodingStarted = performance.now();
for (let i = 0; i < 60; i++) {
  const candidates = lookup('woxiangqubeijing'.repeat(4));
  assert.ok(candidates.length <= 48);
}
check(() => assert.ok(performance.now() - decodingStarted < 5000));
console.log(JSON.stringify({ passed: assertions, dictionaryEntries: pinyin.dictionarySize, totalMs: Math.round(performance.now() - started) }));
