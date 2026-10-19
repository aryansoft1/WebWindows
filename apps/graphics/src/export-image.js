import { imageAdjustments, MAX_CANVAS_PIXELS, normalizeDimensions, resolveImageCrop } from "./model.js";

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("An embedded image could not be decoded."));
    image.src = source;
  });
}

export async function renderImage(project, mimeType, quality = 0.92) {
  const { width, height } = normalizeDimensions(project.width, project.height);
  if (width * height > MAX_CANVAS_PIXELS) throw new RangeError("This image is above the export pixel limit.");
  const canvas = globalThis.document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { alpha: mimeType !== "image/jpeg" });
  if (!context) throw new Error("Canvas export is unavailable.");
  if (mimeType === "image/jpeg") {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
  }
  const decodedImages = new Map();
  for (const layer of project.layers) {
    if (!layer.visible) continue;
    for (const object of layer.objects) {
      await drawObject(context, object, decodedImages);
    }
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("The browser could not encode this image format.")), mimeType, quality);
  });
}

async function drawObject(context, object, decodedImages) {
  const sx = object.scaleX || 1;
  const sy = object.scaleY || 1;
  context.save();
  context.translate(object.x + object.width / 2, object.y + object.height / 2);
  context.rotate((object.rotation || 0) * Math.PI / 180);
  context.scale(sx, sy);
  context.translate(-object.width / 2, -object.height / 2);
  context.fillStyle = object.fill || "#4f75ff";
  context.strokeStyle = object.stroke || "#26344d";
  context.lineWidth = Math.max(0.5, object.strokeWidth || 2);
  context.lineCap = "round";
  context.lineJoin = "round";
  switch (object.kind) {
    case "rect":
      context.beginPath(); context.rect(0, 0, object.width, object.height);
      if (object.fillEnabled !== false) context.fill();
      if (object.strokeWidth !== 0) context.stroke();
      break;
    case "ellipse":
      context.beginPath(); context.ellipse(object.width / 2, object.height / 2, Math.max(0.5, object.width / 2), Math.max(0.5, object.height / 2), 0, 0, Math.PI * 2);
      if (object.fillEnabled !== false) context.fill();
      if (object.strokeWidth !== 0) context.stroke();
      break;
    case "line":
    case "brush":
      if (object.points?.length >= 4) {
        context.beginPath();
        context.moveTo(object.points[0], object.points[1]);
        for (let index = 2; index < object.points.length; index += 2) context.lineTo(object.points[index], object.points[index + 1]);
        context.stroke();
      }
      break;
    case "text":
      context.fillStyle = object.fill || "#26344d";
      context.font = `${object.fontStyle || "normal"} ${object.fontSize || 40}px ${JSON.stringify(object.fontFamily || "Arial")}`;
      context.textBaseline = "top";
      String(object.text || "").split("\n").forEach((line, index) => context.fillText(line, 0, index * (object.lineHeight || 1.25) * (object.fontSize || 40), Math.max(1, object.width)));
      break;
    case "image": {
      let image = decodedImages.get(object.src);
      if (!image) { image = await loadImage(object.src); decodedImages.set(object.src, image); }
      const crop = resolveImageCrop(object, image.naturalWidth, image.naturalHeight);
      const adjustments = imageAdjustments(object);
      context.filter = `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturation}%)`;
      context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, object.width, object.height);
      break;
    }
  }
  context.restore();
}
