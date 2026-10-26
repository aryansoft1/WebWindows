// The scope comes from trusted session identity, never from sandbox arguments.
export class ScopedAppData {
  constructor({ scope, limits, indexedDB = globalThis.indexedDB, databaseName = "webwindows-function-data-v1" }) {
    if (typeof scope !== "string" || !scope) throw new TypeError("A trusted application scope is required.");
    this.scope = scope;
    this.limits = limits;
    this.indexedDB = indexedDB;
    this.databaseName = databaseName;
    this.database = null;
  }

  async open() {
    if (!this.indexedDB) throw failure("storage-unavailable");
    if (!this.database) this.database = new Promise((resolve, reject) => {
      const request = this.indexedDB.open(this.databaseName, 1);
      request.onupgradeneeded = () => {
        const store = request.result.createObjectStore("values", { keyPath: ["scope", "key"] });
        store.createIndex("scope", "scope");
      };
      request.onerror = () => { this.database = null; reject(failure("storage-unavailable")); };
      request.onsuccess = () => {
        request.result.onversionchange = () => { request.result.close(); this.database = null; };
        resolve(request.result);
      };
    });
    return this.database;
  }

  async execute(action, params = {}) {
    const database = await this.open();
    const readOnly = action === "get" || action === "keys";
    return new Promise((resolve, reject) => {
      const transaction = database.transaction("values", readOnly ? "readonly" : "readwrite");
      const store = transaction.objectStore("values");
      let result = null, error = null;
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = transaction.onabort = () => reject(error || failure("storage-unavailable"));
      const request = store.index("scope").getAll(this.scope);
      request.onsuccess = () => {
        try {
          const rows = request.result;
          if (action === "keys") { result = rows.map((row) => row.key).sort(); return; }
          if (action === "clear") { for (const row of rows) store.delete([this.scope, row.key]); return; }
          const key = params.key;
          if (typeof key !== "string" || !key || key.length > this.limits.maximumKeyLength || /[\u0000-\u001f]/.test(key)) throw failure("invalid-params");
          const current = rows.find((row) => row.key === key);
          if (action === "get") { result = current ? JSON.parse(current.json) : null; return; }
          if (action === "remove") { store.delete([this.scope, key]); return; }
          if (action !== "set") throw failure("method-not-allowed");
          const json = JSON.stringify(params.value);
          if (json === undefined || !isJsonValue(params.value)) throw failure("invalid-params");
          const bytes = new TextEncoder().encode(json).byteLength;
          const keyBytes = new TextEncoder().encode(key).byteLength;
          const total = rows.filter((row) => row.key !== key).reduce((sum, row) => sum + row.bytes, 0) + bytes + keyBytes;
          if (bytes > this.limits.maximumDataValueBytes || total > this.limits.appDataQuotaBytes
              || (!current && rows.length >= this.limits.maximumDataKeys)) throw failure("quota-exceeded");
          store.put({ scope: this.scope, key, json, bytes: bytes + keyBytes });
        } catch (cause) { error = cause; transaction.abort(); }
      };
    });
  }

  async close() {
    const pending = this.database;
    this.database = null;
    if (pending) (await pending.catch(() => null))?.close();
  }
}

function isJsonValue(value, depth = 0) {
  if (depth > 16) return false;
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every((item) => isJsonValue(item, depth + 1));
  return Boolean(value) && Object.getPrototypeOf(value) === Object.prototype
    && Object.values(value).every((item) => isJsonValue(item, depth + 1));
}

function failure(code) { return Object.assign(new Error(code), { code }); }
