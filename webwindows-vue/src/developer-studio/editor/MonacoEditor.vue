<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from "vue";

const props = defineProps({
  projectId: { type: String, required: true },
  path: { type: String, required: true },
  language: { type: String, default: "plaintext" },
  theme: { type: String, default: "light" },
  value: { type: String, default: "" },
  markers: { type: Array, default: () => [] }
});
const emit = defineEmits(["update:value", "save", "ready", "error"]);
const host = ref(null);
const loading = ref(true);
let editor;
let model;
let monaco;
let changeSubscription;
let applyingExternalValue = false;
let configureManifestSchemaForText;
let disposed = false;
const viewStates = new Map();

onMounted(async () => {
  try {
    const runtime = await import("./monaco-runtime.js");
    ({ monaco } = await runtime.configureStudioMonaco());
    if (disposed) return;
    configureManifestSchemaForText = runtime.configureManifestSchemaForText;
    model = getOrCreateModel();
    updateManifestSchema(model.getValue());
    editor = monaco.editor.create(host.value, {
      model,
      theme: props.theme === "dark" ? "webwindows-studio-dark" : "webwindows-studio-light",
      automaticLayout: true,
      minimap: { enabled: false },
      fontFamily: "Cascadia Code, Cascadia Mono, Consolas, ui-monospace, monospace",
      fontLigatures: true,
      fontSize: 13.5,
      lineHeight: 21,
      tabSize: 2,
      insertSpaces: true,
      folding: true,
      foldingHighlight: true,
      glyphMargin: true,
      lineNumbersMinChars: 3,
      scrollBeyondLastLine: false,
      wordWrap: "off",
      renderWhitespace: "selection",
      renderLineHighlight: "all",
      bracketPairColorization: { enabled: true, independentColorPoolPerBracketType: true },
      guides: { bracketPairs: true, indentation: true, highlightActiveIndentation: true },
      stickyScroll: { enabled: true, maxLineCount: 4 },
      smoothScrolling: true,
      cursorBlinking: "smooth",
      cursorSmoothCaretAnimation: "on",
      padding: { top: 8, bottom: 12 },
      suggest: {
        showStatusBar: true,
        preview: true,
        showMethods: true,
        showFunctions: true,
        showProperties: true,
        showKeywords: true,
        showSnippets: true
      },
      quickSuggestions: { other: true, comments: false, strings: true },
      suggestOnTriggerCharacters: true,
      hover: { enabled: true, delay: 250, sticky: true },
      parameterHints: { enabled: true },
      formatOnPaste: true,
      formatOnType: true,
      tabCompletion: "on",
      snippetSuggestions: "top",
      accessibilityPageSize: 20
    });
    changeSubscription = editor.onDidChangeModelContent(() => {
      const value = model.getValue();
      updateManifestSchema(value);
      if (!applyingExternalValue) emit("update:value", value);
    });
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => emit("save"));
    loading.value = false;
    updateMarkers();
    editor.focus();
    emit("ready");
  } catch (error) {
    loading.value = false;
    emit("error", error);
  }
});

watch(() => [props.projectId, props.path, props.language, props.value], () => {
  if (!editor) return;
  applyingExternalValue = true;
  try {
    const uri = modelUri();
    if (model.uri.toString() !== uri.toString()) {
      viewStates.set(model.uri.toString(), editor.saveViewState());
      model = getOrCreateModel();
      editor.setModel(model);
      editor.restoreViewState(viewStates.get(model.uri.toString()) || null);
      for (const key of viewStates.keys()) {
        if (!key.startsWith(`inmemory://webwindows-studio/${encodeURIComponent(props.projectId)}/`)) viewStates.delete(key);
      }
      editor.focus();
    } else {
      if (model.getLanguageId() !== props.language) monaco.editor.setModelLanguage(model, props.language);
      if (model.getValue() !== props.value) model.setValue(props.value);
    }
    updateManifestSchema(props.value);
    updateMarkers();
  } finally {
    applyingExternalValue = false;
  }
}, { flush: "post" });

watch(() => props.markers, updateMarkers, { deep: true });
watch(() => props.theme, (theme) => {
  if (monaco) monaco.editor.setTheme(theme === "dark" ? "webwindows-studio-dark" : "webwindows-studio-light");
});

onBeforeUnmount(() => {
  disposed = true;
  changeSubscription?.dispose();
  editor?.dispose();
});

function modelUri() {
  return monaco.Uri.parse(`inmemory://webwindows-studio/${encodeURIComponent(props.projectId)}/${props.path}`);
}

async function runAction(id) {
  if (!editor) return false;
  editor.focus();
  if (id === "undo" || id === "redo") editor.trigger("studio", id, null);
  else {
    const action = editor.getAction(id);
    if (!action || !action.isSupported()) return false;
    await action.run();
  }
  return true;
}

defineExpose({ runAction });

function getOrCreateModel() {
  // Classic scripts share globals within a project. Remove cached models from
  // other projects so eager language-service sync cannot mix their globals.
  const projectPrefix = `/${encodeURIComponent(props.projectId)}/`;
  for (const candidate of monaco.editor.getModels()) {
    if (candidate.uri.scheme === "inmemory" && candidate.uri.authority === "webwindows-studio"
        && !candidate.uri.path.startsWith(projectPrefix)) candidate.dispose();
  }
  const uri = modelUri();
  const existing = monaco.editor.getModel(uri);
  if (existing) {
    monaco.editor.setModelLanguage(existing, props.language);
    if (existing.getValue() !== props.value) existing.setValue(props.value);
    return existing;
  }
  return monaco.editor.createModel(props.value, props.language, uri);
}

function updateMarkers() {
  if (!monaco || !model) return;
  monaco.editor.setModelMarkers(model, "webwindows-manifest", props.markers.map((marker) => ({
    severity: marker.severity === "warning" ? monaco.MarkerSeverity.Warning : monaco.MarkerSeverity.Error,
    message: `${marker.path}: ${marker.message}`,
    startLineNumber: marker.line || 1,
    startColumn: marker.column || 1,
    endLineNumber: marker.endLine || marker.line || 1,
    endColumn: marker.endColumn || Math.max(2, (marker.column || 1) + 1)
  })));
}

function updateManifestSchema(value) {
  if (props.path === "manifest.json") configureManifestSchemaForText?.(value);
}
</script>

<template>
  <div class="monaco-editor-shell">
    <div ref="host" class="monaco-editor-host"></div>
    <div v-if="loading" class="editor-loading">正在载入本地编辑器…</div>
  </div>
</template>
