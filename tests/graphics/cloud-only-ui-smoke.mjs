import assert from "node:assert/strict";
import fs from "node:fs/promises";

const read = (path) => fs.readFile(new URL(`../../${path}`, import.meta.url), "utf8");
const [html, main, theme, manifest] = await Promise.all([
  read("apps/graphics/index.html"),
  read("apps/graphics/src/main.js"),
  read("apps/graphics/src/theme.css"),
  read("data/apps/system-apps.json").then(JSON.parse)
]);

const graphics = manifest.apps.find((app) => app.id === "com.aryansoft.webwindows.graphics");
assert.equal(graphics?.name, "Graphics");
assert.equal(graphics?.version, "2.1.0");
assert.match(html, /<title>Graphics<\/title>/u);
assert.match(html, /data-i18n=["']cloudReady["']/u);
assert.doesNotMatch(html, /offlineReady/u);

assert.doesNotMatch(html, /<input\b[^>]*\btype\s*=\s*["']file["']/iu);
for (const forbidden of [
  "open-local", "save-local", "localOpenInput", "imageOpenInput",
  "downloadBlob", "link.download", "showOpenFilePicker", "showSaveFilePicker"
]) {
  assert.equal(html.includes(forbidden) || main.includes(forbidden), false, `native file path remains: ${forbidden}`);
}
assert.doesNotMatch(main, /document\.createElement\(["']a["']\)/u);

for (const action of ["new", "open-cloud", "save-cloud", "undo", "redo", "export"]) {
  assert.match(html, new RegExp(`data-action=["']${action}["']`, "u"), `missing compact top action: ${action}`);
}
assert.match(html, /class=["'][^"']*document-status[^"']*["']/u);

const drawingToolButtons = html.match(/<button\b[^>]*data-tool=["'][^"']+["'][^>]*>[\s\S]*?<\/button>/gu) || [];
assert.equal(drawingToolButtons.length, 6);
for (const button of drawingToolButtons) assert.match(button, /<svg\b/u);
assert.match(html, /<button\b[^>]*data-action=["']add-image["'][^>]*><svg\b/u);

assert.match(main, /async function openCloud\(\)[\s\S]*files\.open\([\s\S]*location:\s*["']private["']/u);
assert.match(main, /async function saveCloud\(\)[\s\S]*files\.save\([\s\S]*files\.write\(/u);
assert.match(main, /async function addCloudImage\(\)[\s\S]*files\.open\([\s\S]*files\.read\(/u);
assert.match(main, /async function exportCanvas\(\)[\s\S]*files\.saveBlob\(/u);
assert.match(main, /key\.toLowerCase\(\) === ["']s["'][\s\S]*saveCloud\(\)\.catch/u);

assert.match(theme, /@media\s*\(max-width:\s*720px\)[\s\S]*?\.inspector\s*\{[^}]*position:\s*static/iu);
assert.doesNotMatch(theme, /@media\s*\(max-width:\s*720px\)[\s\S]*?\.inspector\s*\{[^}]*position:\s*fixed/iu);

console.log("Graphics compact cloud-only UI smoke test passed");
