// Real Android WebView verification. Uses an isolated, intercepted HTTPS iframe;
// never edits/reloads the user's document or changes their installed system IME.
// Forward the WebView's devtools socket first. WW_TABLET_CDP, WW_ADB and
// WW_TABLET_SERIAL override the local endpoint and the connected test device.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const endpoint = process.env.WW_TABLET_CDP || 'http://127.0.0.1:9225';
const adb = process.env.WW_ADB || 'D:/Program Files/AndroidSDK/platform-tools/adb.exe';
const serial = process.env.WW_TABLET_SERIAL || 'adb-2519MD02236-orXWRo._adb-tls-connect._tcp';
const testOrigin = 'https://keyboard-test.webwindows.invalid';
const root = process.cwd();
const probe = process.argv.includes('--probe');
const pages = await (await fetch(endpoint + '/json/list')).json();
const page = pages.find(item => item.type === 'page' && /^https:\/\/(?:www\.)?y0\.hk(?:\/|$)/.test(item.url));
assert.ok(page, 'Connected tablet must have WebWindows open');
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
let sequence = 0, context, frameId, artifactDirectory;
const pending = new Map();
const errors = [];
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(method + ' timed out')); }, 15000);
    pending.set(id, { resolve, reject, timer });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
const html = `<!doctype html><html class="ww-boot-pending"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tablet keyboard verification</title>
<link rel="stylesheet" href="/assets/css/keyboard.css"><style>*{box-sizing:border-box}body{margin:0;padding:12px;font:16px system-ui;background:#eef3fa}label{display:block;margin:8px 0}input,textarea,[contenteditable]{display:block;width:100%;min-height:42px;font:inherit;padding:8px;border:1px solid #708090;background:white}textarea{height:60px}iframe{width:100%;height:220px}button{min-height:36px}#boot{position:fixed;inset:0;background:#06478d;color:white;z-index:999999;padding:80px}</style>
<script src="/assets/js/keyboard-engines.js" defer></script><script src="/assets/js/keyboard-core.js" defer></script><script src="/assets/js/keyboard-ui.js" defer></script></head><body>
<div id="boot">Starting WebWindows</div><label>Input<input id="plain" autocomplete="off" autofocus></label><label>Textarea<textarea id="multiline"></textarea></label><label>Rich editor<div id="rich" contenteditable="true"></div></label>
<button id="toolbar" onpointerdown="event.preventDefault()">Editor toolbar (retain focus)</button><button id="outside">Other window</button>
<iframe id="app-frame" src="/tests/fixtures/keyboard-child.html" title="Same origin application"></iframe><iframe id="write-frame" style="height:360px" src="/worker_WriteEditor.html" title="Write Editor"></iframe>
<script>window.testInputs=[];window.touchTrace=[];for(const type of ['pointerdown','pointerup','click','focusin','focusout'])document.addEventListener(type,e=>{touchTrace.push({type,id:e.target.id,action:e.target.dataset?.action,key:e.target.dataset?.key});if(touchTrace.length>15)touchTrace.shift()},true);document.addEventListener('input',e=>testInputs.push({id:e.target.id,data:e.data}));window.testReady=new Promise(r=>addEventListener('load',r,{once:true}));</script></body></html>`;
socket.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  if (message.method === 'Runtime.executionContextCreated') {
    const created = message.params.context;
    if (created.origin === testOrigin && created.auxData?.isDefault && created.auxData.frameId === frameId) context = created.id;
  }
  if (message.method === 'Page.frameNavigated' && message.params.frame.name === 'ww-keyboard-device-qa') frameId = message.params.frame.id;
  if (message.method === 'Fetch.requestPaused') {
    const request = message.params;
    (async () => {
      const url = new URL(request.request.url);
      let body, mime;
      if (url.pathname === '/qa.html') { body = Buffer.from(html); mime = 'text/html; charset=utf-8'; }
      else {
        const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
        if (!file.startsWith(root + path.sep) || !/\.(?:html|js|css|json|svg|png|gif|woff2?|ttf)$/i.test(file)) throw Error('Not a static test dependency');
        body = await readFile(file);
        mime = ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' })[path.extname(file)] || 'application/octet-stream';
      }
      await send('Fetch.fulfillRequest', { requestId: request.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: mime }, { name: 'Cache-Control', value: 'no-store' }], body: body.toString('base64') });
    })().catch(async error => {
      if (/keyboard-(?:core|ui|engines)|qa\.html/.test(request.request.url)) errors.push(String(error));
      await send('Fetch.fulfillRequest', { requestId: request.requestId, responseCode: 404, body: '' }).catch(() => {});
    });
  }
  const job = pending.get(message.id);
  if (!job) return;
  clearTimeout(job.timer); pending.delete(message.id);
  if (message.error) job.reject(new Error(JSON.stringify(message.error))); else job.resolve(message.result);
});
async function evaluate(expression, host = false) {
  const result = await send('Runtime.evaluate', { expression, ...(host ? {} : { contextId: context }), returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function settle() {
  await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
}
async function tap(selector, frameSelector) {
  const rect = await evaluate(`(()=>{
    const f=${frameSelector ? `document.querySelector(${JSON.stringify(frameSelector)})` : 'null'};
    if(f)f.scrollIntoView({block:'center'});
    const d=f?f.contentDocument:document,e=d.querySelector(${JSON.stringify(selector)});
    if(!e)throw Error('Missing touch target: '+${JSON.stringify(selector)});
    e.scrollIntoView({block:'center'});
    const r=e.getBoundingClientRect();let l=Math.max(0,r.left),t=Math.max(0,r.top),right=Math.min(d.defaultView.innerWidth,r.right),bottom=Math.min(d.defaultView.innerHeight,r.bottom);
    for(let p=e.parentElement;p;p=p.parentElement){const s=d.defaultView.getComputedStyle(p),b=p.getBoundingClientRect();if(/auto|scroll|hidden|clip/.test(s.overflowY)){t=Math.max(t,b.top);bottom=Math.min(bottom,b.bottom)}if(/auto|scroll|hidden|clip/.test(s.overflowX)){l=Math.max(l,b.left);right=Math.min(right,b.right)}}
    if(right<=l||bottom<=t)throw Error('Touch target is not visible: '+${JSON.stringify(selector)});
    const x=(l+right)/2,y=e.isContentEditable?t+Math.min(18,(bottom-t)/2):(t+bottom)/2,hit=d.elementFromPoint(x,y);
    if(!e.contains(hit))throw Error('Touch target is covered: '+${JSON.stringify(selector)}+' by '+hit?.tagName);
    const o=f?f.getBoundingClientRect():{x:0,y:0},outerHit=f?document.elementFromPoint(x+o.x,y+o.y):null;
    if(f&&outerHit!==f)throw Error('Application touch is covered by '+outerHit?.tagName+' '+outerHit?.dataset?.action);
    window.qaTapCompleted=new Promise(resolve=>d.addEventListener('click',event=>resolve({matched:e.contains(event.target),tag:event.target.tagName,action:event.target.dataset?.action}),{capture:true,once:true}));
    return{x:x+o.x,y:y+o.y}
  })()`);
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [rect] });
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const click = await evaluate('qaTapCompleted');
  assert.equal(click.matched, true, 'Completed touch activates the intended control: ' + selector + ' (' + JSON.stringify(click) + ')');
  await settle();
}
function nativeState() {
  const dump = execFileSync(adb, ['-s', serial, 'shell', 'dumpsys input_method | grep mInputShown='], { encoding: 'utf8', windowsHide: true });
  assert.match(dump, /mInputShown=(?:true|false)/, 'Android reports its current IME visibility');
  return { shown: /mInputShown=true/.test(dump) };
}
async function hiddenNative(phase) {
  const native = nativeState();
  const web = await evaluate('({panel:!document.getElementById("ww-keyboard-panel").hidden,viewport:visualViewport.height,layout:innerHeight})');
  assert.equal(native.shown, false, phase + ': Android system keyboard is hidden');
  console.log('PASS', phase, JSON.stringify({ ...native, ...web }));
}
let installed = false;
try {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Fetch.enable', { patterns: [{ urlPattern: testOrigin + '/*', requestStage: 'Request' }] });
  await evaluate(`(()=>{if(document.getElementById('ww-keyboard-device-qa'))throw Error('QA frame already exists');const f=document.createElement('iframe');f.id=f.name='ww-keyboard-device-qa';f.src='${testOrigin}/qa.html';f.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;border:0;z-index:2147483647;background:white';document.documentElement.appendChild(f);return true})()`, true);
  installed = true;
  // Bounded startup wait, not a reconnect loop. Child load itself owns readiness.
  await new Promise(resolve => setTimeout(resolve, 1500));
  if (!context) {
    // frame/context event ordering differs between WebView versions.
    await send('Runtime.disable'); await send('Runtime.enable');
  }
  assert.ok(context, 'Isolated tablet test context');
  await evaluate('testReady');
  assert.deepEqual(errors, []);
  console.log('DEVICE', JSON.stringify(await evaluate('({ua:navigator.userAgent,version:WebWindows.keyboard.version,manual:"virtualKeyboardPolicy" in document.createElement("input"),vk:!!navigator.virtualKeyboard,screen:[screen.width,screen.height],viewport:[innerWidth,innerHeight]})')));
  if (probe) {
    await evaluate('document.getElementById("boot").remove();document.documentElement.classList.remove("ww-boot-pending");WebWindows.keyboard.disable()');
    await tap('#plain'); console.log('PROBE_NATIVE', nativeState());
    await evaluate('WebWindows.keyboard.enable({touch:true});WebWindows.keyboard.show()');
    await settle(); console.log('PROBE_WEB', nativeState(), await evaluate('({mode:document.getElementById("plain").inputMode,policy:document.getElementById("plain").virtualKeyboardPolicy})'));
  } else {
    assert.equal(await evaluate('getComputedStyle(document.getElementById("ww-keyboard-panel")).display'), 'none', 'No keyboard during boot');
    await hiddenNative('boot');
    await evaluate('document.getElementById("boot").remove();document.documentElement.classList.remove("ww-boot-pending");dispatchEvent(new CustomEvent("webwindows:session-ready"))');
    assert.equal(await evaluate('document.getElementById("ww-keyboard-panel").hidden'), true, 'Session ready does not open keyboard for old autofocus');
    if (!process.argv.includes('--write-only')) {
    for (const selector of ['#plain', '#multiline', '#rich']) {
      await tap(selector); await hiddenNative(selector + ' focus');
      for (const key of 'nihao') await tap('#ww-keyboard-panel button[data-key="' + key + '"]');
      assert.equal(await evaluate('WebWindows.keyboard.getState().compositionText'), 'nihao');
      assert.equal(await evaluate(`(()=>{const e=document.querySelector('${selector}');return e.value??e.textContent})()`), '');
      await tap('#ww-keyboard-panel button[data-key="Space"]');
      assert.equal(await evaluate(`(()=>{const e=document.querySelector('${selector}');return e.value??e.textContent})()`), '你好');
      await hiddenNative(selector + ' Chinese commit');
      await tap('#toolbar');
      assert.equal(await evaluate('WebWindows.keyboard.getState().targetType !== null'), true, 'Toolbar retains logical editor');
      await tap('#ww-keyboard-panel button[data-action="hide"]');
      assert.equal(await evaluate('document.getElementById("ww-keyboard-panel").hidden'), true);
      await hiddenNative(selector + ' dismiss');
    }
    await tap('#frame-input', '#app-frame');
    await hiddenNative('same origin iframe');
    await tap('#ww-keyboard-panel .ww-keyboard-number-row button[data-text="1"]');
    assert.equal(await evaluate('document.querySelector("#app-frame").contentDocument.querySelector("#frame-input").value'), '1');
    await tap('#outside');
    assert.equal(await evaluate('document.getElementById("ww-keyboard-panel").hidden'), true, 'Window switch dismisses keyboard');
    await tap('#rich');
    await tap('#ww-keyboard-panel button[data-layout="symbols"]');
    await tap('#ww-keyboard-panel button[data-text="，"]');
    await tap('#ww-keyboard-panel button[data-layout="emoji"]');
    await tap('#ww-keyboard-panel button[data-text="😀"]');
    assert.equal(await evaluate('document.querySelector("#rich").textContent'), '你好，😀');
    await hiddenNative('symbols and emoji');
    await evaluate('document.body.dataset.webwindowsSessionState="locked"'); await settle();
    assert.equal(await evaluate('document.getElementById("ww-keyboard-panel").hidden'), true, 'Lock dismisses panel');
    await evaluate('delete document.body.dataset.webwindowsSessionState'); await settle();
    assert.equal(await evaluate('document.getElementById("ww-keyboard-panel").hidden'), true, 'Unlock waits for a new input gesture');
    await tap('#plain');
    await evaluate('document.getElementById("plain").remove()'); await settle();
    assert.equal(await evaluate('WebWindows.keyboard.getState().targetType'), null, 'Removed editor clears target');
    await hiddenNative('removed editor');
    }
    await evaluate('WebWindows.keyboard.setLanguage("zh-CN")');
    await evaluate('document.getElementById("write-frame").style.cssText="position:fixed;inset:0;width:100%;height:100%;border:0;z-index:100;background:white"');
    await settle();
    await tap('#editor', '#write-frame');
    await tap('#ww-keyboard-panel button[data-layout="letters"]');
    const writeText = () => evaluate('document.querySelector("#write-frame").contentDocument.querySelector("#editor").textContent');
    assert.equal((await writeText()).trim(), '', 'Only edit the empty isolated Write document');
    for (const key of 'nihao') await tap('#ww-keyboard-panel button[data-key="' + key + '"]');
    await tap('#ww-keyboard-panel button[data-action="candidate"][data-index="0"]');
    await tap('#ww-keyboard-panel button[data-action="language"]');
    for (const key of 'web') await tap('#ww-keyboard-panel button[data-key="' + key + '"]');
    await tap('#ww-keyboard-panel .ww-keyboard-number-row button[data-text="8"]');
    await tap('#ww-keyboard-panel button[data-layout="emoji"]');
    await tap('#ww-keyboard-panel button[data-text="😀"]');
    await tap('#ww-keyboard-panel button[data-key="Backspace"]');
    assert.equal(await writeText(), '你好web8', 'Write handles Chinese, English, digit and full emoji deletion');
    await tap('#ww-keyboard-panel button[data-layout="functions"]');
    await tap('#ww-keyboard-panel button[data-command="date"]');
    assert.match(await writeText(), /^你好web8\d{4}-\d{2}-\d{2}$/, 'Write date insertion');
    await tap('#ww-keyboard-panel button[data-layout="letters"]');
    const geometry = await evaluate('(()=>{const p=document.getElementById("ww-keyboard-panel").getBoundingClientRect();return{left:p.left,width:p.width,bottom:p.bottom,viewportWidth:innerWidth,viewportHeight:innerHeight,overflow:[...document.querySelectorAll("#ww-keyboard-panel button")].some(e=>{const r=e.getBoundingClientRect();return r.bottom>p.bottom+1||r.right>p.right+1})}})()');
    assert.ok(Math.abs(geometry.left) < 1 && Math.abs(geometry.width - geometry.viewportWidth) < 1 && geometry.bottom <= geometry.viewportHeight + 1 && !geometry.overflow, 'Real tablet has a full-width keyboard with all keys visible');
    assert.equal(await evaluate('(()=>{const r=WebWindows.keyboard.getCaretRect(),w=document.querySelector("#write-frame").contentDocument.querySelector(".workspace").getBoundingClientRect();return r.top>=w.top-1&&r.bottom<document.getElementById("ww-keyboard-panel").getBoundingClientRect().top})()'), true, 'Write caret remains visible below its ribbon and above the keyboard');
    await hiddenNative('Write Editor Chinese/English/number/emoji/date');
    if (process.argv.includes('--visual')) {
      artifactDirectory = await mkdtemp(path.join(tmpdir(), 'ww-tablet-keyboard-'));
      // WebView's CDP compositor screenshot can distort fixed overlay text;
      // inspect the pixels actually displayed by Android instead.
      const screenshot = execFileSync(adb, ['-s', serial, 'exec-out', 'screencap', '-p'], { windowsHide: true, maxBuffer: 8000000 });
      const file = path.join(artifactDirectory, 'tablet.png');
      await writeFile(file, screenshot);
      console.log('VISUAL', file, '(press Enter after inspection; removed on completion)');
      await new Promise(resolve => { process.stdin.once('data', resolve); process.stdin.resume(); });
      process.stdin.pause();
    }
    await tap('#ww-keyboard-panel button[data-action="hide"]');
    await hiddenNative('Write Editor dismiss');
    console.log(process.argv.includes('--write-only') ?
      'PASS Android tablet: Write touch input, visible caret and dismissal' :
      'PASS Android tablet: real touch, boot, focus, pinyin, dismissal, iframe, toolbar, symbols, emoji, session, removal and Write');
  }
} catch (error) {
  console.error(await evaluate('({state:WebWindows.keyboard.getState(),active:document.activeElement?.id,trace:touchTrace,panel:document.getElementById("ww-keyboard-panel").getBoundingClientRect().toJSON()})').catch(() => ({})));
  throw error;
} finally {
  if (context) await evaluate('localStorage.clear()').catch(() => {});
  if (installed) await evaluate('document.getElementById("ww-keyboard-device-qa")?.remove()', true).catch(() => {});
  await send('Fetch.disable').catch(() => {});
  socket.close();
  if (artifactDirectory) await rm(artifactDirectory, { recursive: true, force: true });
}
