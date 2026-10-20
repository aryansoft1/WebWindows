import "./style.css";
import { LocalActionRegistry } from "./actions.js";
import { renderImage } from "./export-image.js";
import {
  cloneDocument, createDocument, decodeProject, displaySize, encodeProject, History,
  imageAdjustments, makeId, normalizeDimensions, resolveImageCrop, validateDocument
} from "./model.js";
import { loadLastProject, saveProject } from "./storage.js";
import { GraphicsStage } from "./stage.js";
import { startApplicationActionsBridge } from "./application-actions.js";

const messages = {
  zh: {
    new: "新建", newDocument: "新建画布", documentName: "名称", width: "宽度", height: "高度", openLocal: "打开项目", openCloud: "从云资料打开", saveLocal: "保存项目", saveCloud: "保存到云资料", export: "导出图像", saved: "已保存", unsaved: "正在保存…", saving: "保存中…", layers: "图层", properties: "属性", apply: "应用", shortcuts: "快捷键", undo: "撤销", redo: "重做", deleteSelection: "删除所选对象", fit: "适合窗口", offlineReady: "离线可编辑", select: "选择", rectangle: "矩形", ellipse: "椭圆", line: "直线", brush: "画笔", text: "文字", addImage: "插入图像", fillColor: "填充颜色", strokeColor: "描边颜色", addLayer: "新建图层", moveUp: "上移图层", moveDown: "下移图层", deleteLayer: "删除图层", cancel: "取消", create: "创建", fill: "填充", stroke: "描边", lock: "锁定", unlock: "解锁", show: "显示", hide: "隐藏", renameLayer: "重命名图层", noSelection: "选择一个对象以编辑属性。", noSelectionDelete: "请先选择一个对象。", askText: "输入要放置的文字：", confirmNew: "当前更改已自动保存。仍要新建画布吗？", confirmOpen: "当前更改已自动保存。仍要打开另一个项目吗？", projectOpened: "项目已打开", projectSaved: "项目已下载", cloudOpened: "已从云资料打开项目", cloudSaved: "项目已保存到云资料", imageAdded: "图像已插入", exported: "图像已导出", cloudUnavailable: "云资料对话框当前不可用。", cloudTooLarge: "项目超过云资料 15 MB 限制。请下载到本机。", noProject: "没有找到本机恢复项目。", invalidImage: "请选择 PNG、JPEG 或 WebP 图像（最大 15 MB）。", imageTooLarge: "图像像素或文件大小超出限制。", exportFailed: "无法导出该图像。", saveFailed: "自动保存失败。请检查浏览器空间并下载项目备份。", operationFailed: "操作失败：{reason}", onlyOneLayer: "文档至少需要保留一个图层。", layerLocked: "该图层已锁定。", welcome: "新建或打开一个项目开始编辑。", systemTheme: "切换浅色/深色主题", emptyLayer: "空图层", notSavedYet: "正在准备本机恢复…"
  },
  tw: {
    new: "新增", newDocument: "新增畫布", documentName: "名稱", width: "寬度", height: "高度", openLocal: "開啟專案", openCloud: "從雲端資料開啟", saveLocal: "儲存專案", saveCloud: "儲存到雲端資料", export: "匯出影像", saved: "已儲存", unsaved: "正在儲存…", saving: "儲存中…", layers: "圖層", properties: "屬性", apply: "套用", shortcuts: "快速鍵", undo: "復原", redo: "重做", deleteSelection: "刪除所選物件", fit: "符合視窗", offlineReady: "可離線編輯", select: "選取", rectangle: "矩形", ellipse: "橢圓", line: "直線", brush: "筆刷", text: "文字", addImage: "插入影像", fillColor: "填滿色彩", strokeColor: "描邊色彩", addLayer: "新增圖層", moveUp: "上移圖層", moveDown: "下移圖層", deleteLayer: "刪除圖層", cancel: "取消", create: "建立", fill: "填滿", stroke: "描邊", lock: "鎖定", unlock: "解除鎖定", show: "顯示", hide: "隱藏", renameLayer: "重新命名圖層", noSelection: "選取物件以編輯屬性。", noSelectionDelete: "請先選取物件。", askText: "輸入要放置的文字：", confirmNew: "目前變更已自動儲存。仍要新增畫布嗎？", confirmOpen: "目前變更已自動儲存。仍要開啟其他專案嗎？", projectOpened: "專案已開啟", projectSaved: "專案已下載", cloudOpened: "已從雲端資料開啟專案", cloudSaved: "專案已儲存到雲端資料", imageAdded: "影像已插入", exported: "影像已匯出", cloudUnavailable: "雲端資料對話框目前無法使用。", cloudTooLarge: "專案超過雲端資料 15 MB 限制。請下載到本機。", noProject: "找不到本機復原專案。", invalidImage: "請選擇 PNG、JPEG 或 WebP 影像（最大 15 MB）。", imageTooLarge: "影像像素或檔案大小超出限制。", exportFailed: "無法匯出此影像。", saveFailed: "自動儲存失敗。請檢查瀏覽器空間並下載專案備份。", operationFailed: "操作失敗：{reason}", onlyOneLayer: "文件至少需要保留一個圖層。", layerLocked: "此圖層已鎖定。", welcome: "新增或開啟專案以開始編輯。", systemTheme: "切換淺色/深色主題", emptyLayer: "空圖層", notSavedYet: "正在準備本機復原…"
  },
  en: {
    new: "New", newDocument: "New document", documentName: "Name", width: "Width", height: "Height", openLocal: "Open project", openCloud: "Open from cloud", saveLocal: "Save project", saveCloud: "Save to cloud", export: "Export image", saved: "Saved", unsaved: "Saving…", saving: "Saving…", layers: "Layers", properties: "Properties", apply: "Apply", shortcuts: "Shortcuts", undo: "Undo", redo: "Redo", deleteSelection: "Delete selection", fit: "Fit", offlineReady: "Editing works offline", select: "Select", rectangle: "Rectangle", ellipse: "Ellipse", line: "Line", brush: "Brush", text: "Text", addImage: "Add image", fillColor: "Fill color", strokeColor: "Stroke color", addLayer: "Add layer", moveUp: "Move layer up", moveDown: "Move layer down", deleteLayer: "Delete layer", cancel: "Cancel", create: "Create", fill: "Fill", stroke: "Stroke", lock: "Lock", unlock: "Unlock", show: "Show", hide: "Hide", renameLayer: "Rename layer", noSelection: "Select an object to edit its properties.", noSelectionDelete: "Select an object first.", askText: "Enter the text to place:", confirmNew: "Current changes are saved automatically. Create a new canvas anyway?", confirmOpen: "Current changes are saved automatically. Open another project anyway?", projectOpened: "Project opened", projectSaved: "Project downloaded", cloudOpened: "Project opened from cloud", cloudSaved: "Project saved to cloud", imageAdded: "Image added", exported: "Image exported", cloudUnavailable: "The cloud file dialog is unavailable.", cloudTooLarge: "The project exceeds the 15 MB cloud limit. Download it locally instead.", noProject: "No local recovery project was found.", invalidImage: "Choose a PNG, JPEG, or WebP image (up to 15 MB).", imageTooLarge: "The image exceeds the pixel or file size limit.", exportFailed: "This image could not be exported.", saveFailed: "Automatic saving failed. Check browser storage and download a project backup.", operationFailed: "Operation failed: {reason}", onlyOneLayer: "A document must keep at least one layer.", layerLocked: "This layer is locked.", welcome: "Create or open a project to start editing.", systemTheme: "Toggle light or dark theme", emptyLayer: "Empty layer", notSavedYet: "Preparing local recovery…"
  },
  jp: {
    new: "新規", newDocument: "新しいキャンバス", documentName: "名前", width: "幅", height: "高さ", openLocal: "プロジェクトを開く", openCloud: "クラウドから開く", saveLocal: "プロジェクトを保存", saveCloud: "クラウドに保存", export: "画像を書き出す", saved: "保存済み", unsaved: "保存中…", saving: "保存中…", layers: "レイヤー", properties: "プロパティ", apply: "適用", shortcuts: "ショートカット", undo: "元に戻す", redo: "やり直し", deleteSelection: "選択したオブジェクトを削除", fit: "全体表示", offlineReady: "オフラインで編集できます", select: "選択", rectangle: "四角形", ellipse: "楕円", line: "直線", brush: "ブラシ", text: "テキスト", addImage: "画像を追加", fillColor: "塗りの色", strokeColor: "線の色", addLayer: "レイヤーを追加", moveUp: "レイヤーを上へ", moveDown: "レイヤーを下へ", deleteLayer: "レイヤーを削除", cancel: "キャンセル", create: "作成", fill: "塗り", stroke: "線", lock: "ロック", unlock: "ロック解除", show: "表示", hide: "非表示", renameLayer: "レイヤー名を変更", noSelection: "オブジェクトを選択してプロパティを編集します。", noSelectionDelete: "先にオブジェクトを選択してください。", askText: "配置するテキストを入力してください：", confirmNew: "変更は自動保存されています。新しいキャンバスを作成しますか？", confirmOpen: "変更は自動保存されています。別のプロジェクトを開きますか？", projectOpened: "プロジェクトを開きました", projectSaved: "プロジェクトをダウンロードしました", cloudOpened: "クラウドからプロジェクトを開きました", cloudSaved: "クラウドに保存しました", imageAdded: "画像を追加しました", exported: "画像を書き出しました", cloudUnavailable: "クラウドファイルダイアログを利用できません。", cloudTooLarge: "プロジェクトがクラウドの15 MB制限を超えています。ローカルにダウンロードしてください。", noProject: "復元できるローカルプロジェクトがありません。", invalidImage: "PNG、JPEG、WebP画像を選択してください（最大15 MB）。", imageTooLarge: "画像のピクセル数またはファイルサイズが上限を超えています。", exportFailed: "画像を書き出せませんでした。", saveFailed: "自動保存に失敗しました。ブラウザーの保存領域を確認し、バックアップをダウンロードしてください。", operationFailed: "操作に失敗しました：{reason}", onlyOneLayer: "レイヤーを1つ以上残してください。", layerLocked: "このレイヤーはロックされています。", welcome: "プロジェクトを作成または開いて編集を始めてください。", systemTheme: "ライト/ダークテーマを切り替える", emptyLayer: "空のレイヤー", notSavedYet: "ローカル復元を準備中…"
  }
};

const imageMessages = {
  zh: { imageAdjustments: "裁切与色彩", cropX: "裁切 X（源像素）", cropY: "裁切 Y（源像素）", cropWidth: "裁切宽度", cropHeight: "裁切高度", brightness: "亮度（%）", contrast: "对比度（%）", saturation: "饱和度（%）" },
  tw: { imageAdjustments: "裁切與色彩", cropX: "裁切 X（來源像素）", cropY: "裁切 Y（來源像素）", cropWidth: "裁切寬度", cropHeight: "裁切高度", brightness: "亮度（%）", contrast: "對比度（%）", saturation: "飽和度（%）" },
  en: { imageAdjustments: "Crop and color", cropX: "Crop X (source px)", cropY: "Crop Y (source px)", cropWidth: "Crop width", cropHeight: "Crop height", brightness: "Brightness (%)", contrast: "Contrast (%)", saturation: "Saturation (%)" },
  jp: { imageAdjustments: "切り抜きと色調", cropX: "切り抜き X（元画像 px）", cropY: "切り抜き Y（元画像 px）", cropWidth: "切り抜き幅", cropHeight: "切り抜き高さ", brightness: "明るさ（%）", contrast: "コントラスト（%）", saturation: "彩度（%）" }
};

const cloudMessages = {
  zh: { conflict: "云文件在打开后已更改。当前编辑保留在本机，请再次保存并选择新文件。" },
  tw: { conflict: "雲端檔案在開啟後已變更。目前編輯內容保留在本機，請再次儲存並選擇新檔案。" },
  en: { conflict: "This cloud file changed after it was opened. Your edits remain on this device; save again to a new file." },
  jp: { conflict: "開いた後にクラウドファイルが変更されました。編集内容はこの端末に保持されています。新しいファイルに保存してください。" }
};

const $ = (selector) => document.querySelector(selector);
const app = $("#graphicsApp");
const stageContainer = $("#stageContainer");
const stage = new GraphicsStage(stageContainer, {
  fill: () => $("#fillColor").value,
  stroke: () => $("#strokeColor").value,
  onSelect: (id, layerId) => selectObject(id, layerId),
  onDraw: (object) => addObject(object),
  onText: (x, y) => addTextAt(x, y),
  onMove: (id, x, y) => updateObject(id, { x, y }),
  onTransform: (id, transform) => updateObject(id, transform),
  onZoom: (zoom) => { $("#zoomLabel").textContent = `${Math.round(zoom * 100)}%`; }
});

let language = "zh";
let documentModel = null;
let applicationActionsBridge = null;
let history = null;
let selectedId = null;
let selectedLayerId = null;
let dirty = false;
let saveTimer = null;
let saveQueue = Promise.resolve();
let actionRegistry;
let cloudFilesPromise = null;
let activeCloudResource = null;
let lastPersistedRevision = -1;
const imageDimensionsCache = new Map();

function t(key, values = {}) {
  const shared = { xPosition: "X", yPosition: "Y" };
  let result = imageMessages[language]?.[key] || messages[language]?.[key] || imageMessages.en[key] || messages.en[key] || shared[key] || key;
  Object.entries(values).forEach(([name, value]) => { result = result.replaceAll(`{${name}}`, String(value)); });
  return result;
}

function translateInterface() {
  document.documentElement.lang = language === "zh" ? "zh-CN" : language === "tw" ? "zh-TW" : language === "jp" ? "ja" : "en";
  document.querySelectorAll("[data-i18n]").forEach((element) => { element.textContent = t(element.dataset.i18n); });
  document.querySelectorAll("[data-i18n-title]").forEach((element) => {
    element.title = t(element.dataset.i18nTitle);
    if (element.hasAttribute("aria-label")) element.setAttribute("aria-label", element.title);
  });
  const aria = {
    zh: { fileActions: "文件操作", language: "语言", systemTheme: "切换浅色或深色主题", drawingTools: "绘图工具", canvasWorkspace: "画布工作区", zoomOut: "缩小", zoomIn: "放大", drawingCanvas: "绘图画布" },
    tw: { fileActions: "檔案操作", language: "語言", systemTheme: "切換淺色或深色主題", drawingTools: "繪圖工具", canvasWorkspace: "畫布工作區", zoomOut: "縮小", zoomIn: "放大", drawingCanvas: "繪圖畫布" },
    en: { fileActions: "File actions", language: "Language", systemTheme: "Toggle light or dark theme", drawingTools: "Drawing tools", canvasWorkspace: "Canvas workspace", zoomOut: "Zoom out", zoomIn: "Zoom in", drawingCanvas: "Drawing canvas" },
    jp: { fileActions: "ファイル操作", language: "言語", systemTheme: "ライト/ダークテーマを切り替える", drawingTools: "描画ツール", canvasWorkspace: "キャンバス作業領域", zoomOut: "縮小", zoomIn: "拡大", drawingCanvas: "描画キャンバス" }
  };
  document.querySelectorAll("[data-i18n-aria]").forEach((element) => {
    const key = element.dataset.i18nAria;
    element.setAttribute("aria-label", aria[language]?.[key] || key);
  });
  $("#languageSelect").value = language;
  $("[data-action='theme']").title = t("systemTheme");
  $("#exportFormat").setAttribute("aria-label", t("export"));
  updateLayerList();
  updateInspector();
}

function showToast(message, duration = 2600) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("visible"), duration);
}

function reportError(error) {
  showToast(t("operationFailed", { reason: error?.message || String(error) }), 5200);
}

async function loadCloudFileAPI() {
  if (window.WebWindows?.fileDialog) return window.WebWindows.fileDialog;
  if (!cloudFilesPromise) {
    cloudFilesPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.async = true;
      script.src = "/assets/js/cloud-file-dialog.js";
      script.onload = () => window.WebWindows?.fileDialog
        ? resolve(window.WebWindows.fileDialog)
        : reject(new Error("Cloud file support did not initialize."));
      script.onerror = () => reject(new Error("Cloud file support could not be loaded."));
      document.head.append(script);
    }).catch(() => {
      cloudFilesPromise = null;
      return null;
    });
  }
  return cloudFilesPromise;
}

function setSaveStatus(key) {
  $("#saveStatus").textContent = t(key);
  $("#saveStatus").dataset.state = key === "saved" ? "saved" : "pending";
}

function currentDocument() { return history?.current || documentModel; }

function selectedObject() {
  const current = currentDocument();
  if (!current || !selectedId) return null;
  for (const layer of current.layers) {
    const object = layer.objects.find((candidate) => candidate.id === selectedId);
    if (object) return { object, layer };
  }
  return null;
}

function refreshEditor() {
  documentModel = currentDocument();
  if (selectedId && !selectedObject()) selectedId = null;
  if (!documentModel.layers.some((layer) => layer.id === selectedLayerId)) {
    selectedLayerId = documentModel.layers.at(-1)?.id || null;
  }
  stage.setDocument(documentModel, selectedId, selectedLayerId);
  $("#documentName").textContent = documentModel.name;
  $("#documentSize").textContent = `${documentModel.width} × ${documentModel.height} px`;
  updateLayerList();
  updateInspector();
  updateHistoryButtons();
  applicationActionsBridge?.publishState();
}

function markChanged(next) {
  next = validateDocument(next);
  next.revision = (currentDocument()?.revision || 0) + 1;
  next.updatedAt = new Date().toISOString();
  history.push(next);
  documentModel = next;
  dirty = true;
  setSaveStatus("unsaved");
  refreshEditor();
  scheduleSave();
}

function mutateDocument(mutator) {
  const next = cloneDocument(currentDocument());
  mutator(next);
  markChanged(next);
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const snapshot = currentDocument();
    setSaveStatus("saving");
    saveQueue = saveQueue.then(() => saveProject(snapshot)).then((record) => {
      lastPersistedRevision = Math.max(lastPersistedRevision, record.revision);
      if (currentDocument()?.revision === record.revision) {
        dirty = false;
        setSaveStatus("saved");
      }
    }).catch((error) => {
      dirty = true;
      setSaveStatus("unsaved");
      showToast(t("saveFailed"), 5200);
      console.error("Graphics local save failed", error);
    });
  }, 420);
}

function updateHistoryButtons() {
  $("[data-action='undo']").disabled = !history?.canUndo;
  $("[data-action='redo']").disabled = !history?.canRedo;
}

function setSelection(id, layerId) {
  selectedId = id;
  if (layerId) selectedLayerId = layerId;
  stage.setSelection(selectedId, selectedLayerId);
  updateLayerList();
  updateInspector();
}

function selectObject(id, layerId) {
  setSelection(id, layerId);
}

function addObject(shape) {
  const layer = currentDocument().layers.find((item) => item.id === selectedLayerId) || currentDocument().layers.at(-1);
  if (!layer || layer.locked) { showToast(t("layerLocked")); return; }
  const stroke = shape.stroke || $("#strokeColor").value;
  const object = {
    ...shape,
    id: makeId(shape.kind),
    fill: shape.fill || (shape.kind === "line" || shape.kind === "brush" ? stroke : $("#fillColor").value),
    stroke,
    strokeWidth: shape.strokeWidth ?? (shape.kind === "brush" ? 4 : 2),
    fillEnabled: shape.fillEnabled ?? true,
    ...(shape.kind === "line" && !Array.isArray(shape.points) ? { points: [0, 0, shape.width, shape.height] } : {})
  };
  mutateDocument((next) => {
    const target = next.layers.find((item) => item.id === layer.id);
    target.objects.push(object);
  });
  selectedId = object.id;
  refreshEditor();
  return object.id;
}

function addTextAt(x, y, text = null, options = {}) {
  if (text === null) text = window.prompt(t("askText"));
  if (text === null || !text.trim()) return;
  const layer = currentDocument().layers.find((item) => item.id === selectedLayerId) || currentDocument().layers.at(-1);
  if (!layer || layer.locked) { showToast(t("layerLocked")); return; }
  const fontSize = options.fontSize || 40;
  const object = {
    id: makeId("text"), kind: "text", x, y, width: Math.max(240, text.length * fontSize * 0.62), height: fontSize * 1.4,
    text: text.slice(0, 10000), fontSize, fontFamily: "Arial", fill: options.fill || $("#fillColor").value, strokeWidth: 0
  };
  mutateDocument((next) => next.layers.find((item) => item.id === layer.id).objects.push(object));
  selectedId = object.id;
  refreshEditor();
  return object.id;
}

function updateObject(id, changes) {
  const found = currentDocument().layers.find((layer) => layer.objects.some((object) => object.id === id));
  if (!found || found.locked) return;
  mutateDocument((next) => {
    const object = next.layers.find((layer) => layer.id === found.id).objects.find((item) => item.id === id);
    Object.assign(object, changes);
  });
  selectedId = id;
  refreshEditor();
}

function deleteSelection() {
  const found = selectedObject();
  if (!found) { showToast(t("noSelectionDelete")); return false; }
  if (found.layer.locked) { showToast(t("layerLocked")); return false; }
  mutateDocument((next) => {
    const layer = next.layers.find((item) => item.id === found.layer.id);
    layer.objects = layer.objects.filter((object) => object.id !== selectedId);
  });
  selectedId = null;
  refreshEditor();
  return true;
}

function applyObjectProperties(values) {
  const found = selectedObject();
  if (!found) { showToast(t("noSelection")); return false; }
  if (found.layer.locked) { showToast(t("layerLocked")); return false; }
  const object = found.object;
  const nextWidth = Math.max(1, Number(values.width));
  const nextHeight = Math.max(1, Number(values.height));
  const changes = { x: Number(values.x), y: Number(values.y) };
  if (!Number.isFinite(changes.x) || !Number.isFinite(changes.y) || !Number.isFinite(nextWidth) || !Number.isFinite(nextHeight) ||
      Math.max(Math.abs(changes.x), Math.abs(changes.y), nextWidth, nextHeight) > 24000) {
    throw new RangeError("Position and size must be finite and within 24,000 px.");
  }
  changes.scaleX = (object.scaleX || 1) * nextWidth / Math.max(1, Math.abs(object.width * (object.scaleX || 1)));
  changes.scaleY = (object.scaleY || 1) * nextHeight / Math.max(1, Math.abs(object.height * (object.scaleY || 1)));
  updateObject(object.id, changes);
  return true;
}

function runAction(request) {
  try { return actionRegistry.execute(request); }
  catch (error) { reportError(error); return false; }
}

function undo() {
  if (!history?.canUndo) return;
  documentModel = history.undo();
  selectedId = null;
  dirty = true;
  refreshEditor();
  scheduleSave();
}

function redo() {
  if (!history?.canRedo) return;
  documentModel = history.redo();
  selectedId = null;
  dirty = true;
  refreshEditor();
  scheduleSave();
}

function updateLayerList() {
  const list = $("#layerList");
  if (!list || !documentModel) return;
  list.replaceChildren();
  [...documentModel.layers].reverse().forEach((layer) => {
    const row = document.createElement("div");
    row.className = `layer-row${layer.id === selectedLayerId ? " active" : ""}${layer.locked ? " locked" : ""}`;
    row.dataset.layerId = layer.id;
    const name = document.createElement("button");
    name.type = "button";
    name.className = "layer-name";
    name.textContent = layer.name || t("emptyLayer");
    name.title = t("renameLayer");
    name.addEventListener("click", () => { selectedLayerId = layer.id; selectedId = null; refreshEditor(); });
    name.addEventListener("dblclick", () => {
      const value = window.prompt(t("renameLayer"), layer.name);
      if (value === null || !value.trim()) return;
      mutateDocument((next) => { next.layers.find((item) => item.id === layer.id).name = value.trim().slice(0, 80); });
    });
    const visibility = document.createElement("button");
    visibility.type = "button";
    visibility.className = "layer-mini";
    visibility.textContent = layer.visible ? "◉" : "○";
    visibility.title = t(layer.visible ? "hide" : "show");
    visibility.setAttribute("aria-label", visibility.title);
    visibility.addEventListener("click", () => mutateDocument((next) => {
      const target = next.layers.find((item) => item.id === layer.id); target.visible = !target.visible;
    }));
    const lock = document.createElement("button");
    lock.type = "button";
    lock.className = "layer-mini";
    lock.textContent = layer.locked ? "🔒" : "◇";
    lock.title = t(layer.locked ? "unlock" : "lock");
    lock.setAttribute("aria-label", lock.title);
    lock.addEventListener("click", () => mutateDocument((next) => {
      const target = next.layers.find((item) => item.id === layer.id); target.locked = !target.locked;
    }));
    const count = document.createElement("span");
    count.className = "layer-count";
    count.textContent = String(layer.objects.length);
    row.append(name, visibility, lock, count);
    list.append(row);
  });
}

function getImageDimensions(source) {
  let pending = imageDimensionsCache.get(source);
  if (!pending) {
    pending = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => reject(new Error("An embedded image could not be decoded."));
      image.src = source;
    }).catch((error) => {
      imageDimensionsCache.delete(source);
      throw error;
    });
    imageDimensionsCache.set(source, pending);
  }
  return pending;
}

function updateInspector() {
  const found = selectedObject();
  const inputs = [$("#propX"), $("#propY"), $("#propWidth"), $("#propHeight")];
  inputs.forEach((input) => { input.disabled = !found || found.layer.locked; });
  $("[data-action='apply-properties']").disabled = !found || found.layer.locked;
  const imagePanel = $("#imageAdjustments");
  const imageInputs = [...imagePanel.querySelectorAll("input")];
  const applyImageButton = imagePanel.querySelector("[data-action='apply-image-adjustments']");
  if (!found) {
    inputs.forEach((input) => { input.value = ""; });
    imagePanel.hidden = true;
    $("#selectionHint").textContent = t("noSelection");
    return;
  }
  const { object, layer } = found;
  const size = displaySize(object);
  $("#propX").value = Math.round(object.x);
  $("#propY").value = Math.round(object.y);
  $("#propWidth").value = size.width;
  $("#propHeight").value = size.height;
  $("#selectionHint").textContent = `${object.kind} · ${layer.name}${layer.locked ? ` · ${t("lock")}` : ""}`;
  imagePanel.hidden = object.kind !== "image";
  if (object.kind !== "image") return;

  const fillImageControls = (dimensions) => {
    const current = selectedObject();
    if (!current || current.object.id !== object.id) return;
    const sourceWidth = current.object.sourceWidth ?? dimensions.width;
    const sourceHeight = current.object.sourceHeight ?? dimensions.height;
    imagePanel.dataset.sourceWidth = String(sourceWidth);
    imagePanel.dataset.sourceHeight = String(sourceHeight);
    const crop = resolveImageCrop(current.object, dimensions.width, dimensions.height);
    const adjustments = imageAdjustments(current.object);
    $("#cropX").value = Math.round(crop.x);
    $("#cropY").value = Math.round(crop.y);
    $("#cropWidth").value = Math.round(crop.width);
    $("#cropHeight").value = Math.round(crop.height);
    $("#cropX").max = String(sourceWidth);
    $("#cropY").max = String(sourceHeight);
    $("#cropWidth").max = String(sourceWidth);
    $("#cropHeight").max = String(sourceHeight);
    $("#imageBrightness").value = adjustments.brightness;
    $("#imageContrast").value = adjustments.contrast;
    $("#imageSaturation").value = adjustments.saturation;
    imageInputs.forEach((input) => { input.disabled = current.layer.locked; });
    applyImageButton.disabled = current.layer.locked;
  };
  imageInputs.forEach((input) => { input.disabled = true; });
  applyImageButton.disabled = true;
  getImageDimensions(object.src).then(fillImageControls).catch((error) => {
    if (selectedId === object.id) reportError(error);
  });
}

function applyImageAdjustments() {
  const found = selectedObject();
  if (!found || found.object.kind !== "image") { showToast(t("noSelection")); return false; }
  if (found.layer.locked) { showToast(t("layerLocked")); return false; }
  const imagePanel = $("#imageAdjustments");
  const changes = {
    sourceWidth: Number(imagePanel.dataset.sourceWidth),
    sourceHeight: Number(imagePanel.dataset.sourceHeight),
    cropX: $("#cropX").valueAsNumber,
    cropY: $("#cropY").valueAsNumber,
    cropWidth: $("#cropWidth").valueAsNumber,
    cropHeight: $("#cropHeight").valueAsNumber,
    brightness: $("#imageBrightness").valueAsNumber,
    contrast: $("#imageContrast").valueAsNumber,
    saturation: $("#imageSaturation").valueAsNumber
  };
  const currentCrop = resolveImageCrop(found.object, changes.sourceWidth, changes.sourceHeight);
  const nextCrop = resolveImageCrop({ ...found.object, ...changes }, changes.sourceWidth, changes.sourceHeight);
  changes.width = found.object.width * nextCrop.width / currentCrop.width;
  changes.height = found.object.height * nextCrop.height / currentCrop.height;
  updateObject(found.object.id, changes);
  return true;
}

function moveLayer(direction) {
  const from = documentModel.layers.findIndex((layer) => layer.id === selectedLayerId);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= documentModel.layers.length) return;
  mutateDocument((next) => {
    [next.layers[from], next.layers[to]] = [next.layers[to], next.layers[from]];
  });
}

function addLayer() {
  const layer = { id: makeId("layer"), name: `Layer ${documentModel.layers.length + 1}`, visible: true, locked: false, objects: [] };
  mutateDocument((next) => next.layers.push(layer));
  selectedLayerId = layer.id;
  selectedId = null;
  refreshEditor();
}

function removeLayer() {
  if (documentModel.layers.length <= 1) { showToast(t("onlyOneLayer")); return; }
  const index = documentModel.layers.findIndex((layer) => layer.id === selectedLayerId);
  if (index < 0) return;
  mutateDocument((next) => next.layers.splice(index, 1));
  selectedLayerId = documentModel.layers[Math.max(0, index - 1)]?.id || documentModel.layers[0].id;
  selectedId = null;
  refreshEditor();
}

function safeFileName(name, extension) {
  const base = String(name || "graphics").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-").trim().slice(0, 80) || "graphics";
  return base.toLowerCase().endsWith(extension) ? base : `${base}${extension}`;
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

async function downloadProject() {
  const blob = await encodeProject(currentDocument());
  downloadBlob(blob, safeFileName(currentDocument().name, ".wwgfx"));
  showToast(t("projectSaved"));
}

function openFile(file) {
  if (!file) return;
  return decodeProject(file).then((next) => {
    activeCloudResource = null;
    documentModel = next;
    history.reset(next);
    selectedId = null;
    selectedLayerId = next.layers.at(-1)?.id || null;
    dirty = true;
    lastPersistedRevision = -1;
    refreshEditor();
    scheduleSave();
    showToast(t("projectOpened"));
  });
}

async function loadCloudProject(files, resource) {
  const loaded = typeof files?.readWithRevision === "function"
    ? await files.readWithRevision(resource)
    : { blob: await files.read(resource), revision: null };
  const next = await decodeProject(loaded.blob);
  activeCloudResource = typeof loaded.revision === "string" && loaded.revision
    ? { ...resource, revision: loaded.revision, overwrite: true, writeUrl: resource.writeUrl || "/cloud/browser/private-resource.asp" }
    : null;
  documentModel = next;
  history.reset(next);
  selectedId = null;
  selectedLayerId = next.layers.at(-1)?.id || null;
  dirty = true;
  lastPersistedRevision = -1;
  refreshEditor();
  scheduleSave();
  showToast(t("cloudOpened"));
}

async function openCloud() {
  const files = await loadCloudFileAPI();
  if (!files?.open || !files?.read) { showToast(t("cloudUnavailable")); return; }
  const resource = await files.open({ extensions: ["wwgfx"], location: "private", purpose: "webwindows-graphics", title: t("openCloud") });
  if (!resource) return;
  await loadCloudProject(files, resource);
}

async function saveCloud() {
  const files = await loadCloudFileAPI();
  if (!files?.save || !files?.write) { showToast(t("cloudUnavailable")); return; }
  const blob = await encodeProject(currentDocument());
  if (blob.size > 15 * 1024 * 1024) { showToast(t("cloudTooLarge"), 5200); return; }
  const target = activeCloudResource || await files.save({
      extensions: ["wwgfx"], location: "private", purpose: "webwindows-graphics",
      suggestedName: safeFileName(currentDocument().name, ".wwgfx"), title: t("saveCloud")
    });
  if (!target) return;
  const writeOptions = { overwrite: activeCloudResource ? true : target.overwrite === true };
  if (activeCloudResource?.revision) writeOptions.expectedRevision = activeCloudResource.revision;
  try {
    const saved = await files.write(target, blob, writeOptions);
    activeCloudResource = typeof saved?.revision === "string" && saved.revision
      ? { ...target, ...saved, revision: saved.revision, overwrite: true }
      : null;
    showToast(t("cloudSaved"));
  } catch (error) {
    if (error?.code === "REVISION_CONFLICT") {
      activeCloudResource = null;
      showToast(cloudMessages[language]?.conflict || cloudMessages.en.conflict, 5200);
      return;
    }
    throw error;
  }
}

async function exportCanvas() {
  const format = $("#exportFormat").value;
  const blob = await renderImage(currentDocument(), format);
  const extension = blob.type === "image/jpeg" ? ".jpg" : blob.type === "image/webp" ? ".webp" : ".png";
  downloadBlob(blob, safeFileName(currentDocument().name, extension));
  showToast(t("exported"));
}

function dataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error("Could not read the converted image."));
    reader.readAsDataURL(blob);
  });
}

function decodeImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new TypeError(t("invalidImage"))); };
    image.src = url;
  });
}

async function addImageFile(file) {
  if (!file) return;
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 15 * 1024 * 1024) throw new TypeError(t("invalidImage"));
  const image = await decodeImageFile(file);
  if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth > 24000 || image.naturalHeight > 24000 || image.naturalWidth * image.naturalHeight > 24_000_000) throw new RangeError(t("imageTooLarge"));
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d");
  if (!context) throw new Error(t("imageTooLarge"));
  context.drawImage(image, 0, 0);
  const blob = await new Promise((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error(t("imageTooLarge"))), "image/webp", 0.9));
  if (blob.size > 17 * 1024 * 1024) throw new RangeError(t("imageTooLarge"));
  const source = await dataUrl(blob);
  const width = Math.min(image.naturalWidth, 800);
  const scale = width / image.naturalWidth;
  const object = {
    id: makeId("image"), kind: "image",
    x: Math.max(0, (documentModel.width - width) / 2), y: Math.max(0, (documentModel.height - image.naturalHeight * scale) / 2),
    width, height: image.naturalHeight * scale, src: source, sourceWidth: image.naturalWidth, sourceHeight: image.naturalHeight, strokeWidth: 0
  };
  addObject(object);
  showToast(t("imageAdded"));
}

function createNewDocument() {
  const form = $("#newDocumentForm");
  const fields = new FormData(form);
  try {
    const dimensions = normalizeDimensions(fields.get("width"), fields.get("height"));
    const next = createDocument({ ...dimensions, name: fields.get("name") });
    activeCloudResource = null;
    documentModel = next;
    history.reset(next);
    selectedId = null;
    selectedLayerId = next.layers[0].id;
    dirty = true;
    refreshEditor();
    scheduleSave();
    $("#newDocumentError").textContent = "";
    $("#newDocumentDialog").close("create");
  } catch (error) {
    $("#newDocumentError").textContent = error.message;
  }
}

function handleTool(tool) {
  document.querySelectorAll("[data-tool]").forEach((button) => button.classList.toggle("active", button.dataset.tool === tool));
  stage.setTool(tool);
}

function handleAction(action) {
  if (!currentDocument() && action !== "theme") return;
  const operations = {
    new: () => {
      if (dirty && !window.confirm(t("confirmNew"))) return;
      $("#newDocumentDialog").showModal();
    },
    "open-local": () => { if (!dirty || window.confirm(t("confirmOpen"))) $("#localOpenInput").click(); },
    "open-cloud": () => { if (!dirty || window.confirm(t("confirmOpen"))) openCloud(); },
    "save-local": downloadProject,
    "save-cloud": saveCloud,
    export: exportCanvas,
    "add-image": () => $("#imageOpenInput").click(),
    undo,
    redo,
    "zoom-in": () => stage.setZoom(stage.zoom * 1.2),
    "zoom-out": () => stage.setZoom(stage.zoom / 1.2),
    fit: () => stage.fit(),
    "add-layer": addLayer,
    "layer-up": () => moveLayer(1),
    "layer-down": () => moveLayer(-1),
    "delete-layer": removeLayer,
    "apply-properties": () => applyObjectProperties({ x: $("#propX").valueAsNumber, y: $("#propY").valueAsNumber, width: $("#propWidth").valueAsNumber, height: $("#propHeight").valueAsNumber }),
    "apply-image-adjustments": applyImageAdjustments,
    theme: toggleTheme
  };
  const operation = operations[action];
  if (!operation) return;
  Promise.resolve().then(operation).catch(reportError);
}

function toggleTheme() {
  const next = app.dataset.theme === "dark" ? "light" : "dark";
  app.dataset.theme = next;
  try { localStorage.setItem("webwindows.graphics.theme", next); } catch {}
}

function isTypingTarget(target) {
  return target instanceof HTMLElement && (target.matches("input,textarea,select,[contenteditable='true']") || target.closest("dialog"));
}

function installEvents() {
  app.addEventListener("click", (event) => {
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (action) handleAction(action);
    const tool = event.target.closest("[data-tool]")?.dataset.tool;
    if (tool) handleTool(tool);
  });
  $("#languageSelect").addEventListener("change", (event) => { language = event.target.value; translateInterface(); });
  $("#localOpenInput").addEventListener("change", (event) => {
    const [file] = event.target.files || [];
    openFile(file).catch(reportError).finally(() => { event.target.value = ""; });
  });
  $("#imageOpenInput").addEventListener("change", (event) => {
    const [file] = event.target.files || [];
    addImageFile(file).catch(reportError).finally(() => { event.target.value = ""; });
  });
  $("#newDocumentForm").addEventListener("submit", (event) => { event.preventDefault(); createNewDocument(); });
  window.addEventListener("keydown", (event) => {
    if (!currentDocument()) return;
    if (isTypingTarget(event.target)) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") { event.preventDefault(); event.shiftKey ? redo() : undo(); }
    else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") { event.preventDefault(); redo(); }
    else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") { event.preventDefault(); downloadProject().catch(reportError); }
    else if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); runAction({ actionId: "graphics.selection.delete", params: {} }); }
    else if (event.code === "Space" && !event.repeat) { event.preventDefault(); stage.setSpacePressed(true); }
  });
  window.addEventListener("keyup", (event) => { if (event.code === "Space") stage.setSpacePressed(false); });
  window.addEventListener("blur", () => stage.setSpacePressed(false));
  window.addEventListener("beforeunload", (event) => {
    if (!dirty) return;
    event.preventDefault();
    event.returnValue = "";
  });
}

async function initialize() {
  app.dataset.loading = "true";
  language = ({ "zh-TW": "tw", zh: "zh", en: "en", ja: "jp" })[document.documentElement.lang] || "zh";
  try { app.dataset.theme = localStorage.getItem("webwindows.graphics.theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); }
  catch { app.dataset.theme = "light"; }
  actionRegistry = new LocalActionRegistry({
    "graphics.layer.addShape": (params) => addObject(params),
    "graphics.layer.addText": (params) => addTextAt(params.x, params.y, params.text, params),
    "graphics.selection.delete": () => deleteSelection(),
    "graphics.selection.setProperties": (params) => {
      const found = selectedObject();
      if (!found) throw new Error(t("noSelection"));
      const current = displaySize(found.object);
      applyObjectProperties({ x: params.x ?? found.object.x, y: params.y ?? found.object.y, width: params.width ?? current.width, height: params.height ?? current.height });
    }
  });
  installEvents();
  translateInterface();
  let recoveredProject = null;
  try {
    const stored = await loadLastProject();
    recoveredProject = stored;
    if (stored) {
      documentModel = validateDocument(stored);
      history = new History(documentModel);
      selectedLayerId = documentModel.layers.at(-1)?.id || null;
      dirty = stored.schemaVersion === 1;
      lastPersistedRevision = dirty ? -1 : documentModel.revision;
      setSaveStatus(dirty ? "unsaved" : "saved");
    } else {
      documentModel = createDocument();
      history = new History(documentModel);
      selectedLayerId = documentModel.layers[0].id;
      dirty = true;
      setSaveStatus("notSavedYet");
    }
  } catch (error) {
    documentModel = createDocument();
    history = new History(documentModel);
    selectedLayerId = documentModel.layers[0].id;
    dirty = true;
    setSaveStatus("unsaved");
    showToast(t("saveFailed"), 5200);
    console.error("Graphics recovery load failed", error);
  }
  const launchParams = new URLSearchParams(location.search);
  if (launchParams.get("source") === "cloud") {
    const resource = {
      scope: launchParams.get("scope") === "private" ? "private" : "public",
      path: launchParams.get("path") || "",
      name: launchParams.get("name") || "design.wwgfx",
      readUrl: launchParams.get("readUrl") || "",
      writeUrl: launchParams.get("writeUrl") || "/cloud/browser/private-resource.asp"
    };
    if (resource.path && resource.readUrl && (!recoveredProject || window.confirm(t("confirmOpen")))) {
      try {
        const files = await loadCloudFileAPI();
        if (files?.read) await loadCloudProject(files, resource);
        else showToast(t("cloudUnavailable"));
      } catch (error) {
        reportError(error);
      }
    }
  }
  refreshEditor();
  delete app.dataset.loading;
  if (dirty) scheduleSave();
  stage.resize();
  applicationActionsBridge = startApplicationActionsBridge({
    actionRegistry,
    getDocumentState: () => {
      const current = currentDocument();
      return current ? { documentId: current.id, revision: current.revision, selectedObjectId: selectedId || null } : null;
    }
  });
}

initialize().catch(reportError);
window.addEventListener("pagehide", (event) => {
  if (!event.persisted) {
    applicationActionsBridge?.close();
    stage.destroy();
  }
});
window.addEventListener("pageshow", (event) => { if (event.persisted) stage.resize(); });
