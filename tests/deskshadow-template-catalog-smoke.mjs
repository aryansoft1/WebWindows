import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { createDeskShadowStudioTemplate } from "../webwindows-vue/src/developer-studio/project/deskshadow-template.js";

// Pure data/factory checks: no browser, user records, files, or test artifacts are created.
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sampleRoot = path.join(repoRoot, "developer-samples/zhuoying-deskshadow");
let sequence = 0;
const document = {
  readyState: "loading",
  addEventListener() {},
  getElementById() { return null; },
  querySelectorAll() { return []; }
};
const window = {
  document,
  ZY: {
    util: {
      uid(prefix) { return `${prefix}_template_test_${++sequence}`; },
      statusMessage() {},
      fmtTime(seconds) { return String(seconds); }
    }
  }
};
const context = vm.createContext({ window, document, console, Blob });
for (const relative of ["js/template-catalog.js", "js/templates.js"]) {
  const source = await readFile(path.join(sampleRoot, relative), "utf8");
  new vm.Script(source, { filename: relative }).runInContext(context);
}

const catalog = window.ZY.templateCatalog;
const factory = window.ZY.templates?.createProject;
assert.ok(Array.isArray(catalog), "The template catalog should expose an array");
assert.equal(typeof factory, "function", "Templates should expose the project factory used by the editor");
assert.ok(catalog.length >= 60, `Expected at least 60 useful templates, found ${catalog.length}`);

const ratios = new Set(["16:9", "9:16", "1:1", "4:5"]);
const filters = new Set(["none", "warm", "cool", "mono", "punch", "retro"]);
const transitions = new Set(["none", "crossfade", "fadeBlack", "flashWhite"]);
const ids = new Set();
const names = new Set();
const categories = new Set();
const storyboards = new Set();
const instantiatedIds = new Set();
const approximately = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 0.000001, `${message}: ${actual} versus ${expected}`);
const plain = (value) => JSON.parse(JSON.stringify(value));
let totalScenes = 0;

function checkProject(project, template, mode) {
  assert.equal(project.format, "webwindows.zhuoying.project", `${template.id}: saved projects must use the supported format`);
  assert.equal(project.formatVersion, 1, `${template.id}: unsupported project version`);
  assert.ok(typeof project.name === "string" && project.name.trim(), `${template.id}: projects need a name`);
  assert.equal(project.settings.aspectRatio, template.aspectRatio, `${template.id}: template aspect ratio should be retained`);
  assert.equal(project.settings.templateId, template.id, `${template.id}: template provenance should survive normal project saving`);
  assert.equal(project.settings.templateMode, mode, `${template.id}: template and playable sample modes should be distinguishable`);
  assert.ok(Number.isFinite(project.settings.fps) && project.settings.fps > 0, `${template.id}: projects need a valid frame rate`);
  assert.ok(Array.isArray(project.media) && project.media.length === 0, `${template.id}: pure factory must not invent external media`);
  assert.equal(project.clips.length, template.scenes.length, `${template.id}: each scene should create one editable video slot`);
  assert.equal(project.captions.length, template.scenes.length, `${template.id}: each scene should include its sample caption`);

  const localIds = new Set();
  for (const entry of [project, ...project.clips, ...project.captions]) {
    assert.ok(typeof entry.id === "string" && entry.id.trim(), `${template.id}: every project/clip/caption needs an ID`);
    assert.ok(!localIds.has(entry.id), `${template.id}: IDs must be unique within a project`);
    assert.ok(!instantiatedIds.has(entry.id), `${template.id}: new projects must not reuse editing identities`);
    localIds.add(entry.id);
    instantiatedIds.add(entry.id);
  }

  let cursor = 0;
  template.scenes.forEach((scene, index) => {
    const clip = project.clips[index];
    const caption = project.captions[index];
    assert.equal(clip.track, "video", `${template.id}/${index}: scene slots belong on the video track`);
    assert.equal(clip.mediaId, null, `${template.id}/${index}: pure factory slots must await user media or sample generation`);
    assert.equal(clip.name, scene.title, `${template.id}/${index}: scene titles should remain editable clip names`);
    approximately(clip.start, cursor, `${template.id}/${index}: scene timing should be contiguous`);
    approximately(clip.duration, scene.duration, `${template.id}/${index}: scene duration should match the storyboard`);
    assert.equal(clip.filter, scene.filter, `${template.id}/${index}: filter instructions should be applied`);
    assert.equal(clip.transitionOut, scene.transitionOut, `${template.id}/${index}: transitions should be applied`);
    assert.ok(Number.isFinite(clip.speed) && clip.speed > 0, `${template.id}/${index}: playback speed must be usable`);
    assert.ok(Number.isFinite(clip.volume) && clip.volume >= 0 && clip.volume <= 1.5, `${template.id}/${index}: volume must be usable`);
    assert.equal(clip.templateSlot.title, scene.title, `${template.id}/${index}: scene slots should retain their replacement title`);
    assert.equal(clip.templateSlot.note, scene.note, `${template.id}/${index}: scene slots should retain their shot guidance`);
    assert.equal(caption.text, scene.caption, `${template.id}/${index}: sample caption copy should be preserved`);
    assert.ok(Number.isFinite(caption.start) && Number.isFinite(caption.end), `${template.id}/${index}: caption times must be finite`);
    assert.ok(caption.start >= clip.start && caption.end > caption.start && caption.end <= clip.start + clip.duration + 0.000001,
      `${template.id}/${index}: captions must fit inside their own scene`);
    assert.ok(Number.isFinite(caption.fontSize) && caption.fontSize > 0, `${template.id}/${index}: captions need readable sizing`);
    cursor += scene.duration;
  });
  approximately(Math.max(...project.clips.map((clip) => clip.start + clip.duration)), template.scenes.reduce((total, scene) => total + scene.duration, 0), `${template.id}: project duration should cover the complete storyboard`);
  assert.doesNotMatch(JSON.stringify(project), /blob:|https?:\/\//i, `${template.id}: templates must not ship session URLs or fetch third-party media`);
}

for (const template of catalog) {
  assert.ok(typeof template.id === "string" && /^[a-z0-9][a-z0-9-]*$/.test(template.id), "Template IDs should be stable and URL-safe");
  assert.ok(!ids.has(template.id), `Duplicate template ID: ${template.id}`);
  assert.ok(typeof template.name === "string" && template.name.trim(), `${template.id}: template names cannot be blank`);
  assert.ok(!names.has(template.name), `Template names should identify distinct use cases: ${template.name}`);
  assert.ok(typeof template.category === "string" && template.category.trim(), `${template.id}: categories cannot be blank`);
  assert.ok(typeof template.description === "string" && template.description.trim().length >= 8, `${template.id}: describe the template's use`);
  assert.ok(ratios.has(template.aspectRatio), `${template.id}: unsupported aspect ratio`);
  assert.match(template.accent, /^#[a-f\d]{6}$/i, `${template.id}: template colors should be safe CSS hex colors`);
  assert.ok(Array.isArray(template.tags) && template.tags.length >= 1 && template.tags.every((tag) => typeof tag === "string" && tag.trim()), `${template.id}: search tags should be useful strings`);
  assert.ok(Array.isArray(template.scenes) && template.scenes.length >= 4 && template.scenes.length <= 7, `${template.id}: expected 4–7 developed scenes`);
  const titles = new Set();
  for (const scene of template.scenes) {
    assert.ok(typeof scene.title === "string" && scene.title.trim(), `${template.id}: scenes need titles`);
    assert.ok(!titles.has(scene.title), `${template.id}: each scene needs a distinct role`);
    assert.ok(typeof scene.caption === "string" && scene.caption.trim(), `${template.id}: scenes need editable caption copy`);
    assert.ok(typeof scene.note === "string" && scene.note.trim().length >= 6, `${template.id}: scene guidance should explain the intended shot`);
    assert.ok(Number.isFinite(scene.duration) && scene.duration >= 2 && scene.duration <= 7, `${template.id}: scene durations should be 2–7 seconds`);
    assert.ok(filters.has(scene.filter), `${template.id}: unknown filter ${scene.filter}`);
    assert.ok(transitions.has(scene.transitionOut), `${template.id}: unknown transition ${scene.transitionOut}`);
    titles.add(scene.title);
  }
  assert.equal(template.scenes.at(-1).transitionOut, "none", `${template.id}: final scenes should not transition into missing media`);
  const storyboard = template.scenes.map((scene) => `${scene.title}|${scene.caption}`).join("\n");
  assert.ok(!storyboards.has(storyboard), `${template.id}: aspect changes alone must not be counted as new templates`);
  ids.add(template.id);
  names.add(template.name);
  categories.add(template.category);
  storyboards.add(storyboard);
  totalScenes += template.scenes.length;

  const catalogBefore = JSON.stringify(template);
  const project = factory(template.id);
  const second = factory(template.id);
  const secondBefore = JSON.stringify(second);
  checkProject(project, template, "template");
  checkProject(second, template, "template");
  checkProject(factory(template.id, "sample"), template, "sample");

  project.settings.aspectRatio = "test-mutation";
  project.clips[0].name = "test-mutation";
  project.clips[0].templateSlot.note = "test-mutation";
  project.captions[0].text = "test-mutation";
  assert.equal(JSON.stringify(second), secondBefore, `${template.id}: separate editing projects must not share mutable data`);
  assert.equal(JSON.stringify(template), catalogBefore, `${template.id}: editing a project must not mutate the template catalog`);
  assert.deepEqual(plain(factory(template.id).clips.map((clip) => clip.name)), plain(template.scenes.map((scene) => scene.title)), `${template.id}: later projects must retain their original storyboards`);
}

assert.ok(categories.size >= 12, `Expected at least 12 useful categories, found ${categories.size}`);
assert.equal(new Set(catalog.map((template) => template.aspectRatio)).size, 4, "The library should cover all supported aspect ratios");
assert.throws(() => factory("missing-template-id"), "Unknown templates should be rejected instead of creating ambiguous empty projects");

// Exercise the real Studio copy operation against local source bytes. This catches
// missing dependencies in SAMPLE_FILES without touching a service or writing files.
const previousFetch = globalThis.fetch;
let studioDependencyCount = 0;
globalThis.fetch = async (input) => {
  const url = new URL(typeof input === "string" ? input : input.url, "https://deskshadow-studio.test");
  assert.equal(url.origin, "https://deskshadow-studio.test", "Studio template copying should not fetch external source files");
  const prefix = "/developer-samples/zhuoying-deskshadow/";
  assert.ok(url.pathname.startsWith(prefix), "Studio template copying should only request the DeskShadow sample");
  const relative = decodeURIComponent(url.pathname.slice(prefix.length));
  const sourcePath = path.resolve(sampleRoot, relative);
  assert.ok(sourcePath.startsWith(sampleRoot + path.sep), "Studio source requests must stay inside the sample directory");
  const source = await readFile(sourcePath, "utf8");
  return { ok: true, status: 200, text: async () => source };
};
try {
  const studioProject = await createDeskShadowStudioTemplate();
  const files = new Map(studioProject.files.filter((entry) => entry.kind === "file").map((entry) => [entry.path, entry.content]));
  const html = files.get("index.html");
  assert.ok(typeof html === "string" && html.length > 0, "Studio projects should include their entry document");
  const relativeDependencies = new Set();
  for (const match of html.matchAll(/<(script|link)\b[^>]*>/gi)) {
    const tag = match[0];
    const isScript = match[1].toLowerCase() === "script";
    if (!isScript && !/\brel\s*=\s*["']stylesheet["']/i.test(tag)) continue;
    const attribute = isScript ? /\bsrc\s*=\s*["']([^"']+)["']/i : /\bhref\s*=\s*["']([^"']+)["']/i;
    const value = attribute.exec(tag)?.[1];
    if (!value?.startsWith("./")) continue;
    relativeDependencies.add(path.posix.normalize(value.slice(2).split(/[?#]/)[0]));
  }
  assert.ok(relativeDependencies.size > 0, "The Studio entry should reference its local application dependencies");
  for (const dependency of relativeDependencies) {
    assert.ok(files.has(dependency), `Studio copies must include the entry dependency ${dependency}`);
    assert.ok(typeof files.get(dependency) === "string" && files.get(dependency).length > 0, `Studio entry dependency ${dependency} must contain source`);
  }
  for (const required of ["TEMPLATES.md", "js/template-catalog.js", "js/sample-media.js", "js/templates.js", "styles/templates.css"]) {
    assert.ok(files.has(required) && files.get(required).length > 0, `Studio projects must include the template library source ${required}`);
  }
  studioDependencyCount = relativeDependencies.size;
} finally {
  globalThis.fetch = previousFetch;
}
console.log(`deskshadow-template-catalog-smoke: ${catalog.length} templates, ${categories.size} categories, ${totalScenes} distinct scenes; template/sample factories, isolated editing data and ${studioDependencyCount} Studio entry dependencies passed`);
