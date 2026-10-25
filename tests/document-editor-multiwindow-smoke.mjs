import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { parse } from 'acorn';

// Execute the real editor handlers with in-memory host/file-dialog objects.
// No files, browser profiles, cloud documents, or draft records are created.
function nodes(root, predicate) {
  const found = [];
  function visit(value) {
    if (!value || typeof value !== 'object') return;
    if (typeof value.type === 'string' && predicate(value)) found.push(value);
    for (const [key, child] of Object.entries(value)) {
      if (key === 'start' || key === 'end') continue;
      if (Array.isArray(child)) child.forEach(visit);
      else if (child && typeof child === 'object') visit(child);
    }
  }
  visit(root);
  return found;
}

const apps = [
  ['worker_SheetCreater.html', 'com.aryansoft.webwindows.sheet', 'newSheet', 'openCloud'],
  ['worker_WriteEditor.html', 'com.aryansoft.webwindows.write', 'newDocument', 'openCloudDocument'],
  ['worker_SlideEditor.html', 'com.aryansoft.webwindows.slide', null, 'openCloudPresentation']
];
for (const [filename, appId, newAction, openAction] of apps) {
  const html = await readFile(new URL('../' + filename, import.meta.url), 'utf8');
  const code = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(match => match[1]).filter(script => script.trim()).join('\n');
  new vm.Script(code, { filename });
  const tree = parse(code, { ecmaVersion: 'latest' });
  const functions = new Map(nodes(tree, node => node.type === 'FunctionDeclaration').map(node => [node.id.name, node]));
  const calls = [];
  const selected = { name: 'Selected document', path: 'private/document', scope: 'private' };
  const state = Object.freeze({ dirty: true, sourceName: 'imported.xlsx' });
  const resource = { name: 'Bound original', scope: 'private', path: 'original' };
  const context = vm.createContext({
    documentHost: () => ({
      newWindow(id) { calls.push(['new', id]); return true; },
      async openResource(value, id) { calls.push(['open', value, id]); return true; },
      update(source, value) { calls.push(['metadata', value]); }
    }),
    WebWindows: { fileDialog: { open: async () => selected } },
    state, resource, window: {}, status: {}, params: new URLSearchParams('nodeId=other-node'), query: new URLSearchParams('nodeId=other-node'),
    hideMenus() { calls.push(['hide']); },
    navigateToCloudResource() { throw new Error('Open should retain the current iframe'); }
  });
  const runFunction = async name => {
    const node = functions.get(name);
    assert.ok(node, filename + ' ' + name);
    return vm.runInContext('(' + code.slice(node.start, node.end) + ')()', context);
  };
  if (newAction) await runFunction(newAction);
  else {
    const listener = nodes(tree, node => node.type === 'CallExpression' && node.callee?.property?.name === 'addEventListener' &&
      node.callee.object?.callee?.property?.name === 'getElementById' && node.callee.object.arguments?.[0]?.value === 'file-menu' && node.arguments?.[0]?.value === 'click')[0];
    assert.ok(listener, 'PPT File menu listener');
    const callback = listener.arguments[1];
    vm.runInContext('(' + code.slice(callback.start, callback.end) + ')({target:{closest:()=>({dataset:{action:"new"}})}})', context);
  }
  assert.ok(calls.some(call => call[0] === 'new' && call[1] === appId), filename + ' New opens a separate window without touching dirty state');
  await runFunction(openAction);
  assert.ok(calls.some(call => call[0] === 'open' && call[1] === selected && call[2] === appId), filename + ' Open delegates the selected file');
  const statusFunction = functions.get('setStatus');
  vm.runInContext('(' + code.slice(statusFunction.start, statusFunction.end) + ')("Unsaved")', context);
  const metadata = calls.find(call => call[0] === 'metadata')?.[1];
  assert.equal(metadata.name, resource.name, filename + ' uses actual bound filename');
  assert.equal(metadata.dirty, true);
  assert.equal(metadata.nodeId, 'other-node');

  if (filename === 'worker_SlideEditor.html') {
    const names = new Set(['draftWindowId', 'draftInstance', 'draftFile', 'DRAFT_KEY']);
    const declarations = nodes(tree, node => node.type === 'VariableDeclaration' && node.declarations.some(entry => names.has(entry.id?.name)));
    const script = declarations.map(node => code.slice(node.start, node.end)).join('\n') + '\nDRAFT_KEY';
    function draftKey(instance = '', frameId = '', path = '', nodeId = 'node-a') {
      return vm.runInNewContext(script, {
        params: new URLSearchParams({ wwInstanceId: instance, nodeId }), resource: { path, scope: 'private' },
        window: { frameElement: frameId ? { closest: () => ({ id: frameId }) } : null }
      });
    }
    assert.equal(draftKey('', 'win-SlideEditor'), 'webwindows-slide-draft-v1', 'legacy blank draft remains available');
    assert.notEqual(draftKey('first'), draftKey('second'), 'blank windows cannot overwrite each other');
    assert.equal(draftKey('first'), draftKey('first'), 'refresh keeps the same draft');
    assert.notEqual(draftKey('', '', 'slides.pptx', 'node-a'), draftKey('', '', 'slides.pptx', 'node-b'), 'files on separate nodes do not share a draft');
  }
}
console.log('PASS editor New/Open preserves current documents, filename/dirty metadata, inline syntax and PPT draft isolation/legacy recovery');
