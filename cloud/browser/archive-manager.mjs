import {
  Archive
} from "./vendor/libarchivejs/libarchive.js?v=20261023-archive-1";
import {
  MAX_ARCHIVE_ENTRIES,
  MAX_ARCHIVE_EXTRACT_BYTES,
  MAX_ARCHIVE_INPUT_BYTES,
  MAX_PRIVATE_FILE_BYTES,
  PRIVATE_SAVE_EXTENSIONS,
  archiveBaseName,
  archiveMimeType,
  isArchiveName,
  normalizeArchiveEntryPath,
  previewMimeType,
  validateExtractionEntries
} from "./archive-utils.mjs";

const ASSET_VERSION = "20261024-archive-ui-polish-1";
const PRIVATE_REQUEST_HEADERS = { "X-WebWindows-Request": "private-resource" };
const PRIVATE_API = "private-resource.asp";
const CHUNK_BYTES = 128 * 1024;
const MAX_COMPRESSION_INPUT_BYTES = 60 * 1024 * 1024;
const isPrivatePage = /\/cloud\/browser\/private-files\.asp$/i.test(location.pathname);
const pickerMode = document.body.classList.contains("picker-mode") || document.body.dataset.mode === "picker";
const currentPrivatePath = isPrivatePage ? (document.body.dataset.path || "") : "";

Archive.init({
  workerUrl: new URL(`./vendor/libarchivejs/worker-bundle.js?v=${ASSET_VERSION}`, import.meta.url).href
});

let viewer;
let createDialog;
let activeArchive = null;
let activeArchiveName = "";
let archiveEntries = [];
let activeArchiveSourceBytes = 0;
let selectedEntryIndexes = new Set();
let previewUrl = "";
let operationToken = 0;
let contextArchiveItem = null;

function formatBytes(value) {
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes < 0) return "未知大小";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatPercent(value) {
  return `${Number(value).toFixed(1)}%`;
}

function archiveSizeSummary(entries, sourceBytes) {
  const files = entries.filter((entry) => !entry.isDirectory);
  const expandedBytes = files.reduce((total, entry) => {
    const size = Number(entry.file?.size);
    return Number.isFinite(size) && size > 0 ? total + size : total;
  }, 0);
  const compressedRatio = expandedBytes > 0 ? sourceBytes / expandedBytes * 100 : null;
  const difference = compressedRatio === null ? null : 100 - compressedRatio;
  const differenceLabel = difference === null
    ? "压缩率不可用（没有可统计的文件大小）"
    : `${difference >= 0 ? "节省" : "增加"} ${formatPercent(Math.abs(difference))}`;
  return {
    files,
    expandedBytes,
    firstLine: `${files.length} 个文件 · 压缩包 ${formatBytes(sourceBytes)} · 解压后 ${formatBytes(expandedBytes)}`,
    ratioLine: compressedRatio === null
      ? differenceLabel
      : `压缩包占原始总量 ${formatPercent(compressedRatio)} · ${differenceLabel}`
  };
}

function archiveFormatLabel(name) {
  const value = String(name || "");
  const compound = value.match(/\.(tar\.(?:gz|bz2|xz)|tgz|zip|7z|rar|tar|gz|bz2|xz)$/i);
  return compound ? compound[1].replace(".", "·").toUpperCase() : "ARCHIVE";
}

function reportPageStatus(message, isError = false) {
  const status = document.getElementById("status");
  if (!status) return;
  status.className = isError ? "error" : "";
  status.textContent = message;
}

function setViewerStatus(message, isError = false) {
  if (!viewer) return;
  const status = viewer.querySelector("[data-archive-status]");
  status.className = isError ? "ww-archive-status error" : "ww-archive-status";
  status.textContent = message;
}

function parseApiError(response, payload) {
  const error = new Error(payload?.error?.message || `请求失败（${response.status}）`);
  error.status = response.status;
  error.code = payload?.error?.code || "REQUEST_FAILED";
  return error;
}

async function readPrivateResponse(response) {
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.ok) throw parseApiError(response, payload);
  return payload;
}

async function readLimitedBlob(response, maxBytes, label) {
  const announcedSize = Number(response.headers.get("content-length"));
  if (Number.isFinite(announcedSize) && announcedSize > maxBytes) {
    await response.body?.cancel();
    throw new Error(`${label}超过 ${Math.floor(maxBytes / 1024 / 1024)} MB 浏览器处理上限。`);
  }
  if (!response.body?.getReader) {
    const blob = await response.blob();
    if (blob.size > maxBytes) throw new Error(`${label}超过 ${Math.floor(maxBytes / 1024 / 1024)} MB 浏览器处理上限。`);
    return blob;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error(`${label}超过 ${Math.floor(maxBytes / 1024 / 1024)} MB 浏览器处理上限。`);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return new Blob(chunks, { type: response.headers.get("content-type") || "application/octet-stream" });
}

function privateApiUrl(operation, fields = {}) {
  const url = new URL(PRIVATE_API, location.href);
  url.searchParams.set("op", operation);
  if (fields.id) url.searchParams.set("id", fields.id);
  return url;
}

async function privatePost(operation, fields = {}, rawBody = null) {
  const url = privateApiUrl(operation, fields);
  const headers = { ...PRIVATE_REQUEST_HEADERS };
  let body;
  if (rawBody instanceof Blob) {
    headers["Content-Type"] = "application/octet-stream";
    body = rawBody;
  } else {
    headers["Content-Type"] = "application/x-www-form-urlencoded;charset=UTF-8";
    const values = Object.entries(fields).filter(([key]) => key !== "id");
    body = new URLSearchParams(values);
  }
  const response = await fetch(url, {
    method: "POST",
    headers,
    body,
    credentials: "same-origin"
  });
  return readPrivateResponse(response);
}

async function fetchPrivateFile(path, maxBytes = MAX_ARCHIVE_INPUT_BYTES) {
  const url = new URL(PRIVATE_API, location.href);
  url.searchParams.set("op", "content");
  url.searchParams.set("path", path);
  const response = await fetch(url, {
    headers: PRIVATE_REQUEST_HEADERS,
    credentials: "same-origin"
  });
  const contentType = response.headers.get("content-type") || "";
  if (!response.ok || contentType.includes("application/json") || contentType.includes("text/html")) {
    const payload = await response.json().catch(() => null);
    throw parseApiError(response, payload);
  }
  return readLimitedBlob(response, maxBytes, "私人文件");
}

async function fetchPublicFile(item) {
  const url = new URL(item.dataset.resourceUrl || "", location.href);
  if (url.origin !== location.origin || !url.pathname.endsWith("/cloud/browser/openResource.asp")) {
    throw new Error("公共资料读取地址无效，已阻止请求。");
  }
  url.searchParams.set("raw", "1");
  const response = await fetch(url, { credentials: "same-origin" });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.error?.message || `无法读取压缩文件（${response.status}）`);
  }
  return readLimitedBlob(response, MAX_ARCHIVE_INPUT_BYTES, "公共压缩文件");
}

function createViewer() {
  if (viewer) return viewer;
  viewer = document.createElement("dialog");
  viewer.className = "ww-archive-dialog";
  viewer.setAttribute("aria-labelledby", "ww-archive-title");
  viewer.innerHTML = `
    <section class="ww-archive-shell">
      <header class="ww-archive-header">
        <div class="ww-archive-brand">
          <span class="ww-archive-app-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false"><path d="M7 3.75h7l4.25 4.3v12.2H7a2 2 0 0 1-2-2v-12.5a2 2 0 0 1 2-2Zm6.4 1.5v3.7h3.65M8 12.1h8M8 15.1h8M8 18.1h5"/></svg>
          </span>
          <div class="ww-archive-heading">
            <div class="ww-archive-title-line">
              <h2 id="ww-archive-title" data-archive-title>压缩文件</h2>
              <span class="ww-archive-format" data-archive-format>ARCHIVE</span>
            </div>
            <p data-archive-filename>选择一个压缩文件开始管理</p>
          </div>
        </div>
        <button type="button" class="ww-archive-close" data-archive-close aria-label="关闭">×</button>
      </header>
      <div class="ww-archive-metrics" aria-label="压缩包统计">
        <div class="ww-archive-metric"><span>压缩包大小</span><strong data-metric-source>—</strong></div>
        <div class="ww-archive-metric"><span>解压后总量</span><strong data-metric-expanded>—</strong></div>
        <div class="ww-archive-metric"><span>文件数量</span><strong data-metric-count>—</strong></div>
        <div class="ww-archive-metric ww-archive-metric-ratio"><span>压缩包占比</span><strong data-metric-ratio>—</strong><small data-metric-saved>等待读取</small></div>
      </div>
      <p class="ww-archive-summary" data-archive-summary>正在读取压缩包信息…</p>
      <div class="ww-archive-main">
        <section class="ww-archive-browser" aria-label="压缩包文件列表">
          <div class="ww-archive-section-heading">
            <div><h3>压缩包内容</h3><span data-archive-entry-count>读取中</span></div>
            <button type="button" data-archive-select-all>全选可解压项</button>
          </div>
          <div class="ww-archive-table-header"><span>名称</span><span>解压后大小</span></div>
          <div class="ww-archive-list" data-archive-list role="list" aria-label="压缩文件内容"></div>
        </section>
        <section class="ww-archive-preview-panel" aria-label="文件预览">
          <div class="ww-archive-section-heading ww-archive-preview-heading">
            <div><h3>内容预览</h3><span data-preview-name>选择文件查看内容</span></div>
          </div>
          <div class="ww-archive-preview" data-archive-preview aria-live="polite">
            <p class="ww-archive-placeholder">支持预览文本、图片和 PDF。</p>
          </div>
        </section>
      </div>
      <footer class="ww-archive-actions" data-archive-actions>
        <div class="ww-archive-safety-note"><span class="ww-archive-safety-icon" aria-hidden="true">✓</span><span data-archive-safety>公共源文件保持只读；解压结果写入私人云资料。</span></div>
        <button type="button" class="primary" data-archive-extract disabled>解压所选文件</button>
      </footer>
      <p class="ww-archive-status" data-archive-status role="status" aria-live="polite"></p>
    </section>`;
  document.body.append(viewer);
  viewer.querySelector("[data-archive-close]").addEventListener("click", () => viewer.close());
  viewer.querySelector("[data-archive-select-all]").addEventListener("click", toggleAllSafeEntries);
  viewer.querySelector("[data-archive-extract]").addEventListener("click", extractSelectedEntries);
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
    const previewButton = event.target.closest("[data-preview-entry]");
    if (previewButton) previewArchiveEntry(Number(previewButton.dataset.previewEntry));
    const checkbox = event.target.closest("[data-select-entry]");
    if (checkbox) {
      const index = Number(checkbox.dataset.selectEntry);
      if (checkbox.checked) selectedEntryIndexes.add(index);
      else selectedEntryIndexes.delete(index);
      updateExtractButton();
    }
  });
  viewer.addEventListener("close", () => {
    operationToken += 1;
    selectedEntryIndexes.clear();
    archiveEntries = [];
    activeArchiveSourceBytes = 0;
    activeArchiveName = "";
    viewer.querySelector("[data-archive-list]").replaceChildren();
    viewer.querySelector("[data-archive-preview]").replaceChildren();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = "";
    const archive = activeArchive;
    activeArchive = null;
    if (archive) archive.close().catch(() => {});
  });
  return viewer;
}

function clearPreview() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = "";
  viewer.querySelector("[data-archive-preview]").replaceChildren();
  viewer.querySelector("[data-preview-name]").textContent = "选择文件查看内容";
  viewer.querySelectorAll(".ww-archive-entry.is-preview-selected").forEach((row) => {
    row.classList.remove("is-preview-selected");
  });
}

function entryDisplayPath(entry) {
  if (entry.safePath) return entry.safePath;
  return `${entry.folder || ""}${entry.file?.name || ""}` || "（无名称项目）";
}

function renderArchiveEntries(scope) {
  const list = viewer.querySelector("[data-archive-list]");
  const privateMode = scope === "private";
  list.replaceChildren();
  const stats = archiveSizeSummary(archiveEntries, activeArchiveSourceBytes);
  const safeCount = archiveEntries.filter((entry) => entry.extractable).length;
  const ratio = stats.expandedBytes > 0 ? activeArchiveSourceBytes / stats.expandedBytes * 100 : null;
  const difference = ratio === null ? null : 100 - ratio;
  viewer.querySelector("[data-metric-source]").textContent = formatBytes(activeArchiveSourceBytes);
  viewer.querySelector("[data-metric-expanded]").textContent = formatBytes(stats.expandedBytes);
  viewer.querySelector("[data-metric-count]").textContent = String(stats.files.length);
  viewer.querySelector("[data-metric-ratio]").textContent = ratio === null ? "—" : formatPercent(ratio);
  viewer.querySelector("[data-metric-saved]").textContent = difference === null
    ? "无法计算"
    : difference >= 0 ? `节省 ${formatPercent(difference)}` : `体积增加 ${formatPercent(Math.abs(difference))}`;
  viewer.querySelector("[data-archive-entry-count]").textContent = `${archiveEntries.length} 项`;
  for (const entry of archiveEntries) {
    const row = document.createElement("div");
    row.className = `ww-archive-entry${entry.extractable ? "" : " is-blocked"}`;
    row.setAttribute("role", "listitem");
    const marker = document.createElement("span");
    marker.className = "ww-archive-entry-marker";
    const extension = entry.safePath?.split(".").pop() || "";
    marker.textContent = entry.isDirectory ? "DIR" : entry.extractable ? (extension.toUpperCase().slice(0, 4) || "FILE") : "!";
    marker.setAttribute("aria-hidden", "true");
    row.append(marker);
    if (entry.extractable) {
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.dataset.selectEntry = String(entry.index);
      checkbox.setAttribute("aria-label", `选择 ${entryDisplayPath(entry)}`);
      row.append(checkbox);
    }
    const preview = document.createElement("button");
    preview.type = "button";
    preview.className = "ww-archive-entry-name";
    preview.dataset.previewEntry = String(entry.index);
    preview.textContent = entryDisplayPath(entry);
    preview.title = entryDisplayPath(entry);
    row.append(preview);
    const detail = document.createElement("span");
    detail.className = "ww-archive-entry-size";
    detail.textContent = `解压后 ${formatBytes(entry.file?.size)}`;
    detail.title = "此项目解压后的文件大小";
    if (!entry.extractable) detail.title = entry.blockReason || "此条目不能安全解压到云资料。";
    row.append(detail);
    list.append(row);
  }
  const extractButton = viewer.querySelector("[data-archive-extract]");
  extractButton.textContent = privateMode ? "解压到私人文件夹" : "解压到我的私人资料";
  viewer.querySelector("[data-archive-safety]").textContent = privateMode
    ? "解压结果写入当前私人目录内的新建文件夹。"
    : "公共原文件不变；解压副本保存到登录用户的私人资料（需要登录）。";
  viewer.querySelector("[data-archive-actions]").hidden = false;
  viewer.querySelector("[data-archive-summary]").textContent = [
    stats.firstLine,
    stats.ratioLine,
    privateMode
      ? `${safeCount} 个可安全解压 · 勾选文件后解压到新建文件夹（单文件不超过 15 MB，单次总量不超过 60 MB）`
      : `${safeCount} 个可安全解压 · 勾选后保存到登录用户的私人资料（需要登录）；公共原文件保持不变`
  ].join("\n");
  const selectAllButton = viewer.querySelector("[data-archive-select-all]");
  selectAllButton.disabled = safeCount === 0;
  if (!archiveEntries.length) {
    const empty = document.createElement("p");
    empty.className = "ww-archive-placeholder";
    empty.textContent = "此压缩文件中没有可显示的文件。";
    list.append(empty);
  }
  updateExtractButton();
}

function updateExtractButton() {
  if (!viewer) return;
  const button = viewer.querySelector("[data-archive-extract]");
  if (!button) return;
  button.disabled = selectedEntryIndexes.size === 0 || button.dataset.busy === "1";
}

function toggleAllSafeEntries() {
  const safe = archiveEntries.filter((entry) => entry.extractable);
  const allSelected = safe.length > 0 && safe.every((entry) => selectedEntryIndexes.has(entry.index));
  selectedEntryIndexes = allSelected ? new Set() : new Set(safe.map((entry) => entry.index));
  viewer.querySelectorAll("[data-select-entry]").forEach((checkbox) => {
    checkbox.checked = selectedEntryIndexes.has(Number(checkbox.dataset.selectEntry));
  });
  updateExtractButton();
}

async function openArchive(item) {
  if (!item || pickerMode || !isArchiveName(item.dataset.name)) return;
  const dialog = createViewer();
  if (dialog.open) {
    setViewerStatus("请先关闭当前压缩文件窗口，再打开另一个文件。");
    return;
  }
  const token = ++operationToken;
  activeArchiveName = item.dataset.name;
  archiveEntries = [];
  activeArchiveSourceBytes = 0;
  selectedEntryIndexes.clear();
  clearPreview();
  dialog.querySelector("[data-archive-title]").textContent = "压缩文件";
  dialog.querySelector("[data-archive-filename]").textContent = item.dataset.name;
  dialog.querySelector("[data-archive-format]").textContent = archiveFormatLabel(item.dataset.name);
  dialog.querySelector("[data-archive-summary]").textContent = "正在读取压缩文件…";
  dialog.querySelector("[data-metric-source]").textContent = "读取中";
  dialog.querySelector("[data-metric-expanded]").textContent = "—";
  dialog.querySelector("[data-metric-count]").textContent = "—";
  dialog.querySelector("[data-metric-ratio]").textContent = "—";
  dialog.querySelector("[data-metric-saved]").textContent = "等待读取";
  dialog.querySelector("[data-archive-entry-count]").textContent = "读取中";
  dialog.querySelector("[data-archive-list]").replaceChildren();
  dialog.querySelector("[data-archive-actions]").hidden = false;
  setViewerStatus("正在从当前云资料节点读取文件内容…");
  if (!dialog.open) dialog.showModal();

  try {
    const blob = isPrivatePage
      ? await fetchPrivateFile(item.dataset.file)
      : await fetchPublicFile(item);
    if (token !== operationToken) return;
    if (blob.size > MAX_ARCHIVE_INPUT_BYTES) {
      throw new Error(`压缩文件超过 ${Math.floor(MAX_ARCHIVE_INPUT_BYTES / 1024 / 1024)} MB 的浏览器处理上限。`);
    }
    activeArchiveSourceBytes = blob.size;
    const source = new File([blob], item.dataset.name, {
      type: blob.type || archiveMimeType(item.dataset.name)
    });
    const archive = await Archive.open(source);
    if (token !== operationToken) {
      await archive.close();
      return;
    }
    activeArchive = archive;
    if (await archive.hasEncryptedData()) {
      const password = window.prompt(`“${item.dataset.name}”受密码保护。请输入密码：`);
      if (password === null) {
        dialog.close();
        return;
      }
      await archive.usePassword(password);
    }
    const files = await archive.getFilesArray();
    if (!Array.isArray(files)) throw new Error("无法读取压缩文件目录。");
    if (files.length > MAX_ARCHIVE_ENTRIES) {
      throw new Error(`条目超过 ${MAX_ARCHIVE_ENTRIES} 个，暂不在浏览器中展开以保护设备资源。`);
    }
    archiveEntries = files.map((entry, index) => {
      const file = entry?.file;
      const folder = String(entry?.path || "");
      const rawName = String(file?.name || "");
      const isDirectory = !rawName || /[\\/]$/.test(rawName);
      const safePath = isDirectory ? null : normalizeArchiveEntryPath(folder, rawName);
      const size = Number(file?.size);
      const extension = safePath ? safePath.slice(safePath.lastIndexOf(".") + 1).toLowerCase() : "";
      let blockReason = "";
      if (isDirectory) blockReason = "資料夾項目不能單獨解壓。";
      else if (!safePath) blockReason = "路徑不安全，已阻止解壓。";
      else if (!PRIVATE_SAVE_EXTENSIONS.includes(extension)) blockReason = "此文件類型不在私人雲資料保存白名單中。";
      else if (!Number.isFinite(size) || size < 0 || size > MAX_PRIVATE_FILE_BYTES) blockReason = "單文件超過私人雲資料的 15 MB 上限。";
      else if (size === 0) blockReason = "当前私人资料保存接口不接受空文件。";
      return {
        index,
        file,
        folder,
        rawName,
        safePath,
        isDirectory,
        extractable: Boolean(safePath) && !blockReason,
        blockReason
      };
    }).filter((entry) => !/^[\\/]$/.test(entry.rawName));
    renderArchiveEntries(isPrivatePage ? "private" : "public");
    setViewerStatus("已加载。选择条目可预览；解压结果只会写入私人云资料。 ");
  } catch (error) {
    if (token !== operationToken) return;
    setViewerStatus(error.message || "压缩文件无法打开。", true);
  }
}

async function previewArchiveEntry(index) {
  const entry = archiveEntries.find((candidate) => candidate.index === index);
  if (!entry?.file?.extract) return;
  const token = operationToken;
  clearPreview();
  const entryRow = viewer.querySelector(`[data-preview-entry="${index}"]`)?.closest(".ww-archive-entry");
  entryRow?.classList.add("is-preview-selected");
  viewer.querySelector("[data-preview-name]").textContent = entryDisplayPath(entry);
  const panel = viewer.querySelector("[data-archive-preview]");
  const loading = document.createElement("p");
  loading.className = "ww-archive-placeholder";
  loading.textContent = "正在解压预览…";
  panel.append(loading);
  try {
    const extracted = await entry.file.extract();
    if (token !== operationToken || !viewer.open) return;
    const mime = previewMimeType(entry.safePath || entry.rawName);
    if (!mime) {
      panel.replaceChildren();
      const message = document.createElement("p");
      message.className = "ww-archive-placeholder";
      message.textContent = "此类型不支持在压缩文件窗口内预览；私人区可解压后使用对应应用打开。";
      panel.append(message);
      return;
    }
    if (mime.startsWith("text/") || mime.startsWith("application/json") || mime.startsWith("application/xml")) {
      if (extracted.size > 2 * 1024 * 1024) throw new Error("文本预览限制为 2 MB。" );
      const text = await extracted.text();
      if (token !== operationToken || !viewer.open) return;
      const pre = document.createElement("pre");
      pre.className = "ww-archive-text-preview";
      pre.textContent = text;
      panel.replaceChildren(pre);
      return;
    }
    if (extracted.size > 25 * 1024 * 1024) throw new Error("媒体预览限制为 25 MB。" );
    const previewBlob = new Blob([extracted], { type: mime });
    previewUrl = URL.createObjectURL(previewBlob);
    if (mime.startsWith("image/")) {
      const image = document.createElement("img");
      image.className = "ww-archive-image-preview";
      image.alt = entry.safePath || entry.rawName;
      image.src = previewUrl;
      panel.replaceChildren(image);
    } else if (mime === "application/pdf") {
      const frame = document.createElement("iframe");
      frame.className = "ww-archive-pdf-preview";
      frame.title = entry.safePath || entry.rawName;
      frame.src = previewUrl;
      panel.replaceChildren(frame);
    }
  } catch (error) {
    if (token !== operationToken || !viewer.open) return;
    panel.replaceChildren();
    const message = document.createElement("p");
    message.className = "ww-archive-placeholder is-error";
    message.textContent = error.message || "无法预览此文件。";
    panel.append(message);
  }
}

function cleanFolderName(value) {
  const cleaned = String(value || "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_")
    .replace(/[. ]+$/g, "")
    .trim()
    .slice(0, 70);
  return !cleaned || cleaned.toLowerCase() === "_system" ? "解压文件" : cleaned;
}

async function createExtractionRoot(archiveName) {
  const base = cleanFolderName(archiveBaseName(archiveName));
  for (let suffix = 1; suffix <= 50; suffix += 1) {
    const name = suffix === 1 ? base : `${base} (${suffix})`;
    try {
      const result = await privatePost("create-folder", { path: currentPrivatePath, name });
      return result.path;
    } catch (error) {
      if (error.code !== "NAME_CONFLICT") throw error;
    }
  }
  throw new Error("无法为解压文件创建唯一文件夹，请先整理同名文件夹。");
}

async function ensurePrivateDirectory(path, createdDirectories) {
  if (createdDirectories.has(path)) return;
  const parent = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
  const name = path.slice(path.lastIndexOf("/") + 1);
  await privatePost("create-folder", { path: parent, name });
  createdDirectories.add(path);
}

async function uploadPrivateFile(blob, relativePath) {
  if (!(blob instanceof Blob) || blob.size <= 0) throw new Error("不能保存空的解压结果。");
  if (blob.size > MAX_PRIVATE_FILE_BYTES) throw new Error("单文件超过私人云资料的 15 MB 上限。");
  let uploadId = "";
  try {
    const begun = await privatePost("begin", { mode: "save-as", path: relativePath, overwrite: "0" });
    uploadId = begun.uploadId;
    if (!uploadId) throw new Error("服务器没有创建上传会话。");
    for (let offset = 0; offset < blob.size; offset += CHUNK_BYTES) {
      const chunk = blob.slice(offset, Math.min(offset + CHUNK_BYTES, blob.size), "application/octet-stream");
      await privatePost("chunk", { id: uploadId }, chunk);
    }
    await privatePost("commit", { id: uploadId });
    return true;
  } catch (error) {
    if (uploadId) {
      await privatePost("cancel", { id: uploadId }).catch(() => {});
    }
    throw error;
  }
}

async function extractSelectedEntries() {
  const button = viewer.querySelector("[data-archive-extract]");
  const chosen = archiveEntries.filter((entry) => selectedEntryIndexes.has(entry.index));
  if (!chosen.length) return;
  let estimatedBytes;
  try {
    estimatedBytes = validateExtractionEntries(chosen);
  } catch (error) {
    setViewerStatus(error.message, true);
    return;
  }
  button.dataset.busy = "1";
  button.disabled = true;
  viewer.querySelector("[data-archive-select-all]").disabled = true;
  let folderPath = "";
  let completed = 0;
  let actualBytes = 0;
  const token = operationToken;
  try {
    setViewerStatus(`正在建立私人文件夹（${formatBytes(estimatedBytes)}）…`);
    const longestEntryPath = Math.max(...chosen.map((entry) => entry.safePath.length));
    if (currentPrivatePath.length + longestEntryPath + 90 > 500) {
      throw new Error("当前目录和压缩包内路径过长，无法安全解压到私人云资料。");
    }
    folderPath = await createExtractionRoot(activeArchiveName);
    const createdDirectories = new Set([folderPath]);
    for (const entry of chosen) {
      if (token !== operationToken) return;
      const parts = entry.safePath.split("/");
      const fileName = parts.pop();
      let directory = folderPath;
      for (const segment of parts) {
        directory = `${directory}/${segment}`;
        await ensurePrivateDirectory(directory, createdDirectories);
      }
      setViewerStatus(`正在解压 ${completed + 1}/${chosen.length}：${entry.safePath}`);
      const extracted = await entry.file.extract();
      actualBytes += extracted.size;
      if (actualBytes > MAX_ARCHIVE_EXTRACT_BYTES) throw new Error("实际解压总量超过 60 MB，已停止后续文件。");
      if (extracted.size > MAX_PRIVATE_FILE_BYTES) throw new Error("单文件超过私人云资料的 15 MB 上限。");
      await uploadPrivateFile(extracted, `${directory}/${fileName}`);
      completed += 1;
    }
    setViewerStatus(`已解压 ${completed} 个文件到“${folderPath}”。`);
    const link = document.createElement("a");
    link.href = `private-files.asp?path=${encodeURIComponent(folderPath)}`;
    link.textContent = "打开解压文件夹";
    link.className = "ww-archive-folder-link";
    viewer.querySelector("[data-archive-status]").append(" ", link);
  } catch (error) {
    const partial = completed ? `（已完成 ${completed}/${chosen.length} 个，结果保留在 ${folderPath}）` : "";
    const message = !isPrivatePage && error.code === "LOGIN_REQUIRED"
      ? "请先登录 WebWindows，才能将公共区域的压缩包解压到您的私人资料。"
      : error.message || "解压失败。";
    setViewerStatus(`${message}${partial}`, true);
  } finally {
    button.dataset.busy = "0";
    viewer.querySelector("[data-archive-select-all]").disabled = false;
    updateExtractButton();
  }
}

function createZipDialog() {
  if (createDialog) return createDialog;
  createDialog = document.createElement("dialog");
  createDialog.className = "ww-archive-dialog ww-archive-create-dialog";
  createDialog.setAttribute("aria-labelledby", "ww-create-zip-title");
  createDialog.innerHTML = `
    <form class="ww-archive-shell" data-create-form>
      <header class="ww-archive-header">
        <div class="ww-archive-heading">
          <h2 id="ww-create-zip-title">创建 ZIP 压缩包</h2>
          <p>只将所选私人文件写入当前文件夹；已有同名文件不会被覆盖。</p>
        </div>
        <button type="button" class="ww-archive-close" data-create-close aria-label="关闭">×</button>
      </header>
      <label class="ww-archive-output-label">压缩包名称
        <input type="text" name="outputName" value="压缩文件.zip" maxlength="120" autocomplete="off" required>
      </label>
      <div class="ww-archive-source-list" data-create-source-list></div>
      <p class="ww-archive-status" data-create-status role="status" aria-live="polite">请选择文件。</p>
      <footer class="ww-archive-create-actions">
        <button type="button" data-create-select-all>全选 / 取消全选</button>
        <span class="ww-archive-flex-spacer"></span>
        <button type="button" data-create-cancel>取消</button>
        <button type="submit" class="primary" data-create-submit disabled>创建并保存</button>
      </footer>
    </form>`;
  document.body.append(createDialog);
  createDialog.querySelector("[data-create-close]").addEventListener("click", () => createDialog.close());
  createDialog.querySelector("[data-create-cancel]").addEventListener("click", () => createDialog.close());
  createDialog.querySelector("[data-create-select-all]").addEventListener("click", () => {
    const boxes = Array.from(createDialog.querySelectorAll("[data-create-source]"));
    const shouldSelect = boxes.some((box) => !box.checked);
    boxes.forEach((box) => { box.checked = shouldSelect; });
    updateCreateSubmit();
  });
  createDialog.addEventListener("change", (event) => {
    if (event.target.matches("[data-create-source]")) updateCreateSubmit();
  });
  createDialog.addEventListener("submit", (event) => {
    event.preventDefault();
    buildAndSaveZip();
  });
  createDialog.addEventListener("click", (event) => {
    if (event.target === createDialog) createDialog.close();
  });
  return createDialog;
}

function updateCreateSubmit() {
  if (!createDialog) return;
  const hasSelection = createDialog.querySelector("[data-create-source]:checked") !== null;
  const busy = createDialog.querySelector("[data-create-submit]").dataset.busy === "1";
  createDialog.querySelector("[data-create-submit]").disabled = !hasSelection || busy;
}

function openCreateZipDialog() {
  if (!isPrivatePage || pickerMode) return;
  const dialog = createZipDialog();
  const sourceList = dialog.querySelector("[data-create-source-list]");
  sourceList.replaceChildren();
  const files = Array.from(document.querySelectorAll(".files .item[data-file]"));
  const preselected = files.some((item) => item.classList.contains("selected"));
  files.forEach((item, index) => {
    const row = document.createElement("label");
    row.className = "ww-archive-source";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.dataset.createSource = String(index);
    checkbox.checked = preselected && item.classList.contains("selected");
    const name = document.createElement("span");
    name.className = "ww-archive-source-name";
    name.textContent = item.dataset.name || item.dataset.file;
    const size = document.createElement("span");
    size.className = "ww-archive-entry-size";
    size.textContent = formatBytes(item.dataset.size);
    row.append(checkbox, name, size);
    row.dataset.sourceIndex = String(index);
    sourceList.append(row);
  });
  dialog._sourceItems = files;
  dialog.querySelector("[name='outputName']").value = "压缩文件.zip";
  dialog.querySelector("[data-create-status]").textContent = files.length
    ? `当前文件夹有 ${files.length} 个文件；单次输入总量上限为 60 MB，生成的 ZIP 不超过 15 MB。`
    : "当前文件夹没有可压缩的文件。";
  updateCreateSubmit();
  if (!dialog.open) dialog.showModal();
}

function createZipStatus(message, isError = false) {
  const status = createDialog.querySelector("[data-create-status]");
  status.className = isError ? "ww-archive-status error" : "ww-archive-status";
  status.textContent = message;
}

async function buildAndSaveZip() {
  const dialog = createZipDialog();
  const submit = dialog.querySelector("[data-create-submit]");
  const selected = Array.from(dialog.querySelectorAll("[data-create-source]:checked"))
    .map((checkbox) => dialog._sourceItems[Number(checkbox.dataset.createSource)])
    .filter(Boolean);
  const nameInput = dialog.querySelector("[name='outputName']");
  let outputName = String(nameInput.value || "").trim();
  if (!outputName.toLowerCase().endsWith(".zip")) outputName += ".zip";
  if (!selected.length) {
    createZipStatus("请选择至少一个文件。", true);
    return;
  }
  if (!outputName || outputName.length > 120 || /[\\/:*?"<>|\u0000-\u001f]/.test(outputName) || outputName === ".zip") {
    createZipStatus("请输入有效的 ZIP 文件名。", true);
    nameInput.focus();
    return;
  }
  const existing = new Set(Array.from(document.querySelectorAll(".files .item[data-name]"))
    .map((item) => String(item.dataset.name).toLowerCase()));
  if (existing.has(outputName.toLowerCase())) {
    createZipStatus("当前文件夹已有同名文件，请换一个名称；不会覆盖现有文件。", true);
    nameInput.focus();
    return;
  }
  const estimatedBytes = selected.reduce((total, item) => total + Number(item.dataset.size || 0), 0);
  if (!Number.isFinite(estimatedBytes) || estimatedBytes > MAX_COMPRESSION_INPUT_BYTES) {
    createZipStatus("所选文件总量超过 60 MB 浏览器处理上限。", true);
    return;
  }

  submit.dataset.busy = "1";
  submit.disabled = true;
  dialog.querySelectorAll("[data-create-source], [data-create-select-all], [data-create-cancel]")
    .forEach((control) => { control.disabled = true; });
  try {
    const files = [];
    let loadedBytes = 0;
    for (let index = 0; index < selected.length; index += 1) {
      const item = selected[index];
      createZipStatus(`正在读取 ${index + 1}/${selected.length}：${item.dataset.name}`);
      const blob = await fetchPrivateFile(item.dataset.file, MAX_PRIVATE_FILE_BYTES);
      loadedBytes += blob.size;
      if (loadedBytes > MAX_COMPRESSION_INPUT_BYTES) throw new Error("所选文件总量超过 60 MB 浏览器处理上限。");
      files.push({
        file: new File([blob], item.dataset.name, { type: item.dataset.mimeType || "application/octet-stream" }),
        pathname: item.dataset.name
      });
    }
    createZipStatus("正在创建 ZIP…");
    if (typeof window.JSZip !== "function") throw new Error("ZIP 写入组件尚未加载，请刷新后重试。");
    const writer = new window.JSZip();
    for (const entry of files) writer.file(entry.pathname, entry.file);
    const written = await writer.generateAsync(
      { type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } },
      (progress) => createZipStatus(`正在压缩… ${Math.round(progress.percent)}%`)
    );
    const output = new File([written], outputName, { type: "application/zip" });
    if (output.size > MAX_PRIVATE_FILE_BYTES) {
      throw new Error("生成的 ZIP 超过私人云资料的 15 MB 单文件限制。");
    }
    const relativePath = currentPrivatePath ? `${currentPrivatePath}/${outputName}` : outputName;
    createZipStatus(`正在分块保存 ${formatBytes(output.size)}…`);
    await uploadPrivateFile(output, relativePath);
    const ratio = loadedBytes > 0 ? output.size / loadedBytes * 100 : null;
    const difference = ratio === null ? null : 100 - ratio;
    const compressionInfo = difference === null
      ? "压缩率不可用"
      : `压缩包占原始总量 ${formatPercent(ratio)} · ${difference >= 0 ? "节省" : "增加"} ${formatPercent(Math.abs(difference))}`;
    createZipStatus(`已创建并保存“${outputName}”。原始 ${formatBytes(loadedBytes)}，压缩包 ${formatBytes(output.size)}；${compressionInfo}。正在刷新文件列表…`);
    window.setTimeout(() => location.reload(), 900);
  } catch (error) {
    createZipStatus(error.message || "无法创建 ZIP 压缩包。", true);
    submit.dataset.busy = "0";
    dialog.querySelectorAll("[data-create-source], [data-create-select-all], [data-create-cancel]")
      .forEach((control) => { control.disabled = false; });
    updateCreateSubmit();
  }
}

function onContextMenu(event) {
  const item = event.target.closest(".file-item[data-name], .item[data-name]");
  contextArchiveItem = item && isArchiveName(item.dataset.name) ? item : null;
}

function onContextAction(event) {
  if (!contextArchiveItem || !contextArchiveItem.isConnected) return;
  const action = event.target.closest('[data-context-action="open"], [data-action="open-file"]');
  if (!action) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const item = contextArchiveItem;
  contextArchiveItem = null;
  openArchive(item);
}

function installOpenHandlers() {
  if (pickerMode) return;
  document.addEventListener("contextmenu", onContextMenu, true);
  document.addEventListener("click", onContextAction, true);
  document.addEventListener("dblclick", (event) => {
    const item = event.target.closest(".file-item[data-kind='file'][data-name], .item[data-file][data-name]");
    if (!item || !isArchiveName(item.dataset.name)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    openArchive(item);
  }, true);

  if (isPrivatePage) {
    const createButton = document.getElementById("ww-create-archive");
    createButton?.addEventListener("click", openCreateZipDialog);
  }
}

window.WebWindowsArchive = Object.freeze({
  isArchiveName,
  open: openArchive
});

installOpenHandlers();
