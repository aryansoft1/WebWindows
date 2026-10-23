import { createHelloWebWindowsTemplate } from "./hello-template.js";

const TEMPLATE_DEFINITIONS = [
  {
    id: "hello",
    name: "Hello WebWindows",
    description: "最小功能项目，演示 WebWindows 系统确认对话框。",
    apis: ["dialog.confirm"],
    preview: "系统对话框尚未接入隔离预览",
    create: createHelloWebWindowsTemplate
  },
  {
    id: "device-dashboard",
    name: "设备能力面板",
    description: "按 capability 检查系统、运行时、网络、电池、显示、音频、存储和电源 API。",
    apis: ["device.*", "device.battery.refresh"],
    preview: "Preview 当前仅接入 Battery Broker；其余能力会显示为不可用",
    create: createDeviceDashboardTemplate
  },
  {
    id: "cloud-files",
    name: "云文件导入与编辑",
    description: "演示云文件选择、带 revision 读取、并发安全保存和导出。",
    apis: ["fileDialog.open", "readWithRevision", "write", "saveBlob"],
    preview: "Cloud FileDialog 尚未接入隔离预览",
    create: createCloudFilesTemplate
  },
  {
    id: "dialog-form",
    name: "系统对话框表单",
    description: "演示系统 prompt、confirm、alert 和关闭活动对话框的交互流程。",
    apis: ["dialog.prompt", "dialog.confirm", "dialog.alert", "dialog.close"],
    preview: "系统对话框尚未接入隔离预览",
    create: createDialogFormTemplate
  },
  {
    id: "graphics-actions",
    name: "Graphics 应用动作",
    description: "演示在受支持的应用会话中新增图形、文本和修改所选对象。",
    apis: ["WebWindowsApplicationActionsV1.invoke", "graphics.layer.addShape", "graphics.layer.addText"],
    preview: "Application Actions 尚未接入 Studio Preview",
    create: createGraphicsActionsTemplate
  }
];

export function listDeveloperTemplates() {
  return TEMPLATE_DEFINITIONS.map(({ create: _create, ...definition }) => ({ ...definition }));
}

export function createDeveloperTemplate(templateId) {
  const template = TEMPLATE_DEFINITIONS.find((item) => item.id === templateId);
  if (!template) throw new RangeError(`Unknown Developer Studio template: ${templateId}`);
  return template.create();
}

function createDeviceDashboardTemplate() {
  return createApiTemplate({
    id: "device-dashboard",
    displayName: "设备能力面板",
    description: "展示 WebWindows Device API 的能力状态。不同设备和预览环境支持的接口会有所不同。",
    manifestVersion: 2,
    permissions: ["device.battery-status.read"],
    script: `const output = document.getElementById("output");
const refreshButton = document.getElementById("refresh");
const device = window.WebWindows?.device;

const probes = [
  { label: "系统信息", read: () => device?.system?.getInfo?.() },
  { label: "运行时", read: () => device?.runtime?.getInfo?.() },
  { label: "网络", read: () => device?.network?.getState?.() },
  { label: "电池", read: () => device?.battery?.getState?.() },
  { label: "显示", read: () => device?.display?.getInfo?.() },
  { label: "音频", read: () => device?.audio?.getVolume?.() },
  { label: "存储", read: () => device?.storage?.getState?.() },
  { label: "电源", read: () => device?.power?.getState?.() }
];

async function refresh() {
  const lines = [];
  for (const { label, read } of probes) {
    try {
      const value = await read();
      lines.push(value === undefined
        ? label + "：当前运行环境未提供此 API。"
        : label + "：\\n" + JSON.stringify(value, null, 2));
    } catch (error) {
      lines.push(label + "：" + (error.code || error.name) + " — " + error.message);
    }
  }
  output.textContent = lines.join("\\n\\n");
}

refreshButton.addEventListener("click", async () => {
  try {
    if (device?.battery?.refresh) await device.battery.refresh();
    await refresh();
  } catch (error) {
    output.textContent = (error.code || error.name) + " — " + error.message;
  }
});

refresh().catch((error) => {
  output.textContent = (error.code || error.name) + " — " + error.message;
});
`
  });
}

function createCloudFilesTemplate() {
  return createApiTemplate({
    id: "cloud-files",
    displayName: "云文件导入与编辑",
    description: "通过 WebWindows File Dialog 选择云文件、检查 revision 并保存结果。",
    script: `const statusElement = document.getElementById("status");
const editor = /** @type {HTMLTextAreaElement} */ (document.getElementById("editor"));
const fileApi = window.WebWindows?.fileDialog;
let resource = null;
let revision = null;

document.getElementById("open").addEventListener("click", async () => {
  if (!fileApi) {
    statusElement.textContent = "当前 Studio Preview 尚未接入 Cloud FileDialog；请在支持该 API 的 WebWindows 主机中运行。";
    return;
  }
  try {
    const selectedResource = await fileApi.open({
      title: "选择文本文件",
      location: "private",
      fileTypes: [{ name: "文本文件", extensions: ["txt", "md"] }],
      multiple: false
    });
    if (!selectedResource) return;
    const result = await fileApi.readWithRevision(selectedResource);
    const text = await result.blob.text();
    resource = selectedResource;
    revision = result.revision;
    editor.value = text;
    statusElement.textContent = "已载入 " + resource.name + "。";
  } catch (error) {
    statusElement.textContent = (error.code || error.name) + " — " + error.message;
  }
});

document.getElementById("save").addEventListener("click", async () => {
  if (!fileApi) {
    statusElement.textContent = "当前 Studio Preview 尚未接入 Cloud FileDialog。";
    return;
  }
  if (!editor.value.length) {
    statusElement.textContent = "请输入内容后保存。";
    return;
  }
  try {
    if (resource?.scope === "private" && resource.writeUrl && revision) {
      resource = await fileApi.write(resource, editor.value, {
        overwrite: true,
        expectedRevision: revision || undefined
      });
      revision = resource.revision || null;
      statusElement.textContent = "已保存到 " + resource.name + "。";
      return;
    }
    const saved = await fileApi.saveBlob({
      title: "导出文本",
      location: "private",
      suggestedName: "webwindows-note.txt",
      fileTypes: [{ name: "文本文件", extensions: ["txt"] }]
    }, new Blob([editor.value], { type: "text/plain;charset=utf-8" }));
    if (saved) {
      resource = saved;
      revision = saved.revision || null;
    }
    statusElement.textContent = saved ? "已导出 " + saved.name + "。" : "已取消导出。";
  } catch (error) {
    statusElement.textContent = (error.code || error.name) + " — " + error.message;
  }
});

document.getElementById("save-as").addEventListener("click", async () => {
  if (!fileApi) {
    statusElement.textContent = "当前 Studio Preview 尚未接入 Cloud FileDialog。";
    return;
  }
  if (!editor.value.length) {
    statusElement.textContent = "请输入内容后保存。";
    return;
  }
  try {
    const target = await fileApi.save({
      title: "选择保存位置",
      location: "private",
      suggestedName: "webwindows-note.txt",
      fileTypes: [{ name: "文本文件", extensions: ["txt"] }]
    });
    if (!target) return;
    resource = await fileApi.write(target, editor.value, {
      overwrite: target.overwrite === true,
      expectedRevision: target.revision || undefined
    });
    revision = resource.revision || null;
    statusElement.textContent = "已保存副本 " + resource.name + "。";
  } catch (error) {
    statusElement.textContent = (error.code || error.name) + " — " + error.message;
  }
});
`
  });
}

function createDialogFormTemplate() {
  return createApiTemplate({
    id: "dialog-form",
    displayName: "系统对话框表单",
    description: "使用 WebWindows 系统对话框完成输入、确认和反馈。",
    script: `const statusElement = document.getElementById("status");
const dialogApi = window.WebWindows?.dialog;

document.getElementById("collect").addEventListener("click", async () => {
  if (!dialogApi?.prompt || !dialogApi.confirm || !dialogApi.alert) {
    statusElement.textContent = "当前 Studio Preview 尚未接入系统对话框 API；请在 WebWindows 主机中运行。";
    return;
  }
  try {
    const name = await dialogApi.prompt("请输入名称", {
      title: "新建记录",
      placeholder: "例如：项目计划",
      defaultValue: ""
    });
    if (name === null) {
      statusElement.textContent = "已取消输入。";
      return;
    }
    const accepted = await dialogApi.confirm("保存“" + name + "”吗？", {
      title: "确认保存",
      confirmLabel: "保存",
      cancelLabel: "返回"
    });
    if (!accepted) return;
    await dialogApi.alert("已保存“" + name + "”。", { title: "完成" });
    statusElement.textContent = "最后一次确认：" + name;
  } catch (error) {
    statusElement.textContent = (error.code || error.name) + " — " + error.message;
  }
});

document.getElementById("close-dialog").addEventListener("click", () => {
  dialogApi?.close?.();
});
`
  });
}

function createGraphicsActionsTemplate() {
  return createApiTemplate({
    id: "graphics-actions",
    displayName: "Graphics 应用动作",
    description: "通过受限的 Application Actions 合约与 WebWindows Graphics 协作。",
    manifestVersion: 2,
    permissions: ["app.actions.invoke"],
    script: `const statusElement = document.getElementById("status");
const actions = window.WebWindowsApplicationActionsV1;
const targetAppId = "com.aryansoft.webwindows.graphics";

/** @param {WebWindowsPublicAPI.GraphicsApplicationActionRequest} request */
async function invoke(request) {
  if (!actions?.isSupported()) {
    statusElement.textContent = "当前运行会话没有 Application Actions 权限；请在支持的已发布应用会话中运行。";
    return;
  }
  try {
    const result = await actions.invoke(request);
    statusElement.textContent = "动作已应用，文档版本：" + result.revision;
  } catch (error) {
    statusElement.textContent = (error.code || error.name) + " — " + error.message;
  }
}

document.getElementById("add-shape").addEventListener("click", () => invoke({ targetAppId, actionId: "graphics.layer.addShape", params: {
  kind: "rect", x: 120, y: 90, width: 180, height: 110,
  fill: "#7c3aed", stroke: "#4c1d95", strokeWidth: 2
}
}));

document.getElementById("add-text").addEventListener("click", () => invoke({ targetAppId, actionId: "graphics.layer.addText", params: {
  text: "Hello Graphics", x: 140, y: 145, fontSize: 24, fill: "#ffffff"
}
}));

document.getElementById("delete-selection").addEventListener("click", () => invoke({ targetAppId, actionId: "graphics.selection.delete", params: {} }));

document.getElementById("move-selection").addEventListener("click", () => invoke({ targetAppId, actionId: "graphics.selection.setProperties", params: {
  x: 160, y: 120
}
}));
`
  });
}

function createApiTemplate({ id, displayName, description, script, manifestVersion = 1, permissions = [] }) {
  const manifest = {
    ...(manifestVersion === 2 ? { manifestVersion: 2, sdk: { apiVersion: "1" }, permissions } : {}),
    id: `com.example.${id}`,
    legacyIds: [],
    type: "application",
    name: displayName,
    description,
    category: "tools",
    version: "1.0.0",
    icon: "assets/icon.svg",
    entry: "index.html",
    install: { defaultState: "available", source: "repository", uninstallable: true },
    placement: { desktop: false, startMenu: true, startMenuGroup: "user", startMenuOrder: 100, allFunctions: true, taskbar: false },
    window: { mode: "iframe", singleton: true, width: "760px", height: "560px" }
  };
  const htmlBody = templateBody(id);
  return {
    displayName,
    files: [
      { path: "manifest.json", kind: "file", content: `${JSON.stringify(manifest, null, 2)}\n` },
      { path: "index.html", kind: "file", content: `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${displayName}</title>
  <link rel="stylesheet" href="styles/app.css">
</head>
<body>
  <main class="app-shell">
    <header><img src="assets/icon.svg" alt="" width="44" height="44"><div><h1>${displayName}</h1><p>${description}</p></div></header>
    ${htmlBody}
  </main>
  <script src="scripts/app.js"></script>
</body>
</html>
` },
      { path: "styles", kind: "directory" },
      { path: "styles/app.css", kind: "file", content: API_TEMPLATE_CSS },
      { path: "scripts", kind: "directory" },
      { path: "scripts/app.js", kind: "file", content: script },
      { path: "assets", kind: "directory" },
      { path: "assets/icon.svg", kind: "file", content: API_TEMPLATE_ICON }
    ],
    editorState: { openFiles: ["index.html", "scripts/app.js", "manifest.json"], activeFile: "scripts/app.js", recentFiles: ["scripts/app.js", "index.html", "manifest.json"] }
  };
}

function templateBody(id) {
  if (id === "device-dashboard") return `<p>逐项检查主机能力；只有当前运行环境实际提供的 API 才会显示数据。</p>
    <button id="refresh" type="button">刷新能力状态</button><pre id="output" aria-live="polite">正在检查…</pre>`;
  if (id === "cloud-files") return `<p>导入云端文本、编辑后并发安全地保存，或另存为新文件。</p>
    <div class="actions"><button id="open" type="button">导入文件</button><button id="save" type="button">保存</button><button id="save-as" type="button">另存为</button></div>
    <textarea id="editor" rows="14" aria-label="文件内容"></textarea><p id="status" role="status">尚未打开文件。</p>`;
  if (id === "dialog-form") return `<p>点击按钮开始一个由系统对话框管理的输入与确认流程。</p>
    <div class="actions"><button id="collect" type="button">创建记录</button><button id="close-dialog" type="button">关闭活动对话框</button></div><p id="status" role="status">等待操作。</p>`;
  return `<p>这些动作通过公开的 Application Actions 合约发送给 WebWindows Graphics。</p>
    <div class="actions"><button id="add-shape" type="button">添加矩形</button><button id="add-text" type="button">添加文字</button></div>
    <div class="actions"><button id="move-selection" type="button">移动所选对象</button><button id="delete-selection" type="button">删除所选对象</button></div>
    <p id="status" role="status">等待 Graphics 应用会话。</p>`;
}

const API_TEMPLATE_CSS = `:root { font-family: system-ui, sans-serif; color: #172033; background: #f4f7fb; }
body { margin: 0; min-height: 100vh; padding: 24px; box-sizing: border-box; }
.app-shell { width: min(760px, 100%); margin: 0 auto; padding: 28px; border: 1px solid #d8e0ed; border-radius: 18px; background: #fff; box-shadow: 0 18px 50px rgba(28, 45, 78, .1); }
header { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
h1 { margin: 0 0 6px; font-size: 22px; } p { color: #516077; line-height: 1.6; }
button { border: 0; border-radius: 9px; padding: 10px 16px; background: #1769e0; color: #fff; font: inherit; cursor: pointer; }
button:hover { background: #0f56c3; } .actions { display: flex; flex-wrap: wrap; gap: 10px; margin: 14px 0; }
pre, textarea { width: 100%; min-height: 180px; box-sizing: border-box; padding: 14px; border: 1px solid #d8e0ed; border-radius: 10px; background: #f8fafc; color: #172033; font: 13px/1.55 ui-monospace, monospace; white-space: pre-wrap; overflow: auto; }
textarea { resize: vertical; }`;

const API_TEMPLATE_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="28" fill="#1769e0"/>
  <path d="M31 38h28v28H31zm38 0h28v28H69zM31 76h28v28H31zm38 0h28v28H69z" fill="#fff"/>
</svg>
`;
