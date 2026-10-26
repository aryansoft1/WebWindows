import Konva from "konva";
import { imageAdjustments, resolveImageCrop } from "./model.js";

const MIN_ZOOM = 0.08;
const MAX_ZOOM = 8;

export class GraphicsStage {
  constructor(container, callbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.document = null;
    this.selectedId = null;
    this.selectedLayerId = null;
    this.tool = "select";
    this.zoom = 1;
    this.pan = { x: 0, y: 0 };
    this.nodes = new Map();
    this.imageCache = new Map();
    this.draft = null;
    this.cropDraft = null;
    this.cropSelection = null;
    this.cropOverlay = null;
    this.cropParts = null;
    this.spacePressed = false;
    this.panStart = null;
    this.touchPointers = new Map();
    this.pinchStart = null;
    this.stage = new Konva.Stage({ container, width: 1, height: 1, listening: true });
    this.sceneLayer = new Konva.Layer({ listening: true });
    this.overlayLayer = new Konva.Layer({ listening: true });
    this.viewGroup = new Konva.Group();
    this.sceneLayer.add(this.viewGroup);
    this.stage.add(this.sceneLayer, this.overlayLayer);
    this.transformer = new Konva.Transformer({
      rotateEnabled: true,
      keepRatio: false,
      ignoreStroke: true,
      padding: 2,
      anchorSize: 11,
      borderStroke: "#315efb",
      anchorStroke: "#315efb",
      anchorFill: "#ffffff",
      boundBoxFunc: (oldBox, newBox) => Math.abs(newBox.width) < 3 || Math.abs(newBox.height) < 3 ? oldBox : newBox
    });
    this.overlayLayer.add(this.transformer);
    this.stage.on("pointerdown", (event) => this.handlePointerDown(event));
    this.stage.on("pointermove", (event) => this.handlePointerMove(event));
    this.stage.on("pointerup pointercancel", (event) => this.handlePointerUp(event));
    this.stage.on("wheel", (event) => this.handleWheel(event));
    this.stage.on("click tap", (event) => {
      if (event.target === this.artboard || event.target === this.stage) this.callbacks.onSelect(null);
    });
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
  }

  destroy() {
    this.resizeObserver?.disconnect();
    this.stage.destroy();
    this.imageCache.clear();
  }

  resize() {
    const bounds = this.container.getBoundingClientRect();
    this.stage.size({ width: Math.max(1, Math.round(bounds.width)), height: Math.max(1, Math.round(bounds.height)) });
    this.applyView();
  }

  setDocument(document, selectedId = this.selectedId, selectedLayerId = this.selectedLayerId) {
    this.document = document;
    this.selectedId = selectedId;
    this.selectedLayerId = selectedLayerId;
    if (!document) return;
    this.render();
  }

  setSelection(id, layerId = this.selectedLayerId) {
    const changed = id !== this.selectedId;
    this.selectedId = id;
    if (layerId) this.selectedLayerId = layerId;
    const node = this.nodes.get(id);
    const layer = this.document?.layers.find((item) => item.id === this.selectedLayerId);
    this.transformer.nodes(node && this.tool === "select" && !layer?.locked ? [node] : []);
    if (this.tool === "crop" && changed) this.renderCropOverlay();
    this.overlayLayer.batchDraw();
  }

  setTool(tool) {
    if (tool === "crop") {
      const object = this.document?.layers.flatMap((layer) => layer.objects)
        .find((candidate) => candidate.id === this.selectedId && candidate.kind === "image");
      const layer = this.document?.layers.find((item) => item.id === this.selectedLayerId);
      if (!object || layer?.locked) return false;
    }
    this.tool = tool;
    this.cropDraft = null;
    if (tool !== "crop") {
      this.cropOverlay?.destroy();
      this.cropOverlay = null;
      this.cropParts = null;
      this.cropSelection = null;
      this.callbacks.onCropSelection?.(null);
    }
    this.container.style.cursor = tool === "select" ? "default" : tool === "text" ? "text" : "crosshair";
    this.render();
    return true;
  }

  setZoom(zoom) {
    this.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(zoom) || 1));
    this.pan = { x: 0, y: 0 };
    this.applyView();
  }

  fit() {
    this.zoom = 1;
    this.pan = { x: 0, y: 0 };
    this.applyView();
  }

  render() {
    if (!this.document) return;
    this.nodes.clear();
    this.cropOverlay = null;
    this.cropParts = null;
    this.cropDraft = null;
    this.cropSelection = null;
    this.viewGroup.destroyChildren();
    this.artboard = new Konva.Rect({
      x: 0, y: 0, width: this.document.width, height: this.document.height,
      fill: "#ffffff", stroke: "#d5dbe7", strokeWidth: 1 / this.currentScale(), name: "gfx-artboard"
    });
    this.viewGroup.add(this.artboard);
    this.document.layers.forEach((layer) => {
      if (!layer.visible) return;
      layer.objects.forEach((object) => {
        const node = this.createObjectNode(object, layer);
        if (!node) return;
        this.nodes.set(object.id, node);
        this.viewGroup.add(node);
      });
    });
    if (this.tool === "crop") this.renderCropOverlay();
    this.draftNode = null;
    this.applyView();
    this.setSelection(this.selectedId, this.selectedLayerId);
  }

  renderCropOverlay() {
    this.cropOverlay?.destroy();
    this.cropOverlay = null;
    this.cropParts = null;
    this.cropDraft = null;
    this.cropSelection = null;
    this.callbacks.onCropSelection?.(null);
    if (this.tool !== "crop" || !this.document) return;
    const layer = this.document.layers.find((item) => item.id === this.selectedLayerId);
    const object = layer?.objects.find((item) => item.id === this.selectedId && item.kind === "image");
    if (!object || layer.locked) return;
    const overlay = new Konva.Group({
      x: object.x, y: object.y, scaleX: object.scaleX || 1, scaleY: object.scaleY || 1,
      rotation: object.rotation || 0, listening: false, name: "gfx-crop-overlay"
    });
    const shade = () => new Konva.Rect({ fill: "rgba(8, 14, 24, .48)", listening: false });
    const top = shade();
    const left = shade();
    const right = shade();
    const bottom = shade();
    const frame = new Konva.Rect({
      stroke: "#ffffff", strokeWidth: 2 / this.currentScale(), dash: [7 / this.currentScale(), 4 / this.currentScale()],
      fill: "rgba(255,255,255,.025)", listening: false, shadowColor: "#101827", shadowBlur: 2 / this.currentScale()
    });
    overlay.add(top, left, right, bottom, frame);
    this.viewGroup.add(overlay);
    overlay.moveToTop();
    this.cropOverlay = overlay;
    this.cropParts = { top, left, right, bottom, frame, object };
    this.updateCropOverlay({ x: 0, y: 0, width: object.width, height: object.height });
  }

  updateCropOverlay(rect) {
    if (!this.cropParts) return;
    const { top, left, right, bottom, frame, object } = this.cropParts;
    const x = Math.max(0, Math.min(object.width, rect.x));
    const y = Math.max(0, Math.min(object.height, rect.y));
    const rightX = Math.max(x, Math.min(object.width, rect.x + rect.width));
    const bottomY = Math.max(y, Math.min(object.height, rect.y + rect.height));
    const width = rightX - x;
    const height = bottomY - y;
    top.setAttrs({ x: 0, y: 0, width: object.width, height: y });
    left.setAttrs({ x: 0, y, width: x, height });
    right.setAttrs({ x: rightX, y, width: Math.max(0, object.width - rightX), height });
    bottom.setAttrs({ x: 0, y: bottomY, width: object.width, height: Math.max(0, object.height - bottomY) });
    frame.setAttrs({ x, y, width, height });
    this.sceneLayer.batchDraw();
  }

  cropPointerPosition() {
    const node = this.nodes.get(this.selectedId);
    return node?.getRelativePointerPosition() || null;
  }

  getCropSelection() {
    if (!this.cropSelection || !this.cropParts) return null;
    const { object } = this.cropParts;
    const node = this.nodes.get(object.id);
    if (!node) return null;
    const rect = this.cropSelection;
    const image = this.imageCache.get(object.src);
    if (!image?.naturalWidth || !image.naturalHeight) return null;
    const source = resolveImageCrop(object, image.naturalWidth, image.naturalHeight);
    const origin = node.getTransform().point({ x: rect.x, y: rect.y });
    return {
      objectId: object.id,
      sourceWidth: image.naturalWidth,
      sourceHeight: image.naturalHeight,
      x: origin.x,
      y: origin.y,
      width: rect.width,
      height: rect.height,
      cropX: source.x + source.width * rect.x / object.width,
      cropY: source.y + source.height * rect.y / object.height,
      cropWidth: source.width * rect.width / object.width,
      cropHeight: source.height * rect.height / object.height
    };
  }

  createObjectNode(object, layer) {
    const node = new Konva.Group({
      x: object.x, y: object.y,
      scaleX: object.scaleX || 1, scaleY: object.scaleY || 1,
      rotation: object.rotation || 0,
      draggable: this.tool === "select" && !layer.locked,
      id: object.id,
      name: "gfx-object"
    });
    const common = {
      fill: object.fill || "#4f75ff",
      stroke: object.stroke || "#26344d",
      strokeWidth: Math.max(0, object.strokeWidth ?? 2),
      lineCap: "round", lineJoin: "round",
      listening: true
    };
    switch (object.kind) {
      case "rect":
        node.add(new Konva.Rect({ ...common, width: object.width, height: object.height, fillEnabled: object.fillEnabled !== false }));
        break;
      case "ellipse":
        node.add(new Konva.Ellipse({ ...common, x: object.width / 2, y: object.height / 2, radiusX: object.width / 2, radiusY: object.height / 2, fillEnabled: object.fillEnabled !== false }));
        break;
      case "line":
      case "brush":
        node.add(new Konva.Line({ ...common, points: object.points || [], tension: object.kind === "brush" ? 0.25 : 0, hitStrokeWidth: Math.max(8, object.strokeWidth || 2) }));
        break;
      case "text":
        node.add(new Konva.Text({
          ...common, text: object.text || "", width: Math.max(1, object.width), height: Math.max(object.fontSize || 40, object.height),
          fontSize: object.fontSize || 40, fontFamily: object.fontFamily || "Arial", lineHeight: object.lineHeight || 1.25,
          fill: object.fill || "#26344d", stroke: undefined, strokeWidth: 0,
          wrap: "word", listening: true
        }));
        break;
      case "image": {
        let image = this.imageCache.get(object.src);
        if (!image) {
          image = new Image();
          this.imageCache.set(object.src, image);
          image.src = object.src;
        }
        const addDecodedImage = () => {
          if (!node.getStage()) return;
          const crop = resolveImageCrop(object, image.naturalWidth, image.naturalHeight);
          const adjustments = imageAdjustments(object);
          let preview = image;
          const hasImageEdits = crop.x !== 0 || crop.y !== 0 || crop.width !== image.naturalWidth ||
            crop.height !== image.naturalHeight || adjustments.brightness !== 100 ||
            adjustments.contrast !== 100 || adjustments.saturation !== 100;
          if (hasImageEdits) {
            const scale = Math.min(1, Math.sqrt(2_000_000 / (crop.width * crop.height)));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(crop.width * scale));
            canvas.height = Math.max(1, Math.round(crop.height * scale));
            const context = canvas.getContext("2d");
            if (!context) return;
            context.filter = `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturation}%)`;
            context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height);
            preview = canvas;
          }
          const imageNode = new Konva.Image({ image: preview, width: object.width, height: object.height, listening: true });
          node.add(imageNode);
          this.sceneLayer.batchDraw();
        };
        if (image.complete && image.naturalWidth) addDecodedImage();
        else image.addEventListener("load", addDecodedImage, { once: true });
        break;
      }
      default: return null;
    }
    node.on("click tap", (event) => {
      event.cancelBubble = true;
      this.callbacks.onSelect(object.id, layer.id);
    });
    node.on("dragend", () => this.callbacks.onMove(object.id, node.x(), node.y()));
    node.on("transformend", () => this.callbacks.onTransform(object.id, {
      x: node.x(), y: node.y(), scaleX: node.scaleX(), scaleY: node.scaleY(), rotation: node.rotation()
    }));
    return node;
  }

  fitScale() {
    if (!this.document) return 1;
    const width = this.stage.width();
    const height = this.stage.height();
    return Math.max(0.001, Math.min((width - 72) / this.document.width, (height - 72) / this.document.height));
  }

  currentScale() { return Math.max(0.001, this.fitScale() * this.zoom); }

  applyView() {
    if (!this.document || !this.viewGroup) return;
    const scale = this.currentScale();
    const width = this.stage.width();
    const height = this.stage.height();
    const x = (width - this.document.width * scale) / 2 + this.pan.x;
    const y = (height - this.document.height * scale) / 2 + this.pan.y;
    this.viewGroup.position({ x, y });
    this.viewGroup.scale({ x: scale, y: scale });
    if (this.artboard) this.artboard.strokeWidth(1 / scale);
    this.sceneLayer.batchDraw();
    this.overlayLayer.batchDraw();
    this.callbacks.onZoom?.(this.zoom);
  }

  handleWheel(event) {
    if (!this.document) return;
    event.evt.preventDefault();
    const pointer = this.stage.getPointerPosition();
    if (!pointer) return;
    const oldScale = this.currentScale();
    const factor = event.evt.deltaY > 0 ? 0.9 : 1.1;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoom * factor));
    const nextScale = this.fitScale() * nextZoom;
    const originX = (this.stage.width() - this.document.width * oldScale) / 2 + this.pan.x;
    const originY = (this.stage.height() - this.document.height * oldScale) / 2 + this.pan.y;
    const worldX = (pointer.x - originX) / oldScale;
    const worldY = (pointer.y - originY) / oldScale;
    const nextX = pointer.x - worldX * nextScale;
    const nextY = pointer.y - worldY * nextScale;
    this.zoom = nextZoom;
    this.pan.x = nextX - (this.stage.width() - this.document.width * nextScale) / 2;
    this.pan.y = nextY - (this.stage.height() - this.document.height * nextScale) / 2;
    this.applyView();
  }

  handlePointerDown(event) {
    if (!this.document) return;
    if (event.evt.pointerType === "touch") {
      this.touchPointers.set(event.evt.pointerId, { x: event.evt.clientX, y: event.evt.clientY });
      if (this.touchPointers.size >= 2) {
        const [first, second] = [...this.touchPointers.values()];
        const center = this.pointerToStage({ x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 });
        const scale = this.currentScale();
        this.pinchStart = {
          distance: Math.max(1, Math.hypot(second.x - first.x, second.y - first.y)),
          zoom: this.zoom,
          worldX: (center.x - (this.stage.width() - this.document.width * scale) / 2 - this.pan.x) / scale,
          worldY: (center.y - (this.stage.height() - this.document.height * scale) / 2 - this.pan.y) / scale
        };
        this.draftNode?.destroy();
        this.draftNode = null;
        this.draft = null;
        return;
      }
    }
    const pointer = this.stage.getPointerPosition();
    if (!pointer) return;
    if (this.spacePressed || event.evt.button === 1) {
      this.panStart = { x: pointer.x, y: pointer.y, panX: this.pan.x, panY: this.pan.y };
      return;
    }
    if (this.tool === "crop") {
      const node = this.nodes.get(this.selectedId);
      if (!node || (event.target !== node && !node.isAncestorOf(event.target))) return;
      const position = this.cropPointerPosition();
      if (!position) return;
      event.cancelBubble = true;
      this.cropDraft = { x: position.x, y: position.y };
      this.cropSelection = null;
      this.callbacks.onCropSelection?.(null);
      this.updateCropOverlay({ x: position.x, y: position.y, width: 0, height: 0 });
      return;
    }
    if (event.target !== this.artboard && event.target !== this.stage) return;
    if (event.evt.pointerType === "touch" && this.tool === "select") {
      this.panStart = { x: pointer.x, y: pointer.y, panX: this.pan.x, panY: this.pan.y };
      return;
    }
    if (this.tool === "select") {
      this.callbacks.onSelect(null);
      return;
    }
    const position = this.viewGroup.getRelativePointerPosition();
    if (!position) return;
    if (this.tool === "text") {
      this.callbacks.onText(position.x, position.y);
      return;
    }
    if (!["rect", "ellipse", "line", "brush"].includes(this.tool)) return;
    this.draft = { kind: this.tool, startX: position.x, startY: position.y, points: [position.x, position.y] };
    this.updateDraft(position.x, position.y);
  }

  handlePointerMove(event) {
    if (event?.evt?.pointerType === "touch" && this.touchPointers.has(event.evt.pointerId)) {
      this.touchPointers.set(event.evt.pointerId, { x: event.evt.clientX, y: event.evt.clientY });
      if (this.pinchStart && this.touchPointers.size >= 2) {
        const [first, second] = [...this.touchPointers.values()];
        const distance = Math.max(1, Math.hypot(second.x - first.x, second.y - first.y));
        const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.pinchStart.zoom * distance / this.pinchStart.distance));
        const center = this.pointerToStage({ x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 });
        const nextScale = this.fitScale() * zoom;
        this.zoom = zoom;
        this.pan.x = center.x - this.pinchStart.worldX * nextScale - (this.stage.width() - this.document.width * nextScale) / 2;
        this.pan.y = center.y - this.pinchStart.worldY * nextScale - (this.stage.height() - this.document.height * nextScale) / 2;
        this.applyView();
        return;
      }
    }
    const pointer = this.stage.getPointerPosition();
    if (!pointer) return;
    if (this.panStart) {
      this.pan.x = this.panStart.panX + pointer.x - this.panStart.x;
      this.pan.y = this.panStart.panY + pointer.y - this.panStart.y;
      this.applyView();
      return;
    }
    if (this.cropDraft) {
      const position = this.cropPointerPosition();
      if (!position) return;
      const object = this.cropParts?.object;
      if (!object) return;
      const x = Math.max(0, Math.min(object.width, this.cropDraft.x));
      const y = Math.max(0, Math.min(object.height, this.cropDraft.y));
      const endX = Math.max(0, Math.min(object.width, position.x));
      const endY = Math.max(0, Math.min(object.height, position.y));
      const rect = { x: Math.min(x, endX), y: Math.min(y, endY), width: Math.abs(endX - x), height: Math.abs(endY - y) };
      this.updateCropOverlay(rect);
      return;
    }
    if (!this.draft) return;
    const position = this.viewGroup.getRelativePointerPosition();
    if (!position) return;
    if (this.draft.kind === "brush") this.draft.points.push(position.x, position.y);
    this.updateDraft(position.x, position.y);
  }

  updateDraft(x, y) {
    const draft = this.draft;
    if (!draft) return;
    const x1 = Math.min(draft.startX, x);
    const y1 = Math.min(draft.startY, y);
    const width = Math.max(1, Math.abs(x - draft.startX));
    const height = Math.max(1, Math.abs(y - draft.startY));
    if (!this.draftNode) {
      const width = this.callbacks.strokeWidth?.() || 2;
      const outline = this.callbacks.outlineEnabled?.() !== false;
      if (draft.kind === "rect") this.draftNode = new Konva.Rect({ fill: this.callbacks.fill(), fillEnabled: this.callbacks.fillEnabled?.() !== false, stroke: this.callbacks.stroke(), strokeWidth: outline ? width : 0, opacity: 0.72 });
      else if (draft.kind === "ellipse") this.draftNode = new Konva.Ellipse({ fill: this.callbacks.fill(), fillEnabled: this.callbacks.fillEnabled?.() !== false, stroke: this.callbacks.stroke(), strokeWidth: outline ? width : 0, opacity: 0.72 });
      else this.draftNode = new Konva.Line({ stroke: this.callbacks.stroke(), strokeWidth: width, lineCap: "round", lineJoin: "round", tension: draft.kind === "brush" ? 0.25 : 0, opacity: 0.85 });
      this.viewGroup.add(this.draftNode);
      this.draftNode.moveToTop();
    }
    if (draft.kind === "rect") this.draftNode.setAttrs({ x: x1, y: y1, width, height });
    else if (draft.kind === "ellipse") this.draftNode.setAttrs({ x: x1 + width / 2, y: y1 + height / 2, radiusX: width / 2, radiusY: height / 2 });
    else if (draft.kind === "line") this.draftNode.points([draft.startX, draft.startY, x, y]);
    else this.draftNode.points(draft.points);
    this.sceneLayer.batchDraw();
  }

  handlePointerUp(event) {
    if (event?.evt?.pointerType === "touch") {
      this.touchPointers.delete(event.evt.pointerId);
      if (this.touchPointers.size < 2) this.pinchStart = null;
      if (this.touchPointers.size > 0) return;
    }
    if (this.pinchStart) { this.pinchStart = null; return; }
    if (this.panStart) { this.panStart = null; return; }
    if (this.cropDraft) {
      const start = this.cropDraft;
      this.cropDraft = null;
      const position = this.cropPointerPosition();
      const object = this.cropParts?.object;
      if (!position || !object) return;
      const startX = Math.max(0, Math.min(object.width, start.x));
      const startY = Math.max(0, Math.min(object.height, start.y));
      const endX = Math.max(0, Math.min(object.width, position.x));
      const endY = Math.max(0, Math.min(object.height, position.y));
      const rect = { x: Math.min(startX, endX), y: Math.min(startY, endY), width: Math.abs(endX - startX), height: Math.abs(endY - startY) };
      if (rect.width < 4 || rect.height < 4) {
        this.cropSelection = null;
        this.callbacks.onCropSelection?.(null);
        this.updateCropOverlay({ x: 0, y: 0, width: object.width, height: object.height });
        return;
      }
      this.cropSelection = rect;
      this.updateCropOverlay(rect);
      this.callbacks.onCropSelection?.(rect);
      return;
    }
    if (!this.draft) return;
    const draft = this.draft;
    this.draft = null;
    this.draftNode?.destroy();
    this.draftNode = null;
    let object;
    const lastX = draft.kind === "brush" ? Math.max(...draft.points.filter((_, index) => index % 2 === 0)) : draft.startX;
    const lastY = draft.kind === "brush" ? Math.max(...draft.points.filter((_, index) => index % 2 === 1)) : draft.startY;
    const pointer = this.stage.getPointerPosition();
    const end = pointer ? this.viewGroup.getRelativePointerPosition() : null;
    const endX = draft.kind === "brush" ? lastX : (end?.x ?? lastX);
    const endY = draft.kind === "brush" ? lastY : (end?.y ?? lastY);
    const x = Math.min(draft.startX, endX);
    const y = Math.min(draft.startY, endY);
    const width = Math.max(2, Math.abs(endX - draft.startX));
    const height = Math.max(2, Math.abs(endY - draft.startY));
    if (draft.kind === "line") {
      object = { kind: "line", x, y, width, height, points: [draft.startX - x, draft.startY - y, endX - x, endY - y] };
    } else if (draft.kind === "brush") {
      const xs = draft.points.filter((_, index) => index % 2 === 0);
      const ys = draft.points.filter((_, index) => index % 2 === 1);
      const minX = Math.min(...xs); const minY = Math.min(...ys);
      object = { kind: "brush", x: minX, y: minY, width: Math.max(2, Math.max(...xs) - minX), height: Math.max(2, Math.max(...ys) - minY), points: draft.points.map((value, index) => value - (index % 2 === 0 ? minX : minY)) };
    } else {
      object = { kind: draft.kind, x, y, width, height };
    }
    this.callbacks.onDraw(object);
  }

  pointerToStage(pointer) {
    const bounds = this.container.getBoundingClientRect();
    return { x: pointer.x - bounds.left, y: pointer.y - bounds.top };
  }

  setSpacePressed(value) {
    this.spacePressed = value;
    if (value) this.container.style.cursor = "grab";
    else this.container.style.cursor = this.tool === "select" ? "default" : "crosshair";
  }
}
