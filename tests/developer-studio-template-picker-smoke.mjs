import assert from "node:assert/strict";
import fs from "node:fs/promises";

const read = (path) => fs.readFile(new URL(`../${path}`, import.meta.url), "utf8");
const [html, css, component] = await Promise.all([
  read("developer-studio.html"),
  read("assets/css/developer-studio.css"),
  read("webwindows-vue/src/developer-studio/DeveloperStudio.vue")
]);

assert.match(html, /assets\/css\/developer-studio\.css\?v=20261024-template-picker-1/);
assert.match(html, /dist-developer-studio\/developer-studio-bundle\.css\?v=20261024-template-picker-1/);
assert.match(component, /class="studio-template-list"/);
assert.match(component, /class="studio-template-card"/);
assert.match(css, /\.studio-dialog\.studio-template-dialog\s*\{[\s\S]*?box-sizing:\s*border-box[\s\S]*?width:\s*min\(760px/);
assert.match(css, /\.studio-dialog\.studio-template-dialog \.studio-template-list\s*\{[\s\S]*?min-width:\s*0[\s\S]*?border:\s*0/);
assert.match(css, /\.studio-dialog\.studio-template-dialog \.studio-template-card\s*\{[\s\S]*?display:\s*flex[\s\S]*?min-width:\s*0/);
assert.match(css, /\.studio-dialog\.studio-template-dialog \.studio-template-content\s*\{[\s\S]*?overflow-wrap:\s*anywhere/);
assert.match(css, /\.studio-dialog\.studio-template-dialog \.studio-template-apis\s*\{[\s\S]*?flex-wrap:\s*wrap/);
assert.match(css, /@media\s*\(max-width:\s*620px\)[\s\S]*?\.studio-template-list\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\)/);

console.log("developer studio template picker smoke test passed");
