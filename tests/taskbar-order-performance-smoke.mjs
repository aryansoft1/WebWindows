import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

// In-memory DOM/storage fixture: no browser profile, files, or production data.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const orderKey = 'webwindows.taskbarOrder';

class Element {
  constructor(className = '', id = '') {
    this.nodeType = 1;
    this.className = className;
    this.id = id;
    this.dataset = {};
    this.children = [];
    this.parentElement = null;
    this.style = {};
    this.classList = {
      contains: (value) => this.className.split(/\s+/).includes(value),
      add: (value) => { if (!this.classList.contains(value)) this.className += ` ${value}`; },
      remove: (value) => { this.className = this.className.split(/\s+/).filter((item) => item !== value).join(' '); },
    };
  }
  matches(selector) {
    if (selector === '*') return true;
    return selector.split(',').some((part) => {
      const match = part.trim().match(/^\.([\w-]+)(\[data-id\])?$/);
      return match && this.classList.contains(match[1]) && (!match[2] || this.dataset.id != null);
    });
  }
  closest(selector) { return this.matches(selector) ? this : this.parentElement?.closest(selector) || null; }
  querySelectorAll(selector) {
    return this.children.flatMap((child) => [
      ...(child.matches?.(selector) ? [child] : []),
      ...(child.querySelectorAll?.(selector) || []),
    ]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  appendChild(child) {
    child.parentElement?.removeChild(child);
    child.parentElement = this;
    this.children.push(child);
    return child;
  }
  removeChild(child) {
    this.children.splice(this.children.indexOf(child), 1);
    child.parentElement = null;
  }
  insertBefore(child, next) {
    if (child === next) return child;
    child.parentElement?.removeChild(child);
    const index = next ? this.children.indexOf(next) : this.children.length;
    this.children.splice(index, 0, child);
    child.parentElement = this;
    return child;
  }
  get nextSibling() {
    return this.parentElement?.children[this.parentElement.children.indexOf(this) + 1] || null;
  }
  getBoundingClientRect() { return { left: 0, width: 100 }; }
}

function icon(id) {
  const element = new Element('taskbar-app');
  element.dataset.id = id;
  return element;
}

function fixture(source) {
  const body = new Element();
  const head = new Element();
  const documentElement = new Element();
  documentElement.appendChild(head);
  documentElement.appendChild(body);
  const events = new Map();
  let observer;
  let reads = 0;
  let writes = 0;
  const data = new Map([[orderKey, JSON.stringify(['a', 'b'])]]);
  const localStorage = {
    getItem(key) { reads += 1; return data.get(key) || null; },
    setItem(key, value) { writes += 1; data.set(key, value); },
  };
  const document = {
    body, head, documentElement,
    createElement: () => new Element(),
    getElementById: (id) => [head, body, ...documentElement.querySelectorAll('*')].find((element) => element.id === id) || null,
    querySelector: (selector) => documentElement.querySelector(selector),
    querySelectorAll: (selector) => documentElement.querySelectorAll(selector),
    addEventListener(name, callback) {
      if (!events.has(name)) events.set(name, []);
      events.get(name).push(callback);
    },
  };
  const window = { addEventListener() {}, WebWindows: {} };
  const context = vm.createContext({
    window, document, localStorage, console,
    MutationObserver: class {
      constructor(callback) { observer = callback; }
      observe() {}
    },
  });
  vm.runInContext(source, context);
  return {
    body, data, window,
    dispatch(name, event = {}) { for (const callback of events.get(name) || []) callback(event); },
    mutate(records) { observer(records); },
    counters: () => ({ reads, writes }),
  };
}

const source = readFileSync(path.join(root, 'assets/js/taskbar-experience.js'), 'utf8');
const test = fixture(source);
let strip = new Element('taskbar-app-strip');
const a = icon('a');
const b = icon('b');
strip.appendChild(b);
strip.appendChild(a);
test.body.appendChild(strip);
test.dispatch('DOMContentLoaded');
assert.deepEqual(strip.children.map((element) => element.dataset.id), ['a', 'b']);
assert.ok(strip.children.every((element) => element.draggable));

const unrelated = new Element('settings-tab');
test.body.appendChild(unrelated);
const clockRecords = [{ target: unrelated, addedNodes: [{ nodeType: 3 }], removedNodes: [{ nodeType: 3 }] }];
const beforeIdle = test.counters();
for (let index = 0; index < 1000; index += 1) test.mutate(clockRecords);
const candidateIdleReads = test.counters().reads - beforeIdle.reads;
assert.equal(candidateIdleReads, 0, 'clock/window text updates do not reread taskbar storage');
const unrelatedTree = new Element('window-content');
unrelatedTree.appendChild(new Element('toolbar'));
test.mutate([{ target: test.body, addedNodes: [unrelatedTree], removedNodes: [] }]);
assert.equal(test.counters().reads, beforeIdle.reads, 'ordinary added window subtrees do not sort icons');

const c = icon('c');
strip.appendChild(c);
test.mutate([{ target: strip, addedNodes: [c], removedNodes: [] }]);
assert.deepEqual(strip.children.map((element) => element.dataset.id), ['a', 'b', 'c']);
assert.equal(c.draggable, true, 'new icons receive drag support');

test.dispatch('dragstart', { target: b });
test.dispatch('dragover', { target: a, clientX: 0, preventDefault() {} });
const beforeDragMutation = test.counters();
test.mutate([{ target: strip, addedNodes: [b], removedNodes: [b] }]);
assert.equal(test.counters().reads, beforeDragMutation.reads, 'sorting does not interrupt a drag');
test.dispatch('dragend');
assert.deepEqual(JSON.parse(test.data.get(orderKey)), ['b', 'a', 'c'], 'drag order is persisted');

const oldStrip = strip;
strip = new Element('taskbar-app-strip');
strip.appendChild(icon('c'));
strip.appendChild(icon('a'));
strip.appendChild(icon('b'));
const replacement = new Element('taskbar');
replacement.appendChild(strip);
test.body.removeChild(oldStrip);
test.body.appendChild(replacement);
test.mutate([{ target: test.body, addedNodes: [replacement], removedNodes: [oldStrip] }]);
assert.deepEqual(strip.children.map((element) => element.dataset.id), ['b', 'a', 'c'], 'replaced strips recover saved order');
assert.ok(strip.children.every((element) => element.draggable));

const baselinePath = process.argv[2];
if (baselinePath) {
  const baseline = fixture(readFileSync(path.resolve(baselinePath), 'utf8'));
  const baselineStrip = new Element('taskbar-app-strip');
  baselineStrip.appendChild(icon('a'));
  baselineStrip.appendChild(icon('b'));
  baseline.body.appendChild(baselineStrip);
  baseline.dispatch('DOMContentLoaded');
  const baselineReads = baseline.counters().reads;
  for (let index = 0; index < 1000; index += 1) baseline.mutate(clockRecords);
  console.log(JSON.stringify({ unrelatedBatches: 1000, baselineStorageReads: baseline.counters().reads - baselineReads, candidateStorageReads: candidateIdleReads }));
}
console.log('Taskbar order performance: saved order, new icons, drag persistence, strip replacement, unrelated DOM filtering OK');
