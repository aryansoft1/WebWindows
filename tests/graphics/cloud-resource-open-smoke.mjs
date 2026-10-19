import assert from "node:assert/strict";
import fs from "node:fs/promises";
import vm from "node:vm";

const read = (path) => fs.readFile(new URL(`../../${path}`, import.meta.url), "utf8");
const [resourceOpenSource, fileTypesSource, catalogText] = await Promise.all([
  read("assets/js/resource-open.js"),
  read("assets/js/file-types.js"),
  read("data/apps/system-apps.json")
]);
const catalog = JSON.parse(catalogText);
const graphics = catalog.apps.find((app) => app.id === "com.aryansoft.webwindows.graphics");
const aplay = catalog.apps.find((app) => app.id === "com.aryansoft.webwindows.aplay");
assert.ok(graphics);
assert.ok(aplay);
assert.ok(graphics.fileAssociations.some((item) => item.extensions.includes(".wwgfx")));
assert.ok(graphics.fileHandlers.some((item) => item.adapter === "cloud-graphics" && item.extensions.includes(".wwgfx")));
assert.ok(aplay.fileHandlers.some((item) => item.adapter === "cloud-media"));

const store = new Map();
const ftWindow = {
  WebWindows: {},
  localStorage: { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)), removeItem: (key) => store.delete(key) },
  addEventListener() {},
  dispatchEvent() {}
};
const ftContext = vm.createContext({
  window: ftWindow,
  localStorage: ftWindow.localStorage,
  CustomEvent: class {},
  console,
  Object,
  Array,
  String,
  JSON,
  Map,
  Promise,
  Error,
  RegExp,
  URLSearchParams
});
vm.runInContext(fileTypesSource, ftContext, { filename: "file-types.js" });
const fileTypes = ftWindow.WebWindows.fileTypes;
fileTypes.syncAppManifest(graphics);
const projectType = fileTypes.resolve({ name: "drawing.wwgfx", mimeType: "application/vnd.webwindows.graphics" });
assert.equal(projectType.id, "com.aryansoft.webwindows.graphics.project");
assert.ok(projectType.handlers.includes(graphics.id));
assert.equal(projectType.defaultHandler, graphics.id);

const launches = [];
const postedMedia = [];
const frame = {
  contentWindow: { postMessage: (message, origin) => postedMedia.push({ message, origin }) },
  addEventListener() {}
};
const mainWindow = {
  location: { origin: "https://webwindows.test", href: "https://webwindows.test/index.html" },
  WebWindowsI18n: { translate: (value) => value },
  WebWindows: {
    apps: {
      resolveResource: async (resource) => resource.name.endsWith(".wwgfx")
        ? { app: graphics, handler: { adapter: "cloud-graphics" } }
        : { app: aplay, handler: { adapter: "cloud-media" } },
      launch: async (appId, options) => { launches.push({ appId, options }); }
    }
  },
  addEventListener() {}
};
const resourceContext = vm.createContext({ window: mainWindow, document: { querySelector: () => frame }, URL, URLSearchParams, console, Object, Array, String, Math, Error, Promise });
vm.runInContext(resourceOpenSource, resourceContext, { filename: "resource-open.js" });

await mainWindow.openResource({
  protocol: "webwindows-cloud-resource",
  name: "drawing.wwgfx",
  path: "Designs/drawing.wwgfx",
  scope: "private",
  url: "/cloud/browser/private-resource.asp?op=content&path=Designs%2Fdrawing.wwgfx"
});
const graphicsLaunch = launches.at(-1);
assert.equal(graphicsLaunch.appId, graphics.id);
const graphicsUrl = new URL(graphicsLaunch.options.url, mainWindow.location.href);
assert.equal(graphicsUrl.pathname, "/apps/graphics/dist/index.html");
assert.equal(graphicsUrl.searchParams.get("source"), "cloud");
assert.equal(graphicsUrl.searchParams.get("path"), "Designs/drawing.wwgfx");
assert.equal(graphicsUrl.searchParams.get("readUrl"), "/cloud/browser/private-resource.asp?op=content&path=Designs%2Fdrawing.wwgfx");

await mainWindow.openResource({
  protocol: "webwindows-cloud-resource",
  name: "music.mp3",
  mimeType: "audio/mpeg",
  path: "Music/music.mp3",
  scope: "private",
  url: "https://webwindows.test/cloud/browser/private-resource.asp?op=content&path=Music%2Fmusic.mp3"
});
assert.equal(launches.at(-1).appId, aplay.id);
assert.equal(postedMedia.at(-1).message.type, "webwindows-aplay-open-media");
assert.equal(postedMedia.at(-1).message.media.kind, "audio");
assert.equal(postedMedia.at(-1).origin, mainWindow.location.origin);

console.log("Graphics cloud resource and production media routing smoke test passed");
