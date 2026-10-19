export const MAX_CANVAS_SIDE = 6000;
export const MAX_CANVAS_PIXELS = 24_000_000;
export const MAX_PROJECT_BYTES = 32 * 1024 * 1024;
export const MAX_OBJECTS = 4000;
export const MAX_LAYERS = 80;

const PROJECT_MAGIC = "WWGFX/1\n";
const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
const IMAGE_EDIT_FIELDS = ["sourceWidth", "sourceHeight", "cropX", "cropY", "cropWidth", "cropHeight", "brightness", "contrast", "saturation"];

export function makeId(prefix = "item") {
  const uuid = globalThis.crypto?.randomUUID?.();
  return `${prefix}-${uuid || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`}`;
}

export function normalizeDimensions(width, height) {
  const w = Math.round(Number(width));
  const h = Math.round(Number(height));
  if (!Number.isFinite(w) || !Number.isFinite(h) || w < 16 || h < 16 ||
      w > MAX_CANVAS_SIDE || h > MAX_CANVAS_SIDE || w * h > MAX_CANVAS_PIXELS) {
    throw new RangeError(`Canvas size must be between 16 px and ${MAX_CANVAS_SIDE} px per side, with at most ${MAX_CANVAS_PIXELS.toLocaleString()} pixels.`);
  }
  return { width: w, height: h };
}

export function createDocument(options = {}) {
  const { width, height } = normalizeDimensions(options.width ?? 1600, options.height ?? 1000);
  const name = cleanName(options.name || "Untitled design");
  const now = new Date().toISOString();
  return {
    format: "wwgfx",
    schemaVersion: 2,
    id: makeId("doc"),
    name,
    width,
    height,
    revision: 0,
    createdAt: now,
    updatedAt: now,
    layers: [{ id: makeId("layer"), name: "Layer 1", visible: true, locked: false, objects: [] }]
  };
}

export function cleanName(value) {
  const name = String(value || "Untitled design").replace(/[\u0000-\u001f\\/:*?"<>|]/g, " ").trim();
  return (name || "Untitled design").slice(0, 80);
}

export function cloneDocument(document) {
  return {
    ...document,
    layers: document.layers.map((layer) => ({
      ...layer,
      objects: layer.objects.map((object) => ({
        ...object,
        ...(Array.isArray(object.points) ? { points: [...object.points] } : {})
      }))
    }))
  };
}

export function validateDocument(value) {
  if (!value || typeof value !== "object" || value.format !== "wwgfx" || ![1, 2].includes(value.schemaVersion)) {
    throw new TypeError("This is not a supported WebWindows Graphics project.");
  }
  const dimensions = normalizeDimensions(value.width, value.height);
  if (typeof value.id !== "string" || value.id.length > 120 || !Array.isArray(value.layers) ||
      value.layers.length < 1 || value.layers.length > MAX_LAYERS) {
    throw new TypeError("The project structure is invalid.");
  }
  let count = 0;
  const ids = new Set();
  const layers = value.layers.map((layer) => {
    if (!layer || typeof layer.id !== "string" || layer.id.length > 120 || ids.has(layer.id) ||
        !Array.isArray(layer.objects) || typeof layer.name !== "string") {
      throw new TypeError("A project layer is invalid.");
    }
    ids.add(layer.id);
    const objects = layer.objects.map((object) => {
      count += 1;
      validateObject(object, ids, value.schemaVersion);
      return { ...object };
    });
    return {
      id: layer.id,
      name: layer.name.slice(0, 80),
      visible: layer.visible !== false,
      locked: layer.locked === true,
      objects
    };
  });
  if (count > MAX_OBJECTS) throw new RangeError(`A project can contain at most ${MAX_OBJECTS} objects.`);
  return {
    format: "wwgfx",
    schemaVersion: 2,
    id: value.id,
    name: cleanName(value.name),
    ...dimensions,
    revision: Number.isSafeInteger(value.revision) && value.revision >= 0 ? value.revision : 0,
    createdAt: validDate(value.createdAt),
    updatedAt: validDate(value.updatedAt),
    layers
  };
}

function validDate(value) {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : new Date().toISOString();
}

export function resolveImageCrop(object, naturalWidth, naturalHeight) {
  const sourceWidth = object.sourceWidth ?? naturalWidth;
  const sourceHeight = object.sourceHeight ?? naturalHeight;
  if (!Number.isSafeInteger(sourceWidth) || !Number.isSafeInteger(sourceHeight) ||
      sourceWidth < 1 || sourceHeight < 1 || sourceWidth > 24000 || sourceHeight > 24000 ||
      sourceWidth * sourceHeight > MAX_CANVAS_PIXELS) {
    throw new RangeError("Image source dimensions are invalid or exceed the pixel limit.");
  }
  if ((naturalWidth !== undefined && sourceWidth !== naturalWidth) ||
      (naturalHeight !== undefined && sourceHeight !== naturalHeight)) {
    throw new RangeError("Stored image dimensions do not match the embedded image.");
  }
  const crop = {
    x: object.cropX ?? 0,
    y: object.cropY ?? 0,
    width: object.cropWidth ?? sourceWidth,
    height: object.cropHeight ?? sourceHeight
  };
  if (![crop.x, crop.y, crop.width, crop.height].every(Number.isFinite) ||
      crop.x < 0 || crop.y < 0 || crop.width < 1 || crop.height < 1 ||
      crop.x + crop.width > sourceWidth || crop.y + crop.height > sourceHeight) {
    throw new RangeError("Image crop is outside the source image.");
  }
  return crop;
}

export function imageAdjustments(object) {
  return {
    brightness: object.brightness ?? 100,
    contrast: object.contrast ?? 100,
    saturation: object.saturation ?? 100
  };
}

function validateObject(object, ids, schemaVersion) {
  const kinds = new Set(["rect", "ellipse", "line", "brush", "text", "image"]);
  if (!object || typeof object !== "object" || !kinds.has(object.kind) ||
      typeof object.id !== "string" || object.id.length > 120 || ids.has(object.id)) {
    throw new TypeError("A project object is invalid.");
  }
  ids.add(object.id);
  for (const key of ["x", "y", "width", "height"]) {
    if (!Number.isFinite(object[key])) throw new TypeError(`Object ${key} must be a finite number.`);
  }
  if (Math.abs(object.x) > MAX_CANVAS_SIDE * 4 || Math.abs(object.y) > MAX_CANVAS_SIDE * 4 ||
      Math.abs(object.width) > MAX_CANVAS_SIDE * 4 || Math.abs(object.height) > MAX_CANVAS_SIDE * 4) {
    throw new RangeError("A project object is outside the allowed canvas range.");
  }
  if (object.fill !== undefined && !COLOR_PATTERN.test(object.fill)) throw new TypeError("An object fill color is invalid.");
  if (object.stroke !== undefined && !COLOR_PATTERN.test(object.stroke)) throw new TypeError("An object stroke color is invalid.");
  if (object.kind === "text" && (typeof object.text !== "string" || object.text.length > 10000)) {
    throw new TypeError("A text object is invalid.");
  }
  if (object.kind === "image" && (typeof object.src !== "string" ||
      !/^data:image\/(png|jpeg|webp);base64,/i.test(object.src) || object.src.length > 24 * 1024 * 1024)) {
    throw new TypeError("An embedded image must be a PNG, JPEG, or WebP data URL within the project size limit.");
  }
  if (schemaVersion === 1 && IMAGE_EDIT_FIELDS.some((key) => object[key] !== undefined)) {
    throw new TypeError("Version 1 projects cannot contain image editing data.");
  }
  if (object.kind === "image") {
    const hasSourceDimensions = object.sourceWidth !== undefined || object.sourceHeight !== undefined;
    const hasCrop = ["cropX", "cropY", "cropWidth", "cropHeight"].some((key) => object[key] !== undefined);
    if (hasSourceDimensions || hasCrop) {
      if (!Number.isSafeInteger(object.sourceWidth) || !Number.isSafeInteger(object.sourceHeight)) {
        throw new TypeError("Image source dimensions must be stored together as integers.");
      }
      resolveImageCrop(object);
    }
    for (const key of ["brightness", "contrast", "saturation"]) {
      const maximum = key === "saturation" ? 300 : 200;
      if (object[key] !== undefined && (!Number.isFinite(object[key]) || object[key] < 0 || object[key] > maximum)) {
        throw new RangeError(`Image ${key} must be within its supported range.`);
      }
    }
  }
  if ((object.kind === "line" || object.kind === "brush") &&
      (!Array.isArray(object.points) || object.points.length > 20000 || object.points.some((point) => !Number.isFinite(point)))) {
    throw new TypeError("A path object has invalid points.");
  }
  if (object.scaleX !== undefined && (!Number.isFinite(object.scaleX) || Math.abs(object.scaleX) > 100)) throw new TypeError("Object scale is invalid.");
  if (object.scaleY !== undefined && (!Number.isFinite(object.scaleY) || Math.abs(object.scaleY) > 100)) throw new TypeError("Object scale is invalid.");
  if (object.rotation !== undefined && (!Number.isFinite(object.rotation) || Math.abs(object.rotation) > 36000)) throw new TypeError("Object rotation is invalid.");
  const allowed = new Set([
    "id", "kind", "x", "y", "width", "height", "scaleX", "scaleY", "rotation",
    "fill", "stroke", "strokeWidth", "fillEnabled", "points", "text", "fontSize",
    "fontFamily", "fontStyle", "lineHeight", "src", ...IMAGE_EDIT_FIELDS
  ]);
  if (Object.keys(object).some((key) => !allowed.has(key))) throw new TypeError("A project object contains unsupported data.");
  if ((object.kind !== "image" && object.src !== undefined) ||
      (!(["line", "brush"].includes(object.kind)) && object.points !== undefined) ||
      (object.kind !== "text" && ["text", "fontSize", "fontFamily", "fontStyle", "lineHeight"].some((key) => object[key] !== undefined)) ||
      (object.kind !== "image" && IMAGE_EDIT_FIELDS.some((key) => object[key] !== undefined))) {
    throw new TypeError("A project object contains data for a different object type.");
  }
  if (object.strokeWidth !== undefined && (!Number.isFinite(object.strokeWidth) || object.strokeWidth < 0 || object.strokeWidth > 128)) {
    throw new TypeError("Object stroke width is invalid.");
  }
  if (object.fontSize !== undefined && (!Number.isFinite(Number(object.fontSize)) || Number(object.fontSize) < 1 || Number(object.fontSize) > 1000)) {
    throw new TypeError("Object font size is invalid.");
  }
  if (object.fontFamily !== undefined && (typeof object.fontFamily !== "string" || object.fontFamily.length > 120)) {
    throw new TypeError("Object font family is invalid.");
  }
  if (object.fillEnabled !== undefined && typeof object.fillEnabled !== "boolean") throw new TypeError("Object fill setting is invalid.");
}

async function readStreamLimited(stream, maximum) {
  const reader = stream.getReader();
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maximum) {
        await reader.cancel();
        throw new RangeError("The decompressed project is too large.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(length);
  let offset = 0;
  chunks.forEach((chunk) => { result.set(chunk, offset); offset += chunk.byteLength; });
  return result;
}

export async function encodeProject(document) {
  const clean = validateDocument(document);
  const json = new TextEncoder().encode(JSON.stringify(clean));
  if (json.byteLength > MAX_PROJECT_BYTES) throw new RangeError("The project is too large to save.");
  if (typeof CompressionStream === "function") {
    const compressed = await readStreamLimited(
      new Blob([json]).stream().pipeThrough(new CompressionStream("gzip")),
      MAX_PROJECT_BYTES
    );
    return new Blob([PROJECT_MAGIC, "gzip\n", compressed], { type: "application/vnd.webwindows.graphics" });
  }
  return new Blob([PROJECT_MAGIC, "json\n", json], { type: "application/vnd.webwindows.graphics+json" });
}

export async function decodeProject(fileOrBlob) {
  if (!fileOrBlob || !Number.isFinite(fileOrBlob.size) || fileOrBlob.size > MAX_PROJECT_BYTES) {
    throw new RangeError("The project file is too large or unreadable.");
  }
  const bytes = new Uint8Array(await fileOrBlob.arrayBuffer());
  const header = new TextDecoder().decode(bytes.subarray(0, 8));
  if (header !== PROJECT_MAGIC) throw new TypeError("This file is not a WebWindows Graphics project.");
  const markerEnd = bytes.indexOf(10, 8);
  if (markerEnd < 0 || markerEnd > 16) throw new TypeError("The project header is invalid.");
  const mode = new TextDecoder().decode(bytes.subarray(8, markerEnd));
  let body = bytes.subarray(markerEnd + 1);
  if (mode === "gzip") {
    if (typeof DecompressionStream !== "function") throw new Error("This browser cannot open compressed Graphics projects.");
    body = await readStreamLimited(new Blob([body]).stream().pipeThrough(new DecompressionStream("gzip")), MAX_PROJECT_BYTES);
  } else if (mode !== "json") {
    throw new TypeError("This project uses an unsupported encoding.");
  }
  let parsed;
  try { parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body)); }
  catch { throw new TypeError("The project document is not valid UTF-8 JSON."); }
  return validateDocument(parsed);
}

export class History {
  constructor(document, limit = 40) {
    this.limit = limit;
    this.states = [document];
    this.index = 0;
  }
  get canUndo() { return this.index > 0; }
  get canRedo() { return this.index < this.states.length - 1; }
  get current() { return this.states[this.index]; }
  push(document) {
    this.states.splice(this.index + 1);
    this.states.push(document);
    if (this.states.length > this.limit + 1) this.states.shift();
    this.index = this.states.length - 1;
    return this.current;
  }
  undo() { if (this.canUndo) this.index -= 1; return this.current; }
  redo() { if (this.canRedo) this.index += 1; return this.current; }
  reset(document) { this.states = [document]; this.index = 0; }
}

export function getBounds(object) {
  if ((object.kind === "line" || object.kind === "brush") && object.points?.length >= 2) {
    const xs = object.points.filter((_, index) => index % 2 === 0);
    const ys = object.points.filter((_, index) => index % 2 === 1);
    const x = Math.min(...xs) + object.x;
    const y = Math.min(...ys) + object.y;
    return { x, y, width: Math.max(1, Math.max(...xs) - Math.min(...xs)), height: Math.max(1, Math.max(...ys) - Math.min(...ys)) };
  }
  return { x: object.x, y: object.y, width: Math.abs(object.width), height: Math.abs(object.height) };
}

export function displaySize(object) {
  return {
    width: Math.round(Math.abs(object.width * (object.scaleX || 1))),
    height: Math.round(Math.abs(object.height * (object.scaleY || 1)))
  };
}
