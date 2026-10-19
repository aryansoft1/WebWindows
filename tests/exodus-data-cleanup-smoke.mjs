import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { IDBFactory } from 'fake-indexeddb';

const indexedDB = new IDBFactory();
const app = { id: 'com.aryansoft.webwindows.exodus', dataManagement: { adapter: 'exodus-local-v1' } };
let gameRunning = false;
const window = { WebWindows: {}, indexedDB };
const context = vm.createContext({
  window, indexedDB, setTimeout, clearTimeout, Error, Object, String,
  navigator: { locks: { async request(name, options, callback) {
    assert.equal(name, 'webwindows:exodus:local-data-v1');
    assert.equal(options.mode, 'exclusive');
    assert.equal(options.ifAvailable, true);
    return callback(gameRunning ? null : {});
  } } },
});
vm.runInContext(await fs.readFile(new URL('../apps/exodus/data-cleanup.js', import.meta.url), 'utf8'), context);
const cleaner = window.WebWindows.exodusData;
assert.equal(cleaner.supports(app), true);
assert.equal(cleaner.supports({ id: 'another.game', dataManagement: app.dataManagement }), false);
await assert.rejects(() => cleaner.clear({ id: 'another.game' }));
assert.equal((await cleaner.clear(app)).deletedFiles, 0);
assert.equal((await indexedDB.databases()).length, 0, 'Cleanup must not create an empty database.');

const database = await new Promise((resolve, reject) => {
  const request = indexedDB.open('/userfs', 21);
  request.onupgradeneeded = () => request.result.createObjectStore('FILE_DATA');
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
const prefix = '/userfs/godot/app_userdata/出埃及记';
const gameKeys = [prefix, `${prefix}/exodus_saves/slot_1.json`, `${prefix}/exodus_saves/slot_1_preview.png`, `${prefix}/exodus_settings.json`];
const otherKeys = ['/userfs/godot/app_userdata', '/userfs/godot/app_userdata/另一个游戏/save.json', `${prefix}-other/save.json`];
await new Promise((resolve, reject) => {
  const transaction = database.transaction('FILE_DATA', 'readwrite');
  for (const key of [...gameKeys, ...otherKeys]) transaction.objectStore('FILE_DATA').put({ contents: new Uint8Array([1, 2, 3]) }, key);
  transaction.oncomplete = resolve;
  transaction.onabort = () => reject(transaction.error);
});
const keys = () => new Promise((resolve, reject) => {
  const request = database.transaction('FILE_DATA').objectStore('FILE_DATA').getAllKeys();
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
gameRunning = true;
await assert.rejects(() => cleaner.clear(app), /请先关闭/);
assert.equal((await keys()).length, gameKeys.length + otherKeys.length);
gameRunning = false;
assert.equal((await cleaner.clear(app)).deletedFiles, gameKeys.length);
assert.deepEqual((await keys()).sort(), otherKeys.sort(), 'Shared filesystem entries and sibling games must be retained.');
assert.equal((await cleaner.clear(app)).deletedFiles, 0);
database.close();
console.log('exodus-data-cleanup smoke passed: scoped deletion, active-game guard, empty database and idempotency.');
