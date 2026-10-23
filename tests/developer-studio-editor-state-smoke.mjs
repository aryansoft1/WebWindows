import assert from "node:assert/strict";
import {
  closeEditorTabs,
  cycleEditorTab,
  createSaveCoordinator
} from "../webwindows-vue/src/developer-studio/editor/workbench-state.js";
import { workbenchText } from "../webwindows-vue/src/developer-studio/editor/workbench-labels.js";

assert.equal(workbenchText("en-US", "formatDocument"), "Format Document");
assert.equal(workbenchText("zh_Hant", "closeSaved"), "儲存並關閉分頁");
assert.equal(workbenchText("ja-JP", "undo"), "元に戻す");
assert.equal(workbenchText("unknown", "closeAll"), "关闭全部标签");

const tabs = Object.freeze(["index.html", "scripts/app.js", "styles/app.css"]);
assert.deepEqual(closeEditorTabs(tabs, "scripts/app.js", "scripts/app.js"), {
  openFiles: ["index.html", "styles/app.css"], activeFile: "styles/app.css"
});
assert.deepEqual(closeEditorTabs(tabs, "styles/app.css", "styles/app.css"), {
  openFiles: ["index.html", "scripts/app.js"], activeFile: "scripts/app.js"
});
assert.deepEqual(closeEditorTabs(tabs, "scripts/app.js", "index.html"), {
  openFiles: ["scripts/app.js", "styles/app.css"], activeFile: "scripts/app.js"
});
assert.deepEqual(closeEditorTabs(["index.html"], "index.html", "index.html"), {
  openFiles: [], activeFile: ""
});
assert.deepEqual(closeEditorTabs(tabs, "index.html", "scripts/app.js", "others"), {
  openFiles: ["scripts/app.js"], activeFile: "scripts/app.js"
});
assert.deepEqual(closeEditorTabs(tabs, "index.html", "index.html", "all"), {
  openFiles: [], activeFile: ""
});
assert.deepEqual(closeEditorTabs(tabs, "scripts/app.js", "missing.js"), {
  openFiles: [...tabs], activeFile: "scripts/app.js"
});
assert.deepEqual(closeEditorTabs(tabs, "scripts/app.js", "missing.js", "others"), {
  openFiles: [...tabs], activeFile: "scripts/app.js"
});
assert.deepEqual(tabs, ["index.html", "scripts/app.js", "styles/app.css"]);
assert.equal(cycleEditorTab(tabs, "index.html", 1), "scripts/app.js");
assert.equal(cycleEditorTab(tabs, "styles/app.css", 1), "index.html");
assert.equal(cycleEditorTab(tabs, "index.html", -1), "styles/app.css");
assert.equal(cycleEditorTab(tabs, "missing.js", 1), "index.html");
assert.equal(cycleEditorTab(tabs, "missing.js", -1), "styles/app.css");
assert.equal(cycleEditorTab([], "", 1), "");

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

// A later edit cannot overtake an older in-flight write to the same file.
const releaseFirstWrite = deferred();
const firstWriteStarted = deferred();
const writes = [];
const saved = [];
const coordinator = createSaveCoordinator({
  async write(captured) {
    writes.push(captured);
    if (captured.revision === 1) {
      firstWriteStarted.resolve();
      await releaseFirstWrite.promise;
    }
    return captured.revision;
  },
  onSaved(captured) { saved.push(captured); }
});
const mutableInput = { projectId: "project-a", path: "scripts/app.js", text: "old", revision: 1 };
const firstSave = coordinator.save(mutableInput);
mutableInput.text = "changed outside the queue";
mutableInput.revision = 99;
const secondSave = coordinator.save({ projectId: "project-a", path: "scripts/app.js", text: "new", revision: 2 });
await firstWriteStarted.promise;
assert.deepEqual(writes.map(({ revision }) => revision), [1]);
assert.equal(writes[0].text, "old");
assert.equal(Object.isFrozen(writes[0]), true);
assert.deepEqual(saved, []);
releaseFirstWrite.resolve();
assert.deepEqual(await Promise.all([firstSave, secondSave]), [1, 2]);
assert.deepEqual(writes.map(({ text }) => text), ["old", "new"]);
assert.deepEqual(saved.map(({ revision }) => revision), [1, 2]);
assert.equal(saved[0], writes[0]);

// Identical paths in separate projects must not block or share a save queue.
const releaseProjectA = deferred();
const projectAStarted = deferred();
const projectBWrites = [];
const independent = createSaveCoordinator({
  async write(captured) {
    if (captured.projectId === "project-a" && captured.revision === 1) {
      projectAStarted.resolve();
      await releaseProjectA.promise;
    }
    if (captured.projectId === "project-b") projectBWrites.push(captured.text);
  }
});
const projectASave = independent.save({ projectId: "project-a", path: "index.html", text: "A", revision: 1 });
const projectBSave = independent.save({ projectId: "project-b", path: "index.html", text: "B", revision: 1 });
await projectAStarted.promise;
await projectBSave;
assert.deepEqual(projectBWrites, ["B"]);
releaseProjectA.resolve();
await projectASave;

// A failed write stays failed, never signals success, and permits the next save.
const failureSaved = [];
const failureWrites = [];
const retryable = createSaveCoordinator({
  async write(captured) {
    failureWrites.push(captured.revision);
    if (captured.revision === 1) throw new Error("simulated storage failure");
  },
  onSaved(captured) { failureSaved.push(captured.revision); }
});
const failed = retryable.save({ projectId: "project-a", path: "index.html", text: "old", revision: 1 });
const failureCheck = assert.rejects(failed, /simulated storage failure/);
const recovered = retryable.save({ projectId: "project-a", path: "index.html", text: "new", revision: 2 });
await Promise.all([failureCheck, recovered]);
assert.deepEqual(failureWrites, [1, 2]);
assert.deepEqual(failureSaved, [2]);

console.log("developer studio editor state smoke tests passed");
