import * as monaco from "monaco-editor/editor/editor.api.js";
// Register services used by lazy editor contributions before Studio creates
// its standalone service collection.
import "monaco-editor/editor/common/services/treeViewsDndService.js";
import "monaco-editor/editor/contrib/codelens/browser/codeLensCache.js";
import "monaco-editor/editor/contrib/suggest/browser/suggestController.js";
import "monaco-editor/editor/contrib/hover/browser/hoverContribution.js";
import "monaco-editor/editor/contrib/parameterHints/browser/parameterHints.js";
import "monaco-editor/editor/contrib/find/browser/findController.js";
import "monaco-editor/editor/contrib/format/browser/formatActions.js";
import "monaco-editor/editor/contrib/linesOperations/browser/linesOperations.js";
import "monaco-editor/editor/contrib/comment/browser/comment.js";
import "monaco-editor/editor/contrib/contextmenu/browser/contextmenu.js";
import EditorWorker from "monaco-editor/editor/editor.worker.js?worker";
import CssWorker from "monaco-editor/language/css/css.worker.js?worker";
import HtmlWorker from "monaco-editor/language/html/html.worker.js?worker";
import JsonWorker from "monaco-editor/language/json/json.worker.js?worker";
import TypeScriptWorker from "monaco-editor/language/typescript/ts.worker.js?worker";
import "monaco-editor/language/css/monaco.contribution.js";
import "monaco-editor/language/html/monaco.contribution.js";
// Language-service contributions provide diagnostics/completion. Import the
// Monarch definitions directly so the Studio does not activate Monaco's
// full basic-language extension registry (which expects services outside the
// restricted editor.api build).
import { conf as cssLanguageConfiguration, language as cssMonarchLanguage } from "monaco-editor/languages/definitions/css/css.js";
import { conf as htmlLanguageConfiguration, language as htmlMonarchLanguage } from "monaco-editor/languages/definitions/html/html.js";
import { conf as javascriptLanguageConfiguration, language as javascriptMonarchLanguage } from "monaco-editor/languages/definitions/javascript/javascript.js";
import { conf as typescriptLanguageConfiguration, language as typescriptMonarchLanguage } from "monaco-editor/languages/definitions/typescript/typescript.js";
import { jsonDefaults } from "monaco-editor/language/json/monaco.contribution.js";
import {
  javascriptDefaults,
  typescriptDefaults,
  ScriptTarget
} from "monaco-editor/language/typescript/monaco.contribution.js";
import { selectManifestVersion } from "../manifest/manifest-version.js";

const SDK_URI = "inmemory://webwindows-sdk/webwindows-public-api-v1.d.ts";
let configuredPromise;
let manifestContracts;

self.MonacoEnvironment = {
  getWorker(_moduleId, label) {
    if (label === "json") return new JsonWorker();
    if (label === "css" || label === "scss" || label === "less") return new CssWorker();
    if (label === "html" || label === "handlebars" || label === "razor") return new HtmlWorker();
    if (label === "typescript" || label === "javascript") return new TypeScriptWorker();
    return new EditorWorker();
  }
};

export async function configureStudioMonaco() {
  if (!configuredPromise) configuredPromise = configure();
  return configuredPromise;
}

async function configure() {
  const [sdkResponse, v1Response, v2Response, permissionsResponse, servicesResponse] = await Promise.all([
    fetch("/data/sdk/webwindows-public-api-v1.d.ts", { credentials: "same-origin" }),
    fetch("/data/sdk/manifest-v1.schema.json", { credentials: "same-origin" }),
    fetch("/data/sdk/manifest-v2.schema.json", { credentials: "same-origin" }),
    fetch("/data/sdk/permissions-v1.json", { credentials: "same-origin" }),
    fetch("/data/sdk/webwindows-function-services-v1.d.ts", { credentials: "same-origin" })
  ]);
  if (!sdkResponse.ok) throw new Error("无法载入 WebWindows Public API 类型定义。");
  if (!servicesResponse.ok) throw new Error("无法载入 WebWindows Function Services 类型定义。");
  if (!v1Response.ok || !v2Response.ok || !permissionsResponse.ok) throw new Error("无法载入 Manifest 平台契约。");
  const [sdkText, manifestV1, manifestV2, permissionRegistry, servicesText] = await Promise.all([
    sdkResponse.text(), v1Response.json(), v2Response.json(), permissionsResponse.json(), servicesResponse.text()
  ]);
  manifestContracts = { schemas: { 1: manifestV1, 2: manifestV2 }, permissionRegistry };

  registerStudioTokenizers();

  monaco.editor.defineTheme("webwindows-studio-light", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6B7280", fontStyle: "italic" },
      { token: "keyword", foreground: "7C3AED", fontStyle: "bold" },
      { token: "string", foreground: "067647" },
      { token: "number", foreground: "B54708" },
      { token: "regexp", foreground: "C2410C" },
      { token: "type", foreground: "0369A1" },
      { token: "identifier", foreground: "172033" },
      { token: "delimiter.html", foreground: "2563EB" },
      { token: "metatag.html", foreground: "7C3AED" },
      { token: "tag.html", foreground: "005FB8", fontStyle: "bold" },
      { token: "attribute.name.html", foreground: "A13D00" },
      { token: "attribute.value.html", foreground: "067647" },
      { token: "tag.css", foreground: "7C3AED" },
      { token: "attribute.name.css", foreground: "005FB8" },
      { token: "attribute.value.css", foreground: "B54708" },
      { token: "attribute.value.number.css", foreground: "B54708" },
      { token: "keyword.css", foreground: "7C3AED" },
      { token: "tag", foreground: "005FB8", fontStyle: "bold" },
      { token: "attribute.name", foreground: "A13D00" },
      { token: "attribute.value", foreground: "067647" }
    ],
    colors: {
      "editor.background": "#FCFDFE",
      "editor.foreground": "#1F2937",
      "editor.lineHighlightBackground": "#F2F6FC",
      "editorLineNumber.foreground": "#9AA7B8",
      "editorLineNumber.activeForeground": "#315A8A",
      "editor.selectionBackground": "#BBD7FF80",
      "editor.inactiveSelectionBackground": "#DCE9FA80",
      "editorIndentGuide.background1": "#E5EAF1",
      "editorIndentGuide.activeBackground1": "#B8C5D6",
      "editorBracketHighlight.foreground1": "#1769E0",
      "editorBracketHighlight.foreground2": "#7C3AED",
      "editorBracketHighlight.foreground3": "#B45309"
    }
  });

  monaco.editor.defineTheme("webwindows-studio-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "91A0B5", fontStyle: "italic" },
      { token: "keyword", foreground: "C4A7FF", fontStyle: "bold" },
      { token: "string", foreground: "7EE2B8" },
      { token: "number", foreground: "F6C177" },
      { token: "regexp", foreground: "FF9E64" },
      { token: "type", foreground: "7DD3FC" },
      { token: "delimiter.html", foreground: "7CB7FF" },
      { token: "metatag.html", foreground: "C4A7FF" },
      { token: "tag.html", foreground: "79C0FF", fontStyle: "bold" },
      { token: "attribute.name.html", foreground: "FFB86C" },
      { token: "attribute.value.html", foreground: "7EE2B8" },
      { token: "tag.css", foreground: "C4A7FF" },
      { token: "attribute.name.css", foreground: "79C0FF" },
      { token: "attribute.value.css", foreground: "F6C177" },
      { token: "tag", foreground: "79C0FF", fontStyle: "bold" },
      { token: "attribute.name", foreground: "FFB86C" },
      { token: "attribute.value", foreground: "7EE2B8" }
    ],
    colors: {
      "editor.background": "#111827",
      "editor.foreground": "#D7DFEA",
      "editor.lineHighlightBackground": "#1D293B",
      "editorLineNumber.foreground": "#64748B",
      "editorLineNumber.activeForeground": "#A9C7F5",
      "editor.selectionBackground": "#245FA8AA",
      "editorIndentGuide.background1": "#263449",
      "editorIndentGuide.activeBackground1": "#52657D"
    }
  });

  javascriptDefaults.setEagerModelSync(true);
  javascriptDefaults.setDiagnosticsOptions({ noSemanticValidation: false, noSyntaxValidation: false });
  javascriptDefaults.setCompilerOptions({
    allowNonTsExtensions: true,
    allowJs: true,
    checkJs: true,
    noEmit: true,
    target: ScriptTarget.ESNext,
    lib: ["lib.es2022.d.ts", "lib.dom.d.ts"]
  });
  javascriptDefaults.addExtraLib(sdkText, SDK_URI);
  javascriptDefaults.addExtraLib(servicesText, "file:///webwindows-sdk/function-services-v1.d.ts");
  typescriptDefaults.setEagerModelSync(true);
  typescriptDefaults.setDiagnosticsOptions({ noSemanticValidation: false, noSyntaxValidation: false });
  typescriptDefaults.setCompilerOptions({
    allowNonTsExtensions: true,
    noEmit: true,
    target: ScriptTarget.ESNext,
    lib: ["lib.es2022.d.ts", "lib.dom.d.ts"]
  });
  typescriptDefaults.addExtraLib(sdkText, SDK_URI);
  typescriptDefaults.addExtraLib(servicesText, "file:///webwindows-sdk/function-services-v1.d.ts");

  configureManifestSchemaForText("{}");
  return { monaco, manifestSchemas: manifestContracts.schemas };
}

function registerStudioTokenizers() {
  const knownLanguages = new Set(monaco.languages.getLanguages().map((item) => item.id));
  for (const [id, extensions, mimetypes, configuration, language] of [
    ["html", [".html", ".htm"], ["text/html"], htmlLanguageConfiguration, htmlMonarchLanguage],
    ["css", [".css"], ["text/css"], cssLanguageConfiguration, cssMonarchLanguage],
    ["javascript", [".js"], ["text/javascript"], javascriptLanguageConfiguration, javascriptMonarchLanguage],
    ["typescript", [".ts"], ["text/typescript"], typescriptLanguageConfiguration, typescriptMonarchLanguage]
  ]) {
    if (!knownLanguages.has(id)) monaco.languages.register({ id, extensions, mimetypes });
    monaco.languages.setLanguageConfiguration(id, configuration);
    monaco.languages.setMonarchTokensProvider(id, language);
  }
}

export function configureManifestSchemaForText(text) {
  if (!manifestContracts) return null;
  const version = explicitManifestVersion(text);
  const schema = manifestContracts.schemas[version];
  const schemas = [{
    uri: manifestContracts.permissionRegistry.$id,
    fileMatch: [],
    schema: manifestContracts.permissionRegistry
  }];
  if (schema) {
    schemas.push({
      uri: schema.$id,
      fileMatch: ["**/manifest.json"],
      schema
    });
  }
  jsonDefaults.setDiagnosticsOptions({ validate: true, allowComments: false, schemas });
  return version;
}

function explicitManifestVersion(text) {
  try {
    return selectManifestVersion(JSON.parse(text));
  } catch {
    return null;
  }
}

export { monaco };
