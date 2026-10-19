(() => {
  'use strict';
  const canvas = document.getElementById('canvas');
  const start = document.getElementById('start-button');
  const status = document.getElementById('status');
  const progress = document.getElementById('progress');
  const engine = new Engine(window.EXODUS_CONFIG);
  let running = false;
  let releaseDataLock = () => {};
  async function holdDataLock() {
    if (!navigator.locks?.request) return;
    await new Promise((resolve, reject) => {
      navigator.locks.request('webwindows:exodus:local-data-v1', { mode: 'shared' }, async () => {
        await new Promise(release => {
          releaseDataLock = release;
          resolve();
        });
      }).catch(reject);
    });
  }
  function fail(error) {
    releaseDataLock();
    console.error(error);
    document.body.dataset.gameState = 'error';
    status.textContent = `启动失败：${error instanceof Error ? error.message : String(error)}。请刷新后重试。`;
    start.hidden = true;
    progress.hidden = true;
  }
  start.addEventListener('click', async () => {
    start.disabled = true;
    const missing = Engine.getMissingFeatures({ threads: window.EXODUS_THREADS });
    if (missing.length) return fail(new Error(`浏览器缺少 ${missing.join('、')}，建议使用最新版 Edge、Chrome 或 Firefox`));
    start.hidden = true;
    progress.hidden = false;
    document.body.dataset.gameState = 'loading';
    status.textContent = '正在加载游戏……';
    try {
      await holdDataLock();
      if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
      await engine.startGame({
        onProgress(current, total) {
          if (total > 0) {
            progress.max = total;
            progress.value = current;
            status.textContent = `正在加载游戏 ${Math.min(100, Math.round(current / total * 100))}%`;
          }
        },
        onExit(code) {
          releaseDataLock();
          running = false;
          document.getElementById('start-screen').hidden = false;
          status.textContent = code === 0 ? '游戏已结束，刷新页面即可再次进入。' : '游戏意外退出，请刷新页面重试。';
          document.body.dataset.gameState = 'exited';
        },
      });
      running = true;
      document.getElementById('start-screen').hidden = true;
      progress.hidden = true;
      document.body.dataset.gameState = 'running';
      canvas.focus();
    } catch (error) { fail(error); }
  });
  canvas.addEventListener('pointerdown', () => canvas.focus());
  const help = document.getElementById('help');
  const helpButton = document.getElementById('help-button');
  helpButton.addEventListener('click', () => {
    help.hidden = !help.hidden;
    helpButton.setAttribute('aria-expanded', String(!help.hidden));
    if (help.hidden && running) canvas.focus();
  });
  document.getElementById('fullscreen-button').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      canvas.focus();
    } catch (_) { status.textContent = '当前浏览器窗口不允许全屏，可以将 WebWindows 游戏窗口最大化。'; }
  });
  document.addEventListener('fullscreenchange', () => {
    document.getElementById('fullscreen-button').textContent = document.fullscreenElement ? '退出全屏' : '全屏';
  });
})();
