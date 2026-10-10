import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/keyboard-assistant.js', import.meta.url), 'utf8');
const fixture = (candidates, extra = {}) => new Response(JSON.stringify({
  choices: [{ message: { content: JSON.stringify({ candidates, ...extra }) } }]
}), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
function harness(fetchImpl, protocol = 'https:') {
  const calls = [];
  const timers = new Map();
  let timerId = 0;
  const window = {
    location: { protocol }, AbortController, TextDecoder,
    setTimeout(callback, delay) { assert.equal(delay, 12000); timers.set(++timerId, callback); return timerId; },
    clearTimeout(id) { timers.delete(id); },
    fetch(...args) { calls.push(args); return fetchImpl(...args); }
  };
  vm.runInNewContext(source, { window });
  return { api: window.WebWindowsKeyboardAssistant, calls, timers };
}
const rejectCode = async (promise, code) => assert.rejects(promise, error => error.code === code);

// Loading this adapter performs no request; explicit invocation transmits only spelling.
{
  const test = harness(() => Promise.resolve(fixture(['你好', '你好', '你号', '<img>', 'https://evil.invalid', '\u202e欺骗', 'nIhAo', 123, 'a'.repeat(25), 'YYDS'])));
  assert.equal(test.calls.length, 0);
  const output = await test.api.suggest({ spelling: 'NiHao', language: 'zh-CN', context: 'DO_NOT_SEND', history: ['SECRET'] });
  assert.deepEqual(Array.from(output), ['你好', '你号', 'YYDS']);
  const [url, options] = test.calls[0];
  assert.equal(url, '/cloud/desktalk/chatproxy.asp');
  assert.equal(options.credentials, 'same-origin');
  assert.equal(options.redirect, 'error');
  assert.equal(options.cache, 'no-store');
  assert.equal(options.referrerPolicy, 'no-referrer');
  const payload = JSON.parse(options.body);
  assert.equal(payload.messages[1].content, 'nihao');
  assert.equal(payload.messages.length, 2);
  assert.ok(!options.body.includes('DO_NOT_SEND') && !options.body.includes('SECRET'));
  assert.equal(payload.stream, false);
  assert.equal(test.timers.size, 0);
}

// Sensitive fields, unsupported language and non-pinyin are rejected before fetch.
{
  const test = harness(() => { throw new Error('must not fetch'); });
  await rejectCode(test.api.suggest({ spelling: 'nihao', sensitive: true }), 'SENSITIVE_INPUT');
  await rejectCode(test.api.suggest({ spelling: 'nihao', language: 'ja-JP' }), 'UNSUPPORTED_LANGUAGE');
  for (const spelling of ['', '你', 'x@user', 'abc\nSECRET', 'https://example.org', 'a'.repeat(65)]) {
    await rejectCode(test.api.suggest({ spelling }), 'INVALID_INPUT');
  }
  await rejectCode(test.api.suggest({ spelling: 'nihao', signal: {} }), 'INVALID_INPUT');
  assert.equal(test.calls.length, 0);
}

// The response schema excludes HTML, explanation, unbounded replies and extra fields.
{
  const cases = [
    () => fixture(['你好'], { explanation: 'not allowed' }),
    () => fixture(Array.from({ length: 37 }, () => '你好')),
    () => fixture(['<script>', 'https://example.org', '\n']),
    () => new Response(JSON.stringify({ choices: [{ message: { content: '```json\n{"candidates":["你好"]}\n```' } }] }), { headers: { 'Content-Type': 'application/json' } }),
    () => new Response('{}', { headers: { 'Content-Type': 'text/html' } }),
    () => new Response('{}', { headers: { 'Content-Type': 'application/json', 'Content-Length': '32769' } }),
    () => new Response('x'.repeat(32769), { headers: { 'Content-Type': 'application/json' } })
  ];
  for (const response of cases) {
    const test = harness(() => Promise.resolve(response()));
    await rejectCode(test.api.suggest({ spelling: 'nihao' }), 'INVALID_RESPONSE');
    assert.equal(test.calls.length, 1);
    assert.equal(test.timers.size, 0);
  }
  const bounded = harness(() => Promise.resolve(fixture(['你好','天气','今天','明天','生活','朋友','快乐','早上','晚上','再见'])));
  assert.equal((await bounded.api.suggest({ spelling: 'nihao' })).length, 9);
}

// Cancellation and timeout settle even if a transport ignores AbortSignal.
{
  const before = new AbortController();
  before.abort();
  const test = harness(() => new Promise(() => {}));
  await rejectCode(test.api.suggest({ spelling: 'nihao', signal: before.signal }), 'ABORTED');
  assert.equal(test.calls.length, 0);
  const after = new AbortController();
  const pending = test.api.suggest({ spelling: 'nihao', signal: after.signal });
  after.abort();
  await rejectCode(pending, 'ABORTED');
  assert.equal(test.calls[0][1].signal.aborted, true);
  assert.equal(test.timers.size, 0);
  const timed = test.api.suggest({ spelling: 'nihao' });
  for (const callback of test.timers.values()) callback();
  await rejectCode(timed, 'TIMEOUT');
  assert.equal(test.calls[1][1].signal.aborted, true);
  assert.equal(test.timers.size, 0);
}

// HTTP/static-server failures are not retried and file:// never sends a request.
{
  for (const fetchImpl of [() => Promise.resolve(new Response('not available', { status: 501 })), () => Promise.reject(new TypeError('failed to fetch'))]) {
    const test = harness(fetchImpl);
    await rejectCode(test.api.suggest({ spelling: 'nihao' }), 'UNAVAILABLE');
    assert.equal(test.calls.length, 1);
    assert.equal(test.timers.size, 0);
  }
  const file = harness(() => { throw new Error('must not fetch'); }, 'file:');
  await rejectCode(file.api.suggest({ spelling: 'nihao' }), 'UNAVAILABLE');
  assert.equal(file.calls.length, 0);
}
console.log('Keyboard assistant smoke passed: explicit request, privacy, schema, bounds, cancellation, timeout and offline errors.');
