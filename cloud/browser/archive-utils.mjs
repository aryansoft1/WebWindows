export const ARCHIVE_EXTENSIONS = Object.freeze([
  "zip", "7z", "rar", "tar", "gz", "tgz", "bz2", "xz"
]);

export const MAX_PRIVATE_FILE_BYTES = 15 * 1024 * 1024;
export const MAX_ARCHIVE_INPUT_BYTES = 100 * 1024 * 1024;
export const MAX_ARCHIVE_EXTRACT_BYTES = 60 * 1024 * 1024;
export const MAX_ARCHIVE_ENTRIES = 200;

export const PRIVATE_SAVE_EXTENSIONS = Object.freeze([
  "xlsx", "xls", "csv", "docx", "doc", "pptx", "ppt", "pdf", "png", "jpg", "jpeg",
  "gif", "webp", "json", "md", "txt", "zip", "7z", "rar", "tar", "gz", "tgz", "bz2", "xz",
  "mp3", "wav", "ogg", "oga", "m4a", "aac", "flac", "opus", "mp4", "webm", "mov", "m4v", "ogv", "mkv"
]);

const ARCHIVE_MIME_TYPES = Object.freeze({
  zip: "application/zip",
  "7z": "application/x-7z-compressed",
  rar: "application/vnd.rar",
  tar: "application/x-tar",
  gz: "application/gzip",
  tgz: "application/gzip",
  bz2: "application/x-bzip2",
  xz: "application/x-xz"
});

const PREVIEW_MIME_TYPES = Object.freeze({
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  bmp: "image/bmp",
  pdf: "application/pdf",
  txt: "text/plain; charset=utf-8",
  log: "text/plain; charset=utf-8",
  md: "text/plain; charset=utf-8",
  csv: "text/csv; charset=utf-8",
  json: "application/json; charset=utf-8",
  xml: "application/xml; charset=utf-8",
  yml: "text/plain; charset=utf-8",
  yaml: "text/plain; charset=utf-8",
  ini: "text/plain; charset=utf-8",
  css: "text/plain; charset=utf-8",
  js: "text/plain; charset=utf-8",
  ts: "text/plain; charset=utf-8",
  asp: "text/plain; charset=utf-8",
  html: "text/plain; charset=utf-8",
  htm: "text/plain; charset=utf-8"
});

function extensionOf(name) {
  const value = String(name || "").toLowerCase();
  const dot = value.lastIndexOf(".");
  return dot < 0 ? "" : value.slice(dot + 1);
}

export function isArchiveName(name) {
  return ARCHIVE_EXTENSIONS.includes(extensionOf(name));
}

export function archiveMimeType(name) {
  return ARCHIVE_MIME_TYPES[extensionOf(name)] || "application/octet-stream";
}

export function previewMimeType(name) {
  return PREVIEW_MIME_TYPES[extensionOf(name)] || "";
}

export function normalizeArchiveEntryPath(containerPath, fileName) {
  const prefix = String(containerPath || "");
  const leaf = String(fileName || "");
  if (!leaf || /[\u0000-\u001f\u007f]/.test(prefix + leaf)) return null;

  const normalized = (prefix + leaf).replace(/\\/g, "/");
  if (!normalized || normalized.length > 500 || normalized.startsWith("/") || /^[a-z]:/i.test(normalized)) {
    return null;
  }

  const segments = normalized.split("/").filter((segment) => segment && segment !== ".");
  if (!segments.length || segments.some((segment) => {
    if (segment === ".." || segment.length > 120 || /[<>:"|?*]/.test(segment)) return true;
    if (segment.toLowerCase() === "_system") return true;
    if (/[. ]$/.test(segment)) return true;
    const deviceStem = segment.split(".", 1)[0].replace(/[ .]+$/g, "");
    return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(deviceStem);
  })) return null;

  return segments.join("/");
}

export function archiveBaseName(name) {
  const value = String(name || "").trim();
  return value.replace(/\.(?:tar\.(?:gz|bz2|xz)|tar|tgz|zip|7z|rar|gz|bz2|xz)$/i, "") || "归档文件";
}

export function validateExtractionEntries(entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error("压缩文件中没有可提取的文件。");
  }
  if (entries.length > MAX_ARCHIVE_ENTRIES) {
    throw new Error(`单次最多处理 ${MAX_ARCHIVE_ENTRIES} 个文件。`);
  }
  let totalBytes = 0;
  for (const entry of entries) {
    const size = Number(entry?.file?.size);
    if (!Number.isFinite(size) || size < 0 || size > MAX_PRIVATE_FILE_BYTES) {
      throw new Error(`单个文件不能超过 ${Math.floor(MAX_PRIVATE_FILE_BYTES / 1024 / 1024)} MB。`);
    }
    if (!entry?.safePath) throw new Error("压缩包包含不安全的文件路径，已阻止解压。");
    const extension = extensionOf(entry.safePath);
    if (!PRIVATE_SAVE_EXTENSIONS.includes(extension)) {
      throw new Error(`云资料不允许保存“${extension || "无扩展名"}”类型的文件。`);
    }
    totalBytes += size;
    if (totalBytes > MAX_ARCHIVE_EXTRACT_BYTES) {
      throw new Error(`单次解压不能超过 ${Math.floor(MAX_ARCHIVE_EXTRACT_BYTES / 1024 / 1024)} MB。`);
    }
  }
  return totalBytes;
}
