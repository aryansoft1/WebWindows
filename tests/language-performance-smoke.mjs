import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

// Pure in-memory checks: no browser profile, network requests or test residue.
const root = fileURLToPath(new URL("..", import.meta.url));
const source = fs.readFileSync(path.join(root, "assets/js/tw.js"), "utf8");
const baselineFlag = process.argv.indexOf("--baseline");
const baselinePath = baselineFlag >= 0 ? process.argv[baselineFlag + 1] : null;
const supplements = ["i18n-shell.js", "i18n-cloud.js", "i18n-editors.js"]
  .map((file) => fs.readFileSync(path.join(root, "assets/js", file), "utf8"));

function load(languageSource) {
  const context = vm.createContext({
    window: {}, document: { addEventListener() {} },
    localStorage: { getItem: () => "jp", setItem() {} },
    navigator: {}, Node: { ELEMENT_NODE: 1 }, NodeFilter: { SHOW_TEXT: 4 },
    MutationObserver: class {}, CustomEvent: class {}
  });
  vm.runInContext(languageSource + ";globalThis.testTranslate=translateText;globalThis.testSyncIframe=syncIframeLanguage;", context);
  for (const supplement of supplements) vm.runInContext(supplement, context);
  return context;
}

const current = load(source);
const catalog = current.window.WebWindowsI18n.catalog;
const originalCatalogJson = JSON.stringify(catalog);
const referenceTranslate = (text, language) => {
  text = typeof text === "string" ? text : text == null ? "" : String(text);
  const dictionary = catalog[language];
  if (!dictionary) return text;
  const result = Object.keys(dictionary).sort((a, b) => b.length - a.length)
    .reduce((value, key) => value.split(key).join(dictionary[key]), text);
  return language === "en" && /[\u3400-\u9fff]/.test(result) ? text : result;
};

let semanticChecks = 0;
for (const language of ["tw", "en", "jp"]) {
  const keys = Object.keys(catalog[language]);
  for (const key of keys) {
    for (const sample of [key, ` ${key} `, `${key} | ${keys[(semanticChecks + 11) % keys.length]}`]) {
      assert.equal(current.testTranslate(sample, language), referenceTranslate(sample, language), `${language}: ${sample}`);
      semanticChecks += 1;
    }
  }
  for (const sample of [null, undefined, "", 123, "filename-123.xlsx", "2026/10/24 11:30"]) {
    assert.equal(current.testTranslate(sample, language), referenceTranslate(sample, language));
  }
}
assert.equal(JSON.stringify(catalog), originalCatalogJson, "translation must not mutate dictionary entries or enumeration");

for (const language of ["tw", "en", "jp"]) {
  const dictionary = catalog[language];
  const key = "__PERF_DYNAMIC_KEY__";
  assert.equal(current.testTranslate(key, language), key);
  dictionary[key] = "added-value";
  assert.equal(current.testTranslate(key, language), "added-value", "new keys invalidate cached misses");
  dictionary[key] = "updated-value";
  assert.equal(current.testTranslate(key, language), "updated-value", "entry replacements invalidate cached results");
  Object.assign(dictionary, { [key]: "assigned-value" });
  assert.equal(current.testTranslate(key, language), "assigned-value", "supplement Object.assign remains supported");
  delete dictionary[key];
  assert.equal(current.testTranslate(key, language), key, "deleting entries invalidates cached results");
  Object.defineProperty(dictionary, key, { value: "defined-value", enumerable: true, configurable: true, writable: true });
  assert.equal(current.testTranslate(key, language), "defined-value", "defineProperty remains supported");
  Object.defineProperty(dictionary, key, { value: "redefined-value" });
  assert.equal(current.testTranslate(key, language), "redefined-value");
  delete dictionary[key];
  catalog[language] = { [key]: "replacement-dictionary" };
  assert.equal(current.testTranslate(key, language), "replacement-dictionary", "replacing a whole locale keeps the public mutable contract");
  catalog[language][key] = "replacement-correction";
  assert.equal(current.testTranslate(key, language), "replacement-correction");
  catalog[language] = dictionary;
}

const child = load(source);
const parentKey = "__PERF_PARENT_MERGE__";
assert.equal(child.testTranslate(parentKey, "jp"), parentKey);
catalog.jp[parentKey] = "merged-parent-value";
const appliedLanguages = [];
child.window.setLanguage = (language) => appliedLanguages.push(language);
const iframe = { contentWindow: child.window, contentDocument: { readyState: "complete" }, addEventListener() {} };
current.testSyncIframe(iframe, "jp");
assert.equal(child.testTranslate(parentKey, "jp"), "merged-parent-value", "parent catalog propagation invalidates child cache");
assert.deepEqual(appliedLanguages, ["jp"]);
delete catalog.jp[parentKey];

for (let i = 0; i < 700; i += 1) current.testTranslate(`__PERF_UNIQUE_${i}__`, "jp");
const cacheSize = vm.runInContext("translationStates.get(languageCatalog.jp).results.size", current);
assert.ok(cacheSize <= 512, `cache must stay bounded, actual ${cacheSize}`);
current.testTranslate("X".repeat(3000), "jp");
assert.equal(vm.runInContext("translationStates.get(languageCatalog.jp).results.size", current), cacheSize,
  "large document strings are not retained");

const summary = { semanticChecks, dynamicDictionaryChecks: "passed", parentIframeMerge: "passed", cacheSize };
if (baselinePath) {
  const baseline = load(fs.readFileSync(baselinePath, "utf8"));
  assert.equal(JSON.stringify(baseline.window.WebWindowsI18n.catalog), JSON.stringify(catalog), "before/after benchmarks must use the same catalogs");
  const repeated = ["设置", "语言与区域", "当前运行环境", "运行模式", "保存失败", "从云资料打开", "取消", "确定", "2026/10/24", "Device API"];
  const measure = (runtime, samples) => {
    const start = performance.now();
    for (const sample of samples) runtime.testTranslate(sample, "jp");
    return +(performance.now() - start).toFixed(2);
  };
  for (let i = 0; i < 100; i += 1) {
    current.testTranslate(repeated[i % repeated.length], "jp");
    baseline.testTranslate(repeated[i % repeated.length], "jp");
  }
  const workloads = {
    repeatedUiLabels: Array.from({ length: 2000 }, (_, i) => repeated[i % repeated.length]),
    changingStatus: Array.from({ length: 2000 }, (_, i) => `文件名-${i}.xlsx，保存失败：${i}`)
  };
  summary.benchmark = { locale: "jp", dictionaryKeys: Object.keys(catalog.jp).length, workloads: {} };
  for (const [name, samples] of Object.entries(workloads)) {
    const beforeMs = measure(baseline, samples);
    const afterMs = measure(current, samples);
    summary.benchmark.workloads[name] = { iterations: samples.length, beforeMs, afterMs,
      reductionPercent: +((1 - afterMs / beforeMs) * 100).toFixed(2) };
  }
}
console.log(JSON.stringify(summary, null, 2));
