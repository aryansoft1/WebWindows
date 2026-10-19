const DATABASE = "webwindows.graphics.projects.v1";
const VERSION = 1;
const PROJECTS = "projects";
const META = "meta";

function openDatabase() {
  if (!globalThis.indexedDB) return Promise.reject(new Error("Local project storage is unavailable in this browser."));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PROJECTS)) {
        const store = db.createObjectStore(PROJECTS, { keyPath: "id" });
        store.createIndex("updatedAt", "updatedAt");
      }
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META, { keyPath: "key" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open local project storage."));
    request.onblocked = () => reject(new Error("Local project storage is busy in another window."));
  });
}

async function withStore(name, mode, operation) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(name, mode);
      const request = operation(transaction.objectStore(name));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error || request.error || new Error("Local project storage was interrupted."));
      transaction.onerror = () => reject(transaction.error || request.error || new Error("Local project storage failed."));
    });
  } finally {
    db.close();
  }
}

export async function saveProject(document) {
  const record = { ...document, updatedAt: new Date().toISOString() };
  const db = await openDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction([PROJECTS, META], "readwrite");
      transaction.objectStore(PROJECTS).put(record);
      transaction.objectStore(META).put({ key: "lastProjectId", value: record.id });
      transaction.oncomplete = resolve;
      transaction.onabort = () => reject(transaction.error || new Error("Local project storage was interrupted."));
      transaction.onerror = () => reject(transaction.error || new Error("Local project storage failed."));
    });
  } finally {
    db.close();
  }
  return record;
}

export async function loadLastProject() {
  const meta = await withStore(META, "readonly", (store) => store.get("lastProjectId"));
  if (!meta?.value) return null;
  return (await withStore(PROJECTS, "readonly", (store) => store.get(meta.value))) || null;
}

export async function listProjects() {
  const records = await withStore(PROJECTS, "readonly", (store) => store.getAll());
  return records.sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt));
}

export async function clearLastProjectIf(id) {
  const meta = await withStore(META, "readonly", (store) => store.get("lastProjectId"));
  if (meta?.value !== id) return;
  await withStore(META, "readwrite", (store) => store.delete("lastProjectId"));
}
