const ACTIONS = new Set([
  "graphics.layer.addShape",
  "graphics.layer.addText",
  "graphics.selection.delete",
  "graphics.selection.setProperties"
]);
const SHAPE_KINDS = new Set(["rect", "ellipse", "line"]);
const COLOR = /^#[0-9a-f]{6}$/i;

export function validateActionRequest(request) {
  if (!request || typeof request !== "object" || Array.isArray(request) ||
      Object.keys(request).some((key) => !["actionId", "params"].includes(key)) ||
      !ACTIONS.has(request.actionId) || !request.params || typeof request.params !== "object" || Array.isArray(request.params)) {
    throw new TypeError("This Graphics action is not allowed.");
  }
  const params = request.params;
  const allowedFields = {
    "graphics.layer.addShape": ["kind", "x", "y", "width", "height", "fill", "stroke", "strokeWidth"],
    "graphics.layer.addText": ["text", "x", "y", "fontSize", "fill"],
    "graphics.selection.delete": [],
    "graphics.selection.setProperties": ["x", "y", "width", "height"]
  }[request.actionId];
  if (Object.keys(params).some((key) => !allowedFields.includes(key)) ||
      (request.actionId === "graphics.selection.setProperties" && Object.keys(params).length === 0)) {
    throw new TypeError("The action contains an unsupported parameter.");
  }
  if (request.actionId === "graphics.layer.addShape") {
    if (!SHAPE_KINDS.has(params.kind) || !finiteGeometry(params) || !COLOR.test(params.fill) || !COLOR.test(params.stroke)) {
      throw new TypeError("The shape action parameters are invalid.");
    }
  }
  if (request.actionId === "graphics.layer.addText") {
    if (typeof params.text !== "string" || !params.text.trim() || params.text.length > 10000 ||
      !Number.isFinite(params.x) || Math.abs(params.x) > 24000 || !Number.isFinite(params.y) || Math.abs(params.y) > 24000 || !Number.isFinite(params.fontSize) ||
        params.fontSize < 6 || params.fontSize > 400 || !COLOR.test(params.fill)) {
      throw new TypeError("The text action parameters are invalid.");
    }
  }
  if (request.actionId === "graphics.selection.setProperties" &&
      Object.entries(params).some(([key, value]) => !Number.isFinite(value) ||
        (key === "width" || key === "height" ? value < 1 || value > 24000 : Math.abs(value) > 24000))) {
    throw new TypeError("The selection properties are invalid.");
  }
  return { actionId: request.actionId, params: { ...params } };
}

function finiteGeometry(value) {
  return [value.x, value.y, value.width, value.height, value.strokeWidth].every(Number.isFinite) &&
    Math.abs(value.x) <= 24000 && Math.abs(value.y) <= 24000 &&
    value.width > 0 && value.width <= 24000 && value.height > 0 && value.height <= 24000 &&
    value.strokeWidth >= 0 && value.strokeWidth <= 128;
}

export class LocalActionRegistry {
  constructor(handlers) {
    this.handlers = new Map(Object.entries(handlers));
  }
  execute(request) {
    const clean = validateActionRequest(request);
    const handler = this.handlers.get(clean.actionId);
    if (typeof handler !== "function") throw new Error("The action is not available in this editor state.");
    return handler(clean.params);
  }
}

// This registry validates both local editor operations and the separately authorized
// MessageChannel bridge. The bridge owns caller identity and user confirmation.
