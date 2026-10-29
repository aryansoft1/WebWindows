import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Patch the verified production module graph without rebuilding unrelated Studio
// source. Only the DeskShadow template description and copied-file list may change.
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const taskRevision = "61cdd52";
const oldRevision = `${taskRevision}^`;
const sourceRelative = "webwindows-vue/src/developer-studio/project/deskshadow-template.js";
const defaultBaseline = ".deployment-baselines/deskshadow-templates-upload-20261030-studio";
const baselineRoot = insideRepo(process.argv[2] || defaultBaseline);
assert.ok(path.relative(repoRoot, baselineRoot).replaceAll("\\", "/").startsWith(".deployment-baselines/"), "Baseline must be a read-only directory below .deployment-baselines/.");

const modules = [
  ["cssMode", "cssMode-gNqi3vb8.js"],
  ["deterministic-builder", "deterministic-builder-DpERp4AX.js"],
  ["entry", "entry-BEqV7Xuo.js"],
  ["htmlMode", "htmlMode-DzK8KUDA.js"],
  ["jsonMode", "jsonMode-C5GnGt85.js"],
  ["lspLanguageFeatures", "lspLanguageFeatures-BME7HrqJ.js"],
  ["monaco-runtime", "monaco-runtime-BIORP6KV.js"],
  ["tsMode", "tsMode-DTL9iNy6.js"],
  ["workers", "workers-s_hEydzI.js"]
].map(([prefix, oldName]) => ({ oldName, newName: `${prefix}-deskshadow-${taskRevision}.js` }));
const expectedAdditions = ["TEMPLATES.md", "js/template-catalog.js", "js/sample-media.js", "js/templates.js", "styles/templates.css"];

function insideRepo(relative) {
  const resolved = path.resolve(repoRoot, relative);
  const fromRoot = path.relative(repoRoot, resolved);
  assert.ok(fromRoot && fromRoot !== ".." && !fromRoot.startsWith(`..${path.sep}`) && !path.isAbsolute(fromRoot), `Path must stay inside the repository: ${relative}`);
  return resolved;
}

function gitSource(revision) {
  return execFileSync("git", ["show", `${revision}:${sourceRelative}`], { cwd: repoRoot, encoding: "utf8", maxBuffer: 1024 * 1024 });
}

function metadata(source) {
  const definition = /export const deskshadowTemplateDefinition\s*=\s*\{([\s\S]*?)\n\};/.exec(source);
  assert.ok(definition, "DeskShadow template definition must be present.");
  const description = /\bdescription:\s*("(?:\\.|[^"\\])*")/.exec(definition[1]);
  const fileList = /\bconst SAMPLE_FILES\s*=\s*(\[[\s\S]*?\])\s*;/.exec(source);
  assert.ok(description && fileList, "Template metadata must use a double-quoted description and JSON SAMPLE_FILES array.");
  const result = { description: JSON.parse(description[1]), files: JSON.parse(fileList[1]) };
  assert.ok(Array.isArray(result.files) && result.files.length && result.files.every((value) => typeof value === "string" && value && !value.includes("\\") && !value.startsWith("/") && !value.split("/").includes("..")), "Template source paths must be safe relative paths.");
  assert.equal(new Set(result.files).size, result.files.length, "Template source paths must be unique.");
  return result;
}

function occurrences(text, token) { return text.split(token).length - 1; }
function replaceUnique(text, previous, next, label) {
  assert.equal(occurrences(text, previous), 1, `${label}: expected exactly one original token.`);
  return text.replace(previous, next);
}
function escaped(text) { return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

function uniqueFileArray(text, files) {
  // Vite library output formats this JSON array across lines. Permit only JSON
  // whitespace between the exact ordered quoted paths, never arbitrary JS code.
  const pattern = new RegExp("\\[\\s*" + files.map((file) => escaped(JSON.stringify(file))).join("\\s*,\\s*") + "\\s*\\]", "g");
  const matches = [...text.matchAll(pattern)];
  assert.equal(matches.length, 1, "Production entry must contain exactly one complete original SAMPLE_FILES array.");
  assert.deepEqual(JSON.parse(matches[0][0]), files, "Production file array must equal the previous source metadata.");
  return matches[0][0];
}

function renameReferences(text, reverse = false) {
  let result = text;
  for (const module of modules) {
    const from = reverse ? module.newName : module.oldName;
    const to = reverse ? module.oldName : module.newName;
    result = result.split(from).join(to);
  }
  return result;
}

async function baseline(relative) {
  const absolute = path.resolve(baselineRoot, relative);
  assert.ok(absolute.startsWith(baselineRoot + path.sep), "Baseline path escaped its directory.");
  const bytes = await readFile(absolute);
  const text = bytes.toString("utf8");
  assert.ok(Buffer.from(text, "utf8").equals(bytes), `${relative}: baseline must round-trip as UTF-8.`);
  return { bytes, text };
}

function verifyRoundTrip(restored, original, relative) {
  assert.equal(restored, original.text, `${relative}: inverse transformation changed production text.`);
  assert.ok(Buffer.from(restored, "utf8").equals(original.bytes), `${relative}: inverse transformation changed production bytes.`);
}

const oldMetadata = metadata(gitSource(oldRevision));
const newMetadata = metadata(await readFile(insideRepo(sourceRelative), "utf8"));
assert.deepEqual(newMetadata, metadata(gitSource(taskRevision)), "Working template metadata must match the reviewed task revision.");
assert.notEqual(newMetadata.description, oldMetadata.description, "This patch must update the DeskShadow description.");
assert.deepEqual(newMetadata.files.filter((file) => oldMetadata.files.includes(file)), oldMetadata.files, "The patch must preserve every previous file and its order.");
assert.deepEqual(newMetadata.files.filter((file) => !oldMetadata.files.includes(file)).sort(), [...expectedAdditions].sort(), "Only the five reviewed template dependencies may be added.");

const outputs = [];
const entryModule = modules.find((module) => module.oldName.startsWith("entry-"));
const oldDescriptionToken = JSON.stringify(oldMetadata.description);
const newDescriptionToken = JSON.stringify(newMetadata.description);
for (const module of modules) {
  const relative = `dist-developer-studio/assets/${module.oldName}`;
  const original = await baseline(relative);
  let changed = original.text;
  let oldArrayToken;
  let newArrayToken;
  if (module === entryModule) {
    oldArrayToken = uniqueFileArray(changed, oldMetadata.files);
    newArrayToken = JSON.stringify(newMetadata.files, null, oldArrayToken.includes("\n") ? 2 : undefined);
    changed = replaceUnique(changed, oldDescriptionToken, newDescriptionToken, "DeskShadow description");
    changed = replaceUnique(changed, oldArrayToken, newArrayToken, "DeskShadow SAMPLE_FILES");
  }
  changed = renameReferences(changed);
  let restored = renameReferences(changed, true);
  if (module === entryModule) {
    restored = replaceUnique(restored, newDescriptionToken, oldDescriptionToken, "Inverse DeskShadow description");
    restored = replaceUnique(restored, newArrayToken, oldArrayToken, "Inverse DeskShadow SAMPLE_FILES");
  }
  verifyRoundTrip(restored, original, relative);
  assert.ok(modules.every((item) => !changed.includes(item.oldName)), `${relative}: a reference still points to the previous module graph.`);
  outputs.push({ relative: `dist-developer-studio/assets/${module.newName}`, bytes: Buffer.from(changed, "utf8"), immutable: true });
}

const stubRelative = "dist-developer-studio/developer-studio.js";
const stub = await baseline(stubRelative);
const newStub = replaceUnique(stub.text, entryModule.oldName, entryModule.newName, "Studio entry stub");
verifyRoundTrip(replaceUnique(newStub, entryModule.newName, entryModule.oldName, "Inverse Studio entry stub"), stub, stubRelative);
outputs.push({ relative: stubRelative, bytes: Buffer.from(newStub, "utf8") });

const htmlRelative = "developer-studio.html";
const html = await baseline(htmlRelative);
const moduleTags = [...html.text.matchAll(/<script\b[^>]*>/gi)].filter((match) => /\btype\s*=\s*["']module["']/i.test(match[0]));
const entryTags = moduleTags.map((match) => ({ tag: match[0], src: /\bsrc\s*=\s*(["'])([^"']+)\1/i.exec(match[0]) })).filter((item) => item.src && /^(?:\.\/)?dist-developer-studio\/developer-studio\.js\?v=[^#]+$/.test(item.src[2]));
assert.equal(entryTags.length, 1, "Production HTML must have exactly one versioned Studio module script.");
const entryTag = entryTags[0];
const oldSrc = entryTag.src[2];
const newSrc = oldSrc.split("?")[0] + `?v=20261030-deskshadow-templates-${taskRevision}`;
const newTag = replaceUnique(entryTag.tag, oldSrc, newSrc, "Studio HTML module URL");
const newHtml = replaceUnique(html.text, entryTag.tag, newTag, "Studio HTML module tag");
verifyRoundTrip(replaceUnique(newHtml, newTag, entryTag.tag, "Inverse Studio HTML module tag"), html, htmlRelative);
outputs.push({ relative: htmlRelative, bytes: Buffer.from(newHtml, "utf8") });

// Read the production CSS for the report; it is deliberately not an output.
const css = await baseline("dist-developer-studio/developer-studio-bundle.css");
for (const output of outputs) {
  const absolute = insideRepo(output.relative);
  assert.ok(!absolute.startsWith(baselineRoot + path.sep), "Output must not overwrite the production baseline.");
  if (output.immutable) {
    try {
      const existing = await readFile(absolute);
      assert.ok(existing.equals(output.bytes), `Versioned output already exists with different bytes: ${output.relative}`);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}
// All baseline, scope and inverse-byte checks finish before writing any output.
for (const output of outputs) {
  const absolute = insideRepo(output.relative);
  await mkdir(path.dirname(absolute), { recursive: true });
  await writeFile(absolute, output.bytes);
}
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
console.log(JSON.stringify({
  taskRevision,
  previousMetadataRevision: oldRevision,
  baselineRoot: path.relative(repoRoot, baselineRoot).replaceAll("\\", "/"),
  inverseByteChecksPassed: outputs.length,
  preservedProductionCssSha256: sha256(css.bytes),
  addedTemplateFiles: expectedAdditions,
  files: outputs.map((output) => ({ path: output.relative, bytes: output.bytes.length, sha256: sha256(output.bytes) }))
}, null, 2));
