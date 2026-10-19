(() => {
  'use strict';
  const APP_ID = 'com.aryansoft.webwindows.exodus';
  const LOCK = 'webwindows:exodus:local-data-v1';
  const DATABASE = '/userfs';
  const STORE = 'FILE_DATA';
  const PREFIX = '/userfs/godot/app_userdata/出埃及记';

  function supports(app) {
    return app?.id === APP_ID && app.dataManagement?.adapter === 'exodus-local-v1';
  }

  async function openExistingDatabase() {
    if (!window.indexedDB) throw new Error('当前浏览器不支持本地数据清理。');
    if (typeof indexedDB.databases === 'function') {
      const databases = await indexedDB.databases();
      if (!databases.some(database => database.name === DATABASE)) return null;
    }
    return new Promise((resolve, reject) => {
      let missing = false;
      let abandoned = false;
      const request = indexedDB.open(DATABASE);
      const timer = setTimeout(() => {
        abandoned = true;
        reject(new Error('本地数据库正在使用中，请关闭游戏窗口后重试。'));
      }, 5000);
      request.onupgradeneeded = () => {
        missing = true;
        request.transaction.abort();
      };
      request.onerror = () => {
        clearTimeout(timer);
        if (missing) resolve(null);
        else reject(new Error('无法打开游戏的本地数据，数据未清理。'));
      };
      request.onsuccess = () => {
        clearTimeout(timer);
        if (abandoned) { request.result.close(); return; }
        resolve(request.result);
      };
    });
  }

  async function deleteGameFiles() {
    const database = await openExistingDatabase();
    if (!database) return { deletedFiles: 0 };
    try {
      if (!database.objectStoreNames.contains(STORE)) throw new Error('游戏数据格式无法识别，数据未清理。');
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE, 'readwrite');
        let deletedFiles = 0;
        const request = transaction.objectStore(STORE).openCursor();
        request.onsuccess = () => {
          const cursor = request.result;
          if (!cursor) return;
          const key = String(cursor.key);
          if (key === PREFIX || key.startsWith(PREFIX + '/')) {
            cursor.delete();
            deletedFiles += 1;
          }
          cursor.continue();
        };
        transaction.oncomplete = () => resolve({ deletedFiles });
        transaction.onabort = transaction.onerror = () => reject(new Error('游戏数据清理失败，未完成移除。'));
      });
    } finally { database.close(); }
  }

  async function clear(app) {
    if (!supports(app)) throw new Error('此功能不支持该数据清理方式。');
    if (!navigator.locks?.request) throw new Error('当前浏览器无法安全确认游戏是否运行，请使用最新版 Edge、Chrome 或 Firefox 清理数据。');
    return navigator.locks.request(LOCK, { mode: 'exclusive', ifAvailable: true }, async lock => {
      if (!lock) throw new Error('请先关闭本浏览器中所有“出埃及记”游戏窗口，再确认清理。');
      return deleteGameFiles();
    });
  }

  window.WebWindows = window.WebWindows || {};
  window.WebWindows.exodusData = Object.freeze({ supports, clear });
})();
