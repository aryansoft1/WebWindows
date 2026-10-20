import { validateActionRequest } from "./actions.js";

export const APPLICATION_ACTIONS_CONTRACT = "webwindows-application-actions-v1";
export const GRAPHICS_APPLICATION_ID = "com.aryansoft.webwindows.graphics";

function makeId(prefix) {
  const suffix = globalThis.crypto?.randomUUID?.().replace(/-/g, "") ||
    Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${prefix}_${suffix}`;
}

function cleanState(value) {
  if (!value || typeof value.documentId !== "string" || !value.documentId ||
      !Number.isSafeInteger(value.revision) || value.revision < 0 ||
      !(value.selectedObjectId === null || typeof value.selectedObjectId === "string" && value.selectedObjectId.length <= 120)) return null;
  return { documentId: value.documentId, revision: value.revision, selectedObjectId: value.selectedObjectId };
}

function rememberRequest(seen, requestId) {
  if (seen.has(requestId)) return false;
  seen.add(requestId);
  if (seen.size > 256) seen.delete(seen.values().next().value);
  return true;
}

export function startApplicationActionsBridge({
  currentWindow = window,
  hostWindow = window.parent,
  actionRegistry,
  getDocumentState
}) {
  if (!currentWindow || !hostWindow || hostWindow === currentWindow ||
      typeof actionRegistry?.execute !== "function" || typeof getDocumentState !== "function") {
    return { publishState() {}, close() {} };
  }

  const origin = currentWindow.location.origin;
  const connectId = makeId("connect");
  const seenRequestIds = new Set();
  let port = null;
  let sessionId = null;
  let closed = false;
  let queue = Promise.resolve();

  function postState(type = "state") {
    if (!port || closed) return;
    const state = cleanState(getDocumentState());
    if (!state) return;
    try {
      port.postMessage({
        contract: APPLICATION_ACTIONS_CONTRACT,
        version: 1,
        type,
        sessionId,
        ...state
      });
    } catch { /* host is closing */ }
  }

  function postResult(request, ok, fields = {}) {
    if (!port || closed) return;
    try {
      port.postMessage({
        contract: APPLICATION_ACTIONS_CONTRACT,
        version: 1,
        type: "action.result",
        sessionId,
        requestId: request.requestId,
        ok,
        ...fields
      });
    } catch { /* host is closing */ }
  }

  async function handleRequest(request) {
    const allowedKeys = ["contract", "version", "type", "sessionId", "requestId", "targetAppId", "documentId", "expectedRevision", "selectedObjectId", "actionId", "params"];
    if (!request || typeof request !== "object" || Array.isArray(request) ||
        Object.keys(request).some((key) => !allowedKeys.includes(key)) ||
        request.contract !== APPLICATION_ACTIONS_CONTRACT || request.version !== 1 ||
        request.type !== "action.request" || request.sessionId !== sessionId ||
        request.targetAppId !== GRAPHICS_APPLICATION_ID ||
        typeof request.requestId !== "string" || !/^request_[a-f0-9]{32}$/.test(request.requestId)) return;

    if (!rememberRequest(seenRequestIds, request.requestId)) {
      postResult(request, false, { error: { code: "replayed-request", message: "This action request was already handled." } });
      return;
    }

    const current = cleanState(getDocumentState());
    if (!current || current.documentId !== request.documentId || current.revision !== request.expectedRevision) {
      postResult(request, false, { error: { code: "document-changed", message: "The Graphics document changed. Review the action again." }, ...(current || {}) });
      return;
    }

    let clean;
    try { clean = validateActionRequest({ actionId: request.actionId, params: request.params }); }
    catch (error) {
      postResult(request, false, { error: { code: "invalid-action", message: String(error?.message || "Invalid action.").slice(0, 240) }, ...current });
      return;
    }
    if ((clean.actionId === "graphics.selection.delete" || clean.actionId === "graphics.selection.setProperties") &&
        request.selectedObjectId !== current.selectedObjectId) {
      postResult(request, false, { error: { code: "selection-changed", message: "The Graphics selection changed. Review the action again." }, ...current });
      return;
    }

    try {
      const result = actionRegistry.execute(clean);
      const next = cleanState(getDocumentState());
      if (result === false || result === undefined || !next || next.documentId !== current.documentId || next.revision <= current.revision) {
        postResult(request, false, { error: { code: "action-not-applied", message: "Graphics could not apply this action in the current document state." }, ...(next || current) });
        return;
      }
      postResult(request, true, { documentId: next.documentId, revision: next.revision });
    } catch (error) {
      const latest = cleanState(getDocumentState()) || current;
      postResult(request, false, { error: { code: "action-failed", message: String(error?.message || "The action failed.").slice(0, 240) }, ...latest });
    }
  }

  function onPortMessage(event) {
    const request = event.data;
    queue = queue.then(() => handleRequest(request)).catch(() => {
      postResult(request, false, { error: { code: "action-failed", message: "The action failed." } });
    });
  }

  function onHostMessage(event) {
    const data = event.data;
    if (closed || event.source !== hostWindow || event.origin !== origin || event.ports?.length !== 1 ||
        data?.contract !== APPLICATION_ACTIONS_CONTRACT || data.version !== 1 ||
        data.type !== "connected" || data.connectId !== connectId ||
        data.targetAppId !== GRAPHICS_APPLICATION_ID || typeof data.sessionId !== "string" ||
        !/^session_[a-f0-9]{32}$/.test(data.sessionId)) return;
    port?.close?.();
    port = event.ports[0];
    sessionId = data.sessionId;
    port.onmessage = onPortMessage;
    port.onmessageerror = () => close();
    port.start?.();
    postState("ready");
  }

  currentWindow.addEventListener("message", onHostMessage);
  try {
    hostWindow.postMessage({
      contract: APPLICATION_ACTIONS_CONTRACT,
      version: 1,
      type: "connect",
      connectId,
      appId: GRAPHICS_APPLICATION_ID
    }, origin);
  } catch { /* standalone preview or unavailable host */ }

  function close() {
    if (closed) return;
    closed = true;
    currentWindow.removeEventListener("message", onHostMessage);
    try { port?.postMessage({ contract: APPLICATION_ACTIONS_CONTRACT, version: 1, type: "close", sessionId }); } catch {}
    port?.close?.();
    port = null;
  }

  return { publishState: postState, close };
}
