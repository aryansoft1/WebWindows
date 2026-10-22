import assert from "node:assert/strict";
import fs from "node:fs/promises";

const manifest = JSON.parse(
  await fs.readFile(new URL("../data/apps/system-apps.json", import.meta.url), "utf8")
);
const page = await fs.readFile(new URL("../function-center.html", import.meta.url), "utf8");
const script = await fs.readFile(
  new URL("../assets/js/function-center.js", import.meta.url),
  "utf8"
);
const registry = await fs.readFile(
  new URL("../assets/js/app-registry.js", import.meta.url),
  "utf8"
);
const catalogApi = await fs.readFile(
  new URL("../api/function-catalog.asp", import.meta.url),
  "utf8"
);
const translations = await fs.readFile(
  new URL("../assets/js/tw.js", import.meta.url),
  "utf8"
);

const center = manifest.apps.find((app) => app.id === "webwindows.system.function-center");
assert.ok(center);
assert.equal(center.type, "system");
assert.equal(center.install.uninstallable, false);
assert.equal(center.placement.startMenu, true);
assert.match(page, />我的功能</);
assert.match(page, />可添加</);
assert.match(page, />系统功能</);
assert.match(page, />办公与文件</);
assert.match(page, /developerCenterEntry/);
assert.match(page, /function-center\.js\?v=20261022-uninstall-flow-1/);
assert.match(page, /tw\.js\?v=20261022-graphics-cloud-1/);
assert.match(script, /openDeveloperCenter/);
assert.match(script, /developer\.html/);
assert.match(script, /\.install\(app\.id, \{ source: "repository" \}\)/);
assert.match(script, /function requestRemoval\(app\)/);
assert.match(script, /\.uninstall\(app\.id, \{ retainData: !clearData \}\)/);
assert.match(script, /activeView = "installed"/);
assert.match(script, /已从我的功能、开始菜单和桌面移除/);
assert.match(registry, /api\/function-catalog\.asp/);
assert.match(registry, /data\/apps\/system-apps\.json/);
assert.match(registry, /catalog-cache/);
assert.match(catalogApi, /data\/apps\/system-apps\.json/);
assert.match(translations, /Cloud graphics editing, layers, text/);

console.log("function-center smoke test passed");
