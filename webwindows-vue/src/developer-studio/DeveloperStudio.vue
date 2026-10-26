<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import FileTreeNode from "./FileTreeNode.vue";
import StudioIcon from "./StudioIcon.vue";
import MonacoEditor from "./editor/MonacoEditor.vue";
import { closeEditorTabs, cycleEditorTab, createSaveCoordinator } from "./editor/workbench-state.js";
import { workbenchText } from "./editor/workbench-labels.js";
import ManifestInspector from "./manifest/ManifestInspector.vue";
import PermissionInspector from "./permissions/PermissionInspector.vue";
import { validateManifestText } from "./manifest/manifest-validator.js";
import { selectManifestVersion } from "./manifest/manifest-version.js";
import { createDeveloperTemplate } from "./project/api-templates.js";
import { createDeskShadowStudioTemplate, DESKSHADOW_TEMPLATE_ID } from "./project/deskshadow-template.js";
import { listStudioTemplates, filterStudioTemplates, TEMPLATE_CATEGORIES, PREVIEW_STATUS_LABELS } from "./project/template-catalog.js";
import { childPath, isStudioStorageError, ProjectRepository } from "./project/project-repository.js";
import { normalizeProjectPath, parentProjectPath, projectPathName } from "./project/path-policy.js";
import { buildProjectTree, languageForPath } from "./project/tree-model.js";
import { createProjectSnapshot } from "./snapshot/project-snapshot.js";
import { loadStudioPlatformContracts } from "./validation/platform-contracts.js";
import { validateProjectSnapshot } from "./validation/project-validator.js";
import { PreviewHostClient } from "./preview/preview-host-client.js";
import { PreviewSessionController } from "./preview/preview-session-controller.js";
import { ScopedAppData } from "../shared/scoped-app-data.js";

const repository = new ProjectRepository();
const projectTemplates = listStudioTemplates();
const templateCategory = ref("all");
const templateQuery = ref("");
const filteredTemplates = computed(() => filterStudioTemplates(projectTemplates, { category: templateCategory.value, query: templateQuery.value }));
const templateCategories = [{ id: "all", name: "全部模板" }, ...TEMPLATE_CATEGORIES].map((category) => ({
  ...category, count: category.id === "all" ? projectTemplates.length : projectTemplates.filter((item) => item.category === category.id).length
}));
const projects = ref([]);
const activeProject = ref(null);
const entries = ref([]);
const selectedPath = ref("");
const openFiles = ref([]);
const activeFile = ref("");
const editorText = ref("");
const editorComponent = ref(null);
const dirtyFiles = ref(new Set());
const manifestValue = ref(null);
const manifestDiagnostics = ref([]);
const permissionRegistry = ref(null);
const brokerMethods = ref(null);
const runtimeCompatibility = ref(null);
const validationReport = ref(null);
const buildResult = ref(null);
const taskBusy = ref(false);
const previewHostFrame = ref(null);
const previewHostReady = ref(false);
const previewSession = ref(null);
const consoleEvents = ref([]);
const brokerDiagnostics = ref([]);
const bottomPanel = ref("problems");
const inspectorMode = ref("manifest");
const consoleLevel = ref("all");
const status = ref("");
const statusKind = ref("");
const storageRecoveryAvailable = ref(false);
const storageStatus = ref(repository.getStorageStatus());
const dialog = ref(null);
const explorerVisible = ref(true);
const inspectorVisible = ref(true);
const bottomPanelVisible = ref(true);
const menuOpen = ref("");
const studioTheme = ref("light");
const studioLanguage = ref("zh");
const wt = (key) => workbenchText(studioLanguage.value, key);
let dialogResolve = null;
let saveTimer = 0;
let manifestValidationSequence = 0;
let previewHostClient = null;
let previewController = null;
let fileLoadSequence = 0;
let editRevision = 0;
const fileRevisions = new Map();
const saves = createSaveCoordinator({
  write: ({ projectId, path, text }) => repository.writeTextFile(projectId, path, text),
  onSaved: ({ projectId, path, revision }) => {
    if (activeProject.value?.uuid !== projectId || fileRevisions.get(JSON.stringify([projectId, path])) !== revision) return;
    const nextDirty = new Set(dirtyFiles.value);
    nextDirty.delete(path);
    dirtyFiles.value = nextDirty;
  }
});

const tree = computed(() => buildProjectTree(entries.value));
const activeEntry = computed(() => entries.value.find((entry) => entry.path === activeFile.value));
const editorLanguage = computed(() => languageForPath(activeFile.value));
const activeMarkers = computed(() => activeFile.value === "manifest.json" ? manifestDiagnostics.value : []);
const activeManifestVersion = computed(() => selectManifestVersion(manifestValue.value));
const displayedProblems = computed(() => validationReport.value?.diagnostics || manifestDiagnostics.value.map((problem) => ({
  ruleId: "Manifest",
  severity: problem.severity,
  path: problem.path,
  message: problem.message
})));
const displayedConsoleEvents = computed(() => consoleLevel.value === "all"
  ? consoleEvents.value
  : consoleEvents.value.filter((event) => event.level === consoleLevel.value));
const workspaceClasses = computed(() => ({
  "explorer-hidden": !explorerVisible.value,
  "inspector-hidden": !inspectorVisible.value
}));
const studioClasses = computed(() => ({
  "theme-dark": studioTheme.value === "dark",
  "bottom-panel-hidden": !bottomPanelVisible.value
}));

onMounted(async () => {
  loadWorkbenchPreferences();
  window.addEventListener("keydown", handleWorkbenchShortcut);
  window.addEventListener("beforeunload", warnUnsavedChanges);
  window.addEventListener("webwindows:language-changed", syncLanguage);
  document.addEventListener("pointerdown", closeMenuOutside);
  try {
    const contracts = await loadStudioPlatformContracts();
    permissionRegistry.value = contracts.permissionRegistry;
    brokerMethods.value = {
      ...contracts.brokerMethods,
      methods: [...contracts.brokerMethods.methods, ...contracts.functionServices.methods.map((method) => ({
        id: method.id, requiredPermission: method.permission,
        consent: method.id.startsWith("filedialog.") ? "resource-scoped-grant" : "declared-own-scope",
        previewAvailability: "enabled", productionAvailability: "disabled"
      }))]
    };
    runtimeCompatibility.value = contracts.runtimeCompatibility;
    await refreshProjects();
    if (projects.value.length) await openProject(projects.value[0].uuid);
  } catch (error) {
    showError(error);
  }
});

onBeforeUnmount(() => {
  clearTimeout(saveTimer);
  window.removeEventListener("keydown", handleWorkbenchShortcut);
  window.removeEventListener("beforeunload", warnUnsavedChanges);
  window.removeEventListener("webwindows:language-changed", syncLanguage);
  document.removeEventListener("pointerdown", closeMenuOutside);
  previewController?.dispose().catch(() => {});
  flushSave().catch(showError).finally(() => repository.close());
});

function warnUnsavedChanges(event) {
  if (!dirtyFiles.value.size) return;
  event.preventDefault();
  event.returnValue = "";
}

function loadWorkbenchPreferences() {
  studioLanguage.value = localStorage.getItem("lang") || "zh";
  const savedTheme = localStorage.getItem("webwindows-developer-studio-theme");
  studioTheme.value = savedTheme === "dark" || savedTheme === "light"
    ? savedTheme
    : (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  try {
    const saved = JSON.parse(localStorage.getItem("webwindows-developer-studio-layout") || "{}");
    if (typeof saved.explorer === "boolean") explorerVisible.value = saved.explorer;
    if (typeof saved.inspector === "boolean") inspectorVisible.value = saved.inspector;
    if (typeof saved.bottom === "boolean") bottomPanelVisible.value = saved.bottom;
  } catch (_) {}
}

function persistWorkbenchLayout() {
  localStorage.setItem("webwindows-developer-studio-layout", JSON.stringify({
    explorer: explorerVisible.value,
    inspector: inspectorVisible.value,
    bottom: bottomPanelVisible.value
  }));
}

function togglePanel(panel) {
  if (panel === "explorer") explorerVisible.value = !explorerVisible.value;
  if (panel === "inspector") inspectorVisible.value = !inspectorVisible.value;
  if (panel === "bottom") bottomPanelVisible.value = !bottomPanelVisible.value;
  persistWorkbenchLayout();
  menuOpen.value = "";
}

function setStudioTheme(theme) {
  studioTheme.value = theme;
  localStorage.setItem("webwindows-developer-studio-theme", theme);
  menuOpen.value = "";
}

function setStudioLanguage(language) {
  studioLanguage.value = language;
  window.WebWindowsI18n?.setLanguage(language);
  menuOpen.value = "";
}

function syncLanguage(event) {
  studioLanguage.value = event.detail?.language || localStorage.getItem("lang") || "zh";
}

function toggleMenu(name) {
  menuOpen.value = menuOpen.value === name ? "" : name;
}

function closeMenuOutside(event) {
  if (!event.target.closest?.(".studio-menu")) menuOpen.value = "";
}

function handleWorkbenchShortcut(event) {
  if (dialog.value) return;
  const command = event.ctrlKey || event.metaKey;
  if (command && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "w") {
    event.preventDefault();
    closeFiles(activeFile.value).catch(showError);
  } else if (event.ctrlKey && !event.altKey && event.key === "Tab") {
    event.preventDefault();
    const path = cycleEditorTab(openFiles.value, activeFile.value, event.shiftKey ? -1 : 1);
    if (path) openFile(path).catch(showError);
  } else if (command && !event.altKey && event.key.toLowerCase() === "n") {
    event.preventDefault();
    createProject();
  } else if (command && !event.altKey && event.key.toLowerCase() === "s") {
    event.preventDefault();
    flushSave().then(() => showStatus("已保存。")).catch(showError);
  } else if (command && event.shiftKey && event.key.toLowerCase() === "b") {
    event.preventDefault();
    buildProject();
  } else if (command && !event.shiftKey && !event.altKey && event.key.toLowerCase() === "b") {
    event.preventDefault();
    togglePanel("explorer");
  } else if (command && !event.altKey && event.key.toLowerCase() === "j") {
    event.preventDefault();
    togglePanel("bottom");
  } else if (command && event.altKey && event.key.toLowerCase() === "i") {
    event.preventDefault();
    togglePanel("inspector");
  } else if (event.key === "F5") {
    event.preventDefault();
    if (event.shiftKey) stopPreview();
    else runPreview();
  } else if (event.key === "Escape") {
    menuOpen.value = "";
  }
}

async function refreshProjects() {
  projects.value = await repository.listProjects();
  storageStatus.value = repository.getStorageStatus();
}

async function createProject() {
  try {
    await flushSave();
    templateCategory.value = "all";
    templateQuery.value = "";
    const templateId = await openDialog({
      kind: "template",
      title: "选择功能模板",
      message: "按用途选择模板，查看所需 API、权限和当前预览支持。创建后可以编辑全部项目文件。",
      value: "hello"
    });
    if (templateId == null) return;
    const templateDefinition = projectTemplates.find((item) => item.id === templateId);
    if (!templateDefinition) throw new Error("请选择有效的功能模板。");
    const name = await askText("新建 WebWindows 功能", "项目名称", templateDefinition?.name || "新项目");
    if (name == null) return;
    if (templateId === DESKSHADOW_TEMPLATE_ID) showStatus("正在读取桌影官方样例源码…");
    const template = templateId === DESKSHADOW_TEMPLATE_ID
      ? await createDeskShadowStudioTemplate()
      : createDeveloperTemplate(templateId);
    const project = await repository.createProject({ ...template, displayName: name });
    await refreshProjects();
    await openProject(project.uuid);
    showStatus(`${template.displayName} 项目已创建。`);
  } catch (error) {
    showError(error);
  }
}

async function openProject(projectId) {
  if (!projectId) return;
  const sequence = ++fileLoadSequence;
  if (projectId === activeProject.value?.uuid) return;
  if (previewSession.value) await stopPreview();
  await flushSave();
  const [project, projectEntries] = await Promise.all([repository.getProject(projectId), repository.listEntries(projectId)]);
  const state = project.editorState || {};
  const tabs = (state.openFiles || []).filter((path) =>
    projectEntries.some((entry) => entry.path === path && entry.kind === "file"));
  const path = tabs.includes(state.activeFile) ? state.activeFile : (tabs[0] || "");
  const text = path ? await repository.readTextFile(projectId, path) : "";
  await flushSave();
  if (sequence !== fileLoadSequence) return;
  activeProject.value = project;
  entries.value = projectEntries;
  openFiles.value = tabs;
  activeFile.value = path;
  editorText.value = text;
  selectedPath.value = activeFile.value;
  dirtyFiles.value = new Set();
  invalidateBuildState();
  await loadManifestFromRepository();
  await persistEditorState();
}

async function renameProject() {
  if (!activeProject.value) return;
  const nextName = await askText("重命名项目", "新的项目名称", activeProject.value.displayName);
  if (nextName == null) return;
  try {
    activeProject.value = await repository.renameProject(activeProject.value.uuid, nextName);
    await refreshProjects();
    showStatus("项目已重命名。");
  } catch (error) {
    showError(error);
  }
}

async function deleteProject() {
  if (!activeProject.value) return;
  if (!await confirmAction("删除项目", `永久删除项目“${activeProject.value.displayName}”及其全部文件和预览应用数据吗？`)) return;
  try {
    const projectId = activeProject.value.uuid;
    if (previewSession.value) await stopPreview();
    const contracts = await loadStudioPlatformContracts();
    const appData = new ScopedAppData({ scope: "preview:" + projectId, limits: contracts.functionServices.limits });
    let dataCleared = false;
    try { await appData.execute("clear"); dataCleared = true; } catch { /* A broken browser store must not trap a workspace project. */ }
    finally { await appData.close(); }
    await repository.deleteProject(projectId);
    activeProject.value = null;
    entries.value = [];
    openFiles.value = [];
    activeFile.value = "";
    selectedPath.value = "";
    editorText.value = "";
    invalidateBuildState();
    await refreshProjects();
    if (projects.value.length) await openProject(projects.value[0].uuid);
    showStatus(dataCleared ? "项目及其应用数据已删除。" : "项目已删除；浏览器应用数据暂无法清理。");
  } catch (error) {
    showError(error);
  }
}

async function selectNode(node) {
  selectedPath.value = node.path;
  if (node.kind === "file") await openFile(node.path);
}

async function openFile(path) {
  if (!activeProject.value) return;
  const normalized = normalizeProjectPath(path);
  const sequence = ++fileLoadSequence;
  if (normalized === activeFile.value) return;
  const projectId = activeProject.value.uuid;
  await flushSave();
  const text = await repository.readTextFile(projectId, normalized);
  await flushSave();
  if (sequence !== fileLoadSequence || activeProject.value?.uuid !== projectId) return;
  if (!openFiles.value.includes(normalized)) openFiles.value.push(normalized);
  activeFile.value = normalized;
  editorText.value = text;
  selectedPath.value = normalized;
  if (normalized === "manifest.json") await refreshManifestDiagnostics(text);
  await persistEditorState();
}

async function closeFiles(path, mode = "one") {
  if (!activeProject.value || !openFiles.value.length) return;
  const projectId = activeProject.value.uuid;
  const sequence = ++fileLoadSequence;
  // A failed write leaves every tab open and keeps its unsaved indicator.
  await flushSave();
  if (sequence !== fileLoadSequence || activeProject.value?.uuid !== projectId) return;
  const next = closeEditorTabs(openFiles.value, activeFile.value, path, mode);
  const switchingFile = next.activeFile !== activeFile.value;
  const text = !switchingFile ? editorText.value
    : next.activeFile ? await repository.readTextFile(projectId, next.activeFile) : "";
  await flushSave();
  if (sequence !== fileLoadSequence || activeProject.value?.uuid !== projectId) return;
  openFiles.value = next.openFiles;
  activeFile.value = next.activeFile;
  selectedPath.value = next.activeFile;
  if (switchingFile) editorText.value = text;
  if (next.activeFile === "manifest.json") await refreshManifestDiagnostics(editorText.value);
  await persistEditorState();
}

async function editorCommand(id) {
  menuOpen.value = "";
  try {
    if (!await editorComponent.value?.runAction(id)) showStatus(wt("unsupportedAction"));
  } catch (error) {
    showError(error);
  }
}

async function loadActiveFile() {
  if (!activeProject.value || !activeFile.value) {
    editorText.value = "";
    return;
  }
  editorText.value = await repository.readTextFile(activeProject.value.uuid, activeFile.value);
  if (activeFile.value === "manifest.json") await refreshManifestDiagnostics(editorText.value);
  await nextTick();
}

function updateEditor(value) {
  editorText.value = value;
  if (!activeFile.value) return;
  dirtyFiles.value = new Set(dirtyFiles.value).add(activeFile.value);
  fileRevisions.set(JSON.stringify([activeProject.value.uuid, activeFile.value]), ++editRevision);
  invalidateBuildState();
  if (activeFile.value === "manifest.json") refreshManifestDiagnostics(value).catch(showError);
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => flushSave().catch(showError), 700);
}

async function refreshManifestDiagnostics(text) {
  const sequence = ++manifestValidationSequence;
  const result = await validateManifestText(text);
  if (sequence !== manifestValidationSequence) return;
  manifestValue.value = result.manifest;
  manifestDiagnostics.value = result.diagnostics;
}

async function loadManifestFromRepository() {
  if (!activeProject.value || !entries.value.some((entry) => entry.path === "manifest.json" && entry.kind === "file")) {
    manifestValue.value = null;
    manifestDiagnostics.value = [];
    return;
  }
  const text = activeFile.value === "manifest.json"
    ? editorText.value
    : await repository.readTextFile(activeProject.value.uuid, "manifest.json");
  await refreshManifestDiagnostics(text);
}

async function updateManifestForm(manifest) {
  if (activeFile.value !== "manifest.json") await openFile("manifest.json");
  updateEditor(`${JSON.stringify(manifest, null, 2)}\n`);
}

async function flushSave() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  if (!activeProject.value || !activeFile.value || !dirtyFiles.value.has(activeFile.value)) return;
  const projectId = activeProject.value.uuid;
  const path = activeFile.value;
  do {
    await saves.save({ projectId, path, text: editorText.value,
      revision: fileRevisions.get(JSON.stringify([projectId, path])) });
  } while (activeProject.value?.uuid === projectId && activeFile.value === path && dirtyFiles.value.has(path));
}

async function persistEditorState() {
  if (!activeProject.value) return;
  const projectId = activeProject.value.uuid;
  const sequence = fileLoadSequence;
  const recent = [activeFile.value, ...(activeProject.value.editorState?.recentFiles || [])].filter(Boolean);
  const project = await repository.saveEditorState(projectId, {
    openFiles: openFiles.value,
    activeFile: activeFile.value || null,
    recentFiles: [...new Set(recent)].slice(0, 20)
  });
  if (activeProject.value?.uuid === projectId && sequence === fileLoadSequence) activeProject.value = project;
}

function selectedParent() {
  const selected = entries.value.find((entry) => entry.path === selectedPath.value);
  if (selected?.kind === "directory") return selected.path;
  return selected?.path ? parentProjectPath(selected.path) : "";
}

async function createEntry(kind) {
  if (!activeProject.value) return;
  const label = kind === "directory" ? "目录名称" : "文件名称";
  const name = await askText(kind === "directory" ? "新建目录" : "新建文件", label, kind === "directory" ? "new-folder" : "new-file.js");
  if (name == null) return;
  try {
    const path = childPath(selectedParent(), name);
    if (kind === "directory") await repository.createDirectory(activeProject.value.uuid, path);
    else await repository.createFile(activeProject.value.uuid, path, "");
    invalidateBuildState();
    entries.value = await repository.listEntries(activeProject.value.uuid);
    selectedPath.value = path;
    if (kind === "file") await openFile(path);
  } catch (error) {
    showError(error);
  }
}

async function renameSelectedEntry() {
  const selected = entries.value.find((entry) => entry.path === selectedPath.value);
  if (!selected || !activeProject.value) return;
  const name = await askText("重命名", "新的名称", projectPathName(selected.path));
  if (name == null) return;
  try {
    await flushSave();
    const target = childPath(parentProjectPath(selected.path), name);
    await repository.renameEntry(activeProject.value.uuid, selected.path, target);
    invalidateBuildState();
    entries.value = await repository.listEntries(activeProject.value.uuid);
    activeProject.value = await repository.getProject(activeProject.value.uuid);
    openFiles.value = activeProject.value.editorState.openFiles;
    activeFile.value = activeProject.value.editorState.activeFile || "";
    selectedPath.value = target;
    await loadActiveFile();
  } catch (error) {
    showError(error);
  }
}

async function deleteSelectedEntry() {
  const selected = entries.value.find((entry) => entry.path === selectedPath.value);
  if (!selected || !activeProject.value) return;
  if (!await confirmAction("删除文件或目录", `删除“${selected.path}”${selected.kind === "directory" ? "及其全部内容" : ""}吗？`)) return;
  try {
    await repository.deleteEntry(activeProject.value.uuid, selected.path);
    invalidateBuildState();
    entries.value = await repository.listEntries(activeProject.value.uuid);
    activeProject.value = await repository.getProject(activeProject.value.uuid);
    openFiles.value = activeProject.value.editorState.openFiles;
    activeFile.value = activeProject.value.editorState.activeFile || "";
    selectedPath.value = activeFile.value;
    await loadActiveFile();
  } catch (error) {
    showError(error);
  }
}

function showStatus(message) {
  status.value = message;
  statusKind.value = "";
  window.setTimeout(() => { if (status.value === message) status.value = ""; }, 2400);
}

function showError(error) {
  console.error("[DeveloperStudio]", error);
  storageRecoveryAvailable.value = isStudioStorageError(error) && error.recoverable !== false;
  status.value = error?.message || "操作失败。";
  statusKind.value = "error";
}

async function repairProjectStorage() {
  const confirmed = await confirmAction(
    "修复 Developer Studio 项目存储",
    "这将永久删除当前浏览器中的所有 Developer Studio 项目和文件，并重新创建独立工作区。不会删除其他 WebWindows 数据。继续吗？"
  );
  if (!confirmed) return;
  try {
    await repository.resetStorage();
    activeProject.value = null;
    projects.value = [];
    entries.value = [];
    openFiles.value = [];
    activeFile.value = "";
    selectedPath.value = "";
    editorText.value = "";
    storageRecoveryAvailable.value = false;
    await refreshProjects();
    showStatus("Developer Studio 项目存储已重建，可以重新创建功能。");
  } catch (error) {
    showError(error);
  }
}

async function createCurrentSnapshot() {
  if (!activeProject.value) throw new Error("请先打开项目。");
  await flushSave();
  return createProjectSnapshot(repository, activeProject.value.uuid);
}

async function validateProject() {
  if (taskBusy.value) return;
  taskBusy.value = true;
  try {
    const snapshot = await createCurrentSnapshot();
    const contracts = await loadStudioPlatformContracts();
    validationReport.value = await validateProjectSnapshot(snapshot, { contracts });
    buildResult.value = null;
    showStatus(validationReport.value.passed ? "项目验证通过。" : `验证发现 ${validationReport.value.errorCount} 个错误。`);
  } catch (error) {
    showError(error);
  } finally {
    taskBusy.value = false;
  }
}

async function buildProject() {
  if (taskBusy.value) return;
  taskBusy.value = true;
  try {
    const snapshot = await createCurrentSnapshot();
    const contracts = await loadStudioPlatformContracts();
    const { buildProjectPackage } = await import("./build/deterministic-builder.js");
    buildResult.value = await buildProjectPackage(snapshot, { contracts });
    validationReport.value = buildResult.value.validationReport;
    showStatus(buildResult.value.artifactReady ? "确定性 ZIP 构建完成。" : "构建被验证错误阻止。");
  } catch (error) {
    showError(error);
  } finally {
    taskBusy.value = false;
  }
}

async function exportBuild() {
  if (!buildResult.value?.artifactReady || !buildResult.value.zipBytes) return;
  const identity = buildResult.value.manifestIdentity;
  const baseName = `${identity?.id || "webwindows-function"}-${identity?.version || "build"}`.replace(/[^a-z0-9._-]+/gi, "-");
  const blob = new Blob([buildResult.value.zipBytes], { type: "application/zip" });
  const fileDialog = window.WebWindows?.fileDialog;
  if (typeof fileDialog?.saveBlob !== "function") {
    throw new Error("当前 WebWindows 环境不支持保存到云资料。");
  }
  try {
    const resource = await fileDialog.saveBlob({
      title: "将 WebWindows 功能包保存到云资料",
      suggestedName: `${baseName}.zip`,
      extensions: ["zip"],
      purpose: "developer-studio-build-export",
      location: "private"
    }, blob);
    if (resource) showStatus(`功能包已保存到云资料：${resource.path}`);
  } catch (error) {
    showError(error);
  }
}

function invalidateBuildState() {
  validationReport.value = null;
  buildResult.value = null;
}

async function connectPreviewHost() {
  previewHostReady.value = false;
  previewController?.dispose().catch(() => {});
  previewHostClient = new PreviewHostClient({
    onConsole: (event) => {
      const active = previewSession.value || previewController?.activeSession;
      if (!active || event?.sessionId !== active.sessionId || event?.snapshotId !== active.snapshotId) return;
      consoleEvents.value = [...consoleEvents.value, event].slice(-1000);
    },
    onState: (event) => {
      if (!previewSession.value || event?.sessionId !== previewSession.value.sessionId) return;
      previewSession.value = { ...previewSession.value, state: event.state };
    }
  });
  previewController = new PreviewSessionController({
    hostClient: previewHostClient,
    onBrokerDiagnostic: (diagnostic) => {
      brokerDiagnostics.value = [...brokerDiagnostics.value, diagnostic].slice(-500);
    }
  });
  try {
    await previewHostClient.connect(previewHostFrame.value);
    previewHostReady.value = true;
  } catch (error) {
    showError(error);
  }
}

async function runPreview({ reload = false } = {}) {
  if (taskBusy.value || !previewController || !previewHostReady.value) return;
  taskBusy.value = true;
  try {
    brokerDiagnostics.value = [];
    const snapshot = await createCurrentSnapshot();
    const contracts = await loadStudioPlatformContracts();
    const result = reload && previewSession.value
      ? await previewController.reload(snapshot, { contracts })
      : await previewController.run(snapshot, { contracts });
    validationReport.value = result.validationReport;
    buildResult.value = null;
    bottomPanel.value = result.started ? "console" : "problems";
    inspectorMode.value = "preview";
    if (!result.started) {
      showStatus(`Developer Preview 被 ${result.validationReport.errorCount} 个验证错误阻止。`);
      return;
    }
    previewSession.value = result.session;
    showStatus(reload ? "Developer Preview 已从新 Snapshot 重新加载。" : "Developer Preview 已启动。");
  } catch (error) {
    showError(error);
  } finally {
    taskBusy.value = false;
  }
}

async function stopPreview() {
  if (!previewController || !previewSession.value) return;
  try {
    await previewController.stop(previewSession.value.sessionId);
    previewSession.value = null;
    brokerDiagnostics.value = [];
    showStatus("Developer Preview 已停止，会话凭据已撤销。");
  } catch (error) {
    showError(error);
  }
}

function clearConsole() {
  consoleEvents.value = [];
}

function clearBrokerDiagnostics() {
  previewController?.clearBrokerDiagnostics();
  brokerDiagnostics.value = [];
}

function consoleMessage(event) {
  return event.arguments.map((value) => typeof value === "string" ? value : JSON.stringify(value)).join(" ");
}

function openProblem(problem) {
  const entry = entries.value.find((candidate) => candidate.kind === "file"
    && (problem.path === candidate.path || problem.path?.startsWith(`${candidate.path}$`)));
  if (entry) openFile(entry.path).catch(showError);
}

function askText(title, message, value) {
  return openDialog({ kind: "text", title, message, value });
}

function confirmAction(title, message) {
  return openDialog({ kind: "confirm", title, message, value: "" });
}

function openDialog(options) {
  if (dialogResolve) dialogResolve(null);
  dialog.value = { ...options };
  return new Promise((resolve) => { dialogResolve = resolve; });
}

function finishDialog(result) {
  if (dialog.value?.kind === "template" && result !== null && !projectTemplates.some((item) => item.id === result)) return;
  const resolve = dialogResolve;
  dialogResolve = null;
  dialog.value = null;
  resolve?.(result);
}

function updateTemplateFilter(category = templateCategory.value) {
  templateCategory.value = category;
  if (dialog.value?.kind === "template" && !filteredTemplates.value.some((item) => item.id === dialog.value.value)) {
    dialog.value.value = filteredTemplates.value[0]?.id || "";
  }
}
</script>

<template>
  <main class="developer-studio" :class="studioClasses" @click.self="menuOpen = ''">
    <header class="studio-toolbar">
      <div class="studio-brand"><strong>Developer Studio</strong><span>WebWindows Function IDE</span></div>
      <div class="toolbar-group project-actions">
        <button class="primary" type="button" @click="createProject">＋ 新建功能</button>
        <select
          aria-label="打开项目"
          :value="activeProject?.uuid || ''"
          @change="openProject($event.target.value).catch(showError)"
        >
          <option value="" disabled>打开项目…</option>
          <option v-for="project in projects" :key="project.uuid" :value="project.uuid">
            {{ project.displayName }}
          </option>
        </select>
        <button type="button" :disabled="!activeProject" @click="renameProject">重命名</button>
        <button type="button" :disabled="!activeProject" @click="deleteProject">删除</button>
      </div>
      <span class="toolbar-spacer"></span>
      <div class="toolbar-group run-actions">
        <button type="button" :disabled="!activeProject || taskBusy" @click="validateProject">✓ 验证</button>
        <button class="build-button" type="button" :disabled="!activeProject || taskBusy" @click="buildProject">构建</button>
        <button class="run-button" type="button" :disabled="!activeProject || taskBusy || !previewHostReady" @click="runPreview()">▶ 运行</button>
        <button type="button" title="重新运行 (F5)" :disabled="!previewSession || taskBusy" @click="runPreview({ reload: true })">↻</button>
        <button type="button" title="停止 (Shift+F5)" :disabled="!previewSession" @click="stopPreview">■</button>
      </div>
      <div class="toolbar-group panel-toolbar" aria-label="面板管理">
        <button type="button" :class="{ active: explorerVisible }" title="显示/隐藏项目资源管理器 (Ctrl+B)" @click="togglePanel('explorer')"><StudioIcon name="explorer" /></button>
        <button type="button" :class="{ active: bottomPanelVisible }" title="显示/隐藏底部面板 (Ctrl+J)" @click="togglePanel('bottom')"><StudioIcon name="panel" /></button>
        <button type="button" :class="{ active: inspectorVisible }" title="显示/隐藏检查器 (Ctrl+Alt+I)" @click="togglePanel('inspector')"><StudioIcon name="inspector" /></button>
      </div>
    </header>

    <nav class="studio-menubar" aria-label="Developer Studio 菜单栏">
      <div class="studio-menu">
        <button type="button" @click="toggleMenu('file')">文件</button>
        <div v-if="menuOpen === 'file'" class="studio-menu-popup">
          <button type="button" @click="menuOpen = ''; createProject()"><span>新建功能</span><kbd>Ctrl+N</kbd></button>
          <button type="button" :disabled="!activeProject" @click="menuOpen = ''; flushSave().then(() => showStatus('已保存。')).catch(showError)"><span>保存</span><kbd>Ctrl+S</kbd></button>
          <button type="button" :disabled="!buildResult?.artifactReady" @click="menuOpen = ''; exportBuild()"><span>导出到云资料</span></button>
          <div class="menu-separator"></div>
          <div data-i18n-ignore>
          <button type="button" :disabled="!activeFile" @click="menuOpen = ''; closeFiles(activeFile).catch(showError)"><span>{{ wt('closeSaved') }}</span><kbd>Ctrl+W</kbd></button>
          <button type="button" :disabled="openFiles.length < 2" @click="menuOpen = ''; closeFiles(activeFile, 'others').catch(showError)"><span>{{ wt('closeOthers') }}</span></button>
          <button type="button" :disabled="!openFiles.length" @click="menuOpen = ''; closeFiles(activeFile, 'all').catch(showError)"><span>{{ wt('closeAll') }}</span></button>
          </div>
        </div>
      </div>
      <div class="studio-menu">
        <button type="button" @click="toggleMenu('edit')">编辑</button>
        <div v-if="menuOpen === 'edit'" class="studio-menu-popup">
          <button type="button" :disabled="!activeProject" @click="menuOpen = ''; createEntry('file')"><span>新建文件</span></button>
          <button type="button" :disabled="!activeProject" @click="menuOpen = ''; createEntry('directory')"><span>新建目录</span></button>
          <button type="button" :disabled="!selectedPath" @click="menuOpen = ''; renameSelectedEntry()"><span>重命名所选项</span></button>
          <div class="menu-separator"></div>
          <div data-i18n-ignore>
          <button type="button" :disabled="!activeFile" @click="editorCommand('undo')"><span>{{ wt('undo') }}</span><kbd>Ctrl+Z</kbd></button>
          <button type="button" :disabled="!activeFile" @click="editorCommand('redo')"><span>{{ wt('redo') }}</span><kbd>Ctrl+Shift+Z</kbd></button>
          <button type="button" :disabled="!activeFile" @click="editorCommand('actions.find')"><span>{{ wt('find') }}</span><kbd>Ctrl+F</kbd></button>
          <button type="button" :disabled="!activeFile" @click="editorCommand('editor.action.startFindReplaceAction')"><span>{{ wt('replace') }}</span><kbd>Ctrl+H</kbd></button>
          <div class="menu-separator"></div>
          <button type="button" :disabled="!activeFile" @click="editorCommand('editor.action.triggerSuggest')"><span>{{ wt('suggest') }}</span><kbd>Ctrl+Space</kbd></button>
          <button type="button" :disabled="!activeFile" @click="editorCommand('editor.action.triggerParameterHints')"><span>{{ wt('parameterHints') }}</span><kbd>Ctrl+Shift+Space</kbd></button>
          <button type="button" :disabled="!activeFile" @click="editorCommand('editor.action.formatDocument')"><span>{{ wt('formatDocument') }}</span><kbd>Shift+Alt+F</kbd></button>
          <button type="button" :disabled="!activeFile" @click="editorCommand('editor.action.formatSelection')"><span>{{ wt('formatSelection') }}</span><kbd>Ctrl+K Ctrl+F</kbd></button>
          <button type="button" :disabled="!activeFile" @click="editorCommand('editor.action.trimTrailingWhitespace')"><span>{{ wt('trimWhitespace') }}</span></button>
          <button type="button" :disabled="!activeFile" @click="editorCommand('editor.action.commentLine')"><span>{{ wt('toggleComment') }}</span><kbd>Ctrl+/</kbd></button>
          </div>
        </div>
      </div>
      <div class="studio-menu">
        <button type="button" @click="toggleMenu('view')">视图</button>
        <div v-if="menuOpen === 'view'" class="studio-menu-popup">
          <button type="button" @click="togglePanel('explorer')"><span>{{ explorerVisible ? '隐藏' : '显示' }}项目资源管理器</span><kbd>Ctrl+B</kbd></button>
          <button type="button" @click="togglePanel('bottom')"><span>{{ bottomPanelVisible ? '隐藏' : '显示' }}底部面板</span><kbd>Ctrl+J</kbd></button>
          <button type="button" @click="togglePanel('inspector')"><span>{{ inspectorVisible ? '隐藏' : '显示' }}检查器</span><kbd>Ctrl+Alt+I</kbd></button>
          <div class="menu-separator"></div>
          <button type="button" @click="setStudioTheme('light')"><span>浅色主题</span><span>{{ studioTheme === 'light' ? '✓' : '' }}</span></button>
          <button type="button" @click="setStudioTheme('dark')"><span>深色主题</span><span>{{ studioTheme === 'dark' ? '✓' : '' }}</span></button>
        </div>
      </div>
      <div class="studio-menu">
        <button type="button" @click="toggleMenu('build')">构建</button>
        <div v-if="menuOpen === 'build'" class="studio-menu-popup">
          <button type="button" :disabled="!activeProject || taskBusy" @click="menuOpen = ''; validateProject()"><span>验证项目</span></button>
          <button type="button" :disabled="!activeProject || taskBusy" @click="menuOpen = ''; buildProject()"><span>构建功能包</span><kbd>Ctrl+Shift+B</kbd></button>
        </div>
      </div>
      <div class="studio-menu">
        <button type="button" @click="toggleMenu('run')">运行</button>
        <div v-if="menuOpen === 'run'" class="studio-menu-popup">
          <button type="button" :disabled="!activeProject || taskBusy || !previewHostReady" @click="menuOpen = ''; runPreview()"><span>运行预览</span><kbd>F5</kbd></button>
          <button type="button" :disabled="!previewSession" @click="menuOpen = ''; stopPreview()"><span>停止预览</span><kbd>Shift+F5</kbd></button>
        </div>
      </div>
      <div class="studio-menu">
        <button type="button" @click="toggleMenu('language')">语言</button>
        <div v-if="menuOpen === 'language'" class="studio-menu-popup">
          <button v-for="item in [{ id: 'zh', name: '简体中文' }, { id: 'tw', name: '繁體中文' }, { id: 'en', name: 'English' }, { id: 'jp', name: '日本語' }]" :key="item.id" type="button" @click="setStudioLanguage(item.id)"><span>{{ item.name }}</span><span>{{ studioLanguage === item.id ? '✓' : '' }}</span></button>
        </div>
      </div>
      <span class="menubar-spacer"></span>
      <span class="menubar-hint">WebWindows 专用开发环境</span>
    </nav>

    <section v-if="activeProject" class="studio-main" :class="workspaceClasses">
      <aside v-show="explorerVisible" class="explorer-panel">
        <div class="panel-heading">
          <span>项目 · {{ activeProject.displayName }}</span>
          <div class="panel-actions">
            <button type="button" title="新建文件" aria-label="新建文件" @click="createEntry('file')"><StudioIcon name="file-add" /></button>
            <button type="button" title="新建目录" aria-label="新建目录" @click="createEntry('directory')"><StudioIcon name="folder-add" /></button>
            <button type="button" title="重命名" aria-label="重命名" :disabled="!selectedPath" @click="renameSelectedEntry"><StudioIcon name="rename" /></button>
            <button type="button" title="删除" aria-label="删除" :disabled="!selectedPath" @click="deleteSelectedEntry"><StudioIcon name="delete" /></button>
          </div>
        </div>
        <div class="file-tree">
          <FileTreeNode
            v-for="node in tree"
            :key="node.path"
            :node="node"
            :selected-path="selectedPath"
            @select="selectNode"
          />
        </div>
      </aside>

      <section class="editor-workbench">
        <nav class="editor-tabs" role="tablist" aria-label="打开的文件 (Ctrl+Tab 切换)">
          <div
            v-for="path in openFiles"
            :key="path"
            class="editor-tab"
            data-i18n-ignore
            :class="{ active: path === activeFile }"
            :data-path="path"
            :title="path"
            @auxclick.middle.prevent="closeFiles(path).catch(showError)"
          >
            <button type="button" role="tab" class="editor-tab-label" :aria-selected="path === activeFile" :aria-label="path" @click="openFile(path).catch(showError)">
              <span>{{ projectPathName(path) }}</span>
              <span v-if="dirtyFiles.has(path)" class="dirty-dot" :aria-label="wt('unsaved')">•</span>
            </button>
            <button type="button" class="editor-tab-close" :aria-label="`${wt('closeSaved')}: ${path}`" :title="wt('closeSaved')" @click="closeFiles(path).catch(showError)">×</button>
          </div>
        </nav>
        <div class="editor-host">
          <MonacoEditor
            ref="editorComponent"
            v-if="activeEntry?.kind === 'file'"
            :project-id="activeProject.uuid"
            :path="activeFile"
            :language="editorLanguage"
            :value="editorText"
            :markers="activeMarkers"
            :theme="studioTheme"
            @update:value="updateEditor"
            @save="flushSave().then(() => showStatus('已保存。')).catch(showError)"
            @error="showError"
          />
          <div v-else class="empty-editor">
            <h2>选择文件开始编辑</h2>
            <p data-i18n-ignore>{{ wt('emptyHint') }}</p>
          </div>
        </div>
        <footer class="editor-statusbar">
          <span class="status-path">{{ activeFile || '未选择文件' }}</span>
          <span class="status-spacer"></span>
          <button type="button" data-i18n-ignore class="editor-status-action" :disabled="!activeFile" :title="`${wt('suggest')} (Ctrl+Space)`" @click="editorCommand('editor.action.triggerSuggest')">{{ wt('suggest') }}</button>
          <button type="button" data-i18n-ignore class="editor-status-action" :disabled="!activeFile" :title="`${wt('formatDocument')} (Shift+Alt+F)`" @click="editorCommand('editor.action.formatDocument')">{{ wt('format') }}</button>
          <span data-i18n-ignore>{{ wt(dirtyFiles.size ? 'unsaved' : 'autosave') }}</span>
          <span>Spaces: 2</span>
          <span>UTF-8</span>
          <span>{{ editorLanguage }}</span>
        </footer>
      </section>

      <aside v-show="inspectorVisible" class="inspector-panel">
        <div class="panel-heading">
          <span>检查器</span>
          <div class="panel-switcher">
            <button type="button" :class="{ active: inspectorMode === 'manifest' }" @click="inspectorMode = 'manifest'">清单</button>
            <button type="button" :class="{ active: inspectorMode === 'permissions' }" @click="inspectorMode = 'permissions'">权限</button>
            <button type="button" :class="{ active: inspectorMode === 'preview' }" @click="inspectorMode = 'preview'">预览</button>
          </div>
        </div>
        <div v-show="inspectorMode === 'manifest'" class="inspector-content">
          <h2>Manifest {{ activeManifestVersion === 2 ? 'v2' : activeManifestVersion === 1 ? 'v1' : 'unsupported' }}</h2>
          <p class="project-uuid">项目 UUID：{{ activeProject.uuid }}</p>
          <ManifestInspector
            :manifest="manifestValue"
            :diagnostics="manifestDiagnostics"
            :language="studioLanguage"
            :permission-registry="permissionRegistry"
            :broker-methods="brokerMethods"
            @update:manifest="updateManifestForm($event).catch(showError)"
            @open-json="openFile('manifest.json').catch(showError)"
          />
          <section class="build-inspector">
            <h3>验证结果</h3>
            <p v-if="!validationReport">尚未创建 Snapshot 验证。</p>
            <dl v-else>
              <div><dt>结果</dt><dd>{{ validationReport.passed ? '通过' : '阻止' }}</dd></div>
              <div><dt>错误</dt><dd>{{ validationReport.errorCount }}</dd></div>
              <div><dt>警告</dt><dd>{{ validationReport.warningCount }}</dd></div>
              <div><dt>文件</dt><dd>{{ validationReport.packageFacts.fileCount }}</dd></div>
              <div><dt>字节</dt><dd>{{ validationReport.packageFacts.unpackedBytes }}</dd></div>
            </dl>
            <template v-if="buildResult">
              <h3>构建结果</h3>
              <p v-if="!buildResult.artifactReady" class="build-blocked">验证未通过，没有生成可发布 ZIP。</p>
              <dl v-else>
                <div><dt>大小</dt><dd>{{ buildResult.zipSize }} 字节</dd></div>
                <div><dt>文件</dt><dd>{{ buildResult.fileCount }}</dd></div>
                <div class="hash-row"><dt>SHA-256</dt><dd>{{ buildResult.sha256 }}</dd></div>
              </dl>
              <button type="button" :disabled="!buildResult.artifactReady" @click="exportBuild">保存 ZIP 到云资料</button>
            </template>
          </section>
        </div>
        <div v-show="inspectorMode === 'permissions'" class="inspector-content">
          <h2>权限检查器</h2>
          <PermissionInspector
            :manifest="manifestValue"
            :permission-registry="permissionRegistry"
            :broker-methods="brokerMethods"
            :runtime-compatibility="runtimeCompatibility"
            :decisions="brokerDiagnostics"
          />
        </div>
        <div v-show="inspectorMode === 'preview'" class="preview-inspector">
          <div class="preview-session-banner">
            <strong>开发者预览</strong>
            <span v-if="previewSession">{{ previewSession.state }} · {{ previewSession.snapshotId }}</span>
            <span v-else>无活动会话</span>
          </div>
          <iframe
            ref="previewHostFrame"
            class="preview-host-frame"
            src="developer-preview-host.html?v=20260829-1"
            title="Trusted Developer Preview Host"
            referrerpolicy="no-referrer"
            @load="connectPreviewHost"
          ></iframe>
        </div>
      </aside>
    </section>

    <section v-else class="empty-workspace studio-main">
      <h2>创建第一个 WebWindows 功能</h2>
      <p>项目保存在独立 IndexedDB 工作区，不会写入正式安装或功能目录。</p>
      <button class="primary" type="button" @click="createProject">选择模板新建功能</button>
    </section>

    <section v-if="storageRecoveryAvailable" class="storage-recovery" role="alert">
      <div>
        <strong>项目存储需要修复</strong>
        <span>仅在错误持续出现时使用；修复会删除此浏览器中的 Developer Studio 项目。</span>
      </div>
      <button type="button" @click="repairProjectStorage">修复项目存储</button>
    </section>

    <section v-show="bottomPanelVisible" class="problems-panel">
      <div class="bottom-tabs">
        <button type="button" :class="{ active: bottomPanel === 'problems' }" @click="bottomPanel = 'problems'">问题 <span>{{ displayedProblems.length }}</span></button>
        <button type="button" :class="{ active: bottomPanel === 'console' }" @click="bottomPanel = 'console'">控制台 <span>{{ consoleEvents.length }}</span></button>
        <button type="button" :class="{ active: bottomPanel === 'broker' }" @click="bottomPanel = 'broker'">权限诊断 <span>{{ brokerDiagnostics.length }}</span></button>
        <span class="bottom-spacer"></span>
        <span
          v-if="storageStatus.degraded"
          class="storage-mode-badge"
          title="IndexedDB 不可用；项目正在使用容量受限的隔离 localStorage 工作区。"
        >⚠ 本地兼容存储</span>
        <template v-if="bottomPanel === 'console'">
          <select v-model="consoleLevel" aria-label="控制台级别">
            <option value="all">全部级别</option>
            <option v-for="level in ['log', 'info', 'warn', 'error', 'debug']" :key="level" :value="level">{{ level }}</option>
          </select>
          <button type="button" @click="clearConsole">清除</button>
        </template>
        <button v-else-if="bottomPanel === 'broker'" type="button" @click="clearBrokerDiagnostics">清除</button>
      </div>
      <template v-if="bottomPanel === 'problems'">
        <div v-if="!displayedProblems.length" class="problems-empty">当前 Snapshot 未发现问题。</div>
        <button
          v-for="(problem, index) in displayedProblems"
          :key="`${problem.ruleId}:${problem.path}:${index}`"
          type="button"
          class="problem-row"
          @click="openProblem(problem)"
        >
          <span class="problem-severity" :class="problem.severity">{{ problem.ruleId }}</span>
          <code>{{ problem.path }}</code>
          <span>{{ problem.message }}</span>
        </button>
      </template>
      <template v-else-if="bottomPanel === 'console'">
        <div v-if="!displayedConsoleEvents.length" class="problems-empty">当前开发者预览尚无控制台输出。</div>
        <div v-for="event in displayedConsoleEvents" :key="`${event.sessionId}:${event.sequence}`" class="console-row" :class="event.level">
          <time>{{ event.timestamp }}</time>
          <strong>{{ event.level }}</strong>
          <span>{{ consoleMessage(event) }}</span>
          <code>{{ event.snapshotId }}</code>
        </div>
      </template>
      <template v-else>
        <div v-if="!brokerDiagnostics.length" class="problems-empty">当前预览尚无 Broker 权限诊断。</div>
        <div v-for="(item, index) in brokerDiagnostics" :key="`${item.sessionId}:${item.requestId}:${index}`" class="broker-row">
          <time>{{ item.timestamp }}</time>
          <code>{{ item.method || 'protocol' }}</code>
          <span>{{ item.permission || '—' }}</span>
          <span>已声明：{{ item.declared == null ? '不适用' : item.declared ? '是' : '否' }}</span>
          <span>策略：{{ item.policyDecision }}</span>
          <span>授权：{{ item.grantState || '不适用' }}</span>
          <span>能力：{{ item.capabilityState }}</span>
          <strong :class="item.finalDecision">{{ item.denialReason || item.resultCategory }}</strong>
        </div>
      </template>
    </section>

    <div v-if="status" class="studio-status" :class="statusKind" role="status">{{ status }}</div>

    <div v-if="dialog" class="studio-dialog-backdrop" @keydown.esc="finishDialog(dialog.kind === 'confirm' ? false : null)">
      <form class="studio-dialog" :class="{ 'studio-template-dialog': dialog.kind === 'template' }" @submit.prevent="finishDialog(dialog.kind === 'confirm' ? true : dialog.value)">
        <h2>{{ dialog.title }}</h2>
        <p>{{ dialog.message }}</p>
        <template v-if="dialog.kind === 'template'">
          <label class="studio-template-search">
            <span>搜索模板</span>
            <input v-model="templateQuery" type="search" placeholder="名称、功能或 API" @input="updateTemplateFilter()">
          </label>
          <nav class="studio-template-categories" aria-label="模板分类">
            <button v-for="category in templateCategories" :key="category.id" type="button"
              :class="{ active: templateCategory === category.id }" :aria-pressed="templateCategory === category.id"
              @click="updateTemplateFilter(category.id)">{{ category.name }} <span>{{ category.count }}</span></button>
          </nav>
        </template>
        <fieldset v-if="dialog.kind === 'template' && filteredTemplates.length" class="studio-template-list">
          <legend class="template-picker-label">项目模板</legend>
          <div class="studio-template-grid">
          <label v-for="item in filteredTemplates" :key="item.id" class="studio-template-card" :class="{ selected: dialog.value === item.id }">
            <input v-model="dialog.value" type="radio" name="project-template" :value="item.id">
            <span class="studio-template-content">
              <strong>{{ item.name }}</strong>
              <span class="studio-template-status" :class="item.previewStatus">{{ PREVIEW_STATUS_LABELS[item.previewStatus] }}</span>
              <span>{{ item.description }}</span>
              <span class="studio-template-apis"><code v-for="api in item.apis" :key="api">{{ api }}</code></span>
              <small class="studio-template-permissions">权限：{{ item.permissionIds?.join('、') || '无需额外权限' }}</small>
              <small>{{ item.preview }}</small>
            </span>
          </label>
          </div>
        </fieldset>
        <p v-else-if="dialog.kind === 'template'" class="studio-template-empty">没有符合条件的模板，请更换分类或搜索词。</p>
        <input
          v-if="dialog.kind === 'text'"
          v-model="dialog.value"
          aria-label="输入值"
          autofocus
        >
        <div class="studio-dialog-actions">
          <button type="button" @click="finishDialog(dialog.kind === 'confirm' ? false : null)">取消</button>
          <button class="primary" type="submit" :disabled="dialog.kind === 'template' && !dialog.value">{{ dialog.kind === 'confirm' ? '确认' : '继续' }}</button>
        </div>
      </form>
    </div>
  </main>
</template>
