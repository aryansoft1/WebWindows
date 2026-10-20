import assert from "node:assert/strict";
import fs from "node:fs";
import { MessageChannel } from "node:worker_threads";
import { APPLICATION_ACTIONS_CONTRACT, GRAPHICS_APPLICATION_ID, startApplicationActionsBridge } from "../apps/graphics/src/application-actions.js";

const root = new URL("../", import.meta.url);
const readJson = (path) => JSON.parse(fs.readFileSync(new URL(path, root), "utf8"));
const applicationContract = readJson("data/sdk/application-actions-v1.json");
const graphicsContract = readJson("data/sdk/graphics-actions-v1.json");
const permissions = readJson("data/sdk/permissions-v1.json");
const declarations = fs.readFileSync(new URL("data/sdk/webwindows-public-api-v1.d.ts", root), "utf8");
const deskTalk = fs.readFileSync(new URL("assets/js/desktalk.js", root), "utf8");
assert.equal(applicationContract.contract, APPLICATION_ACTIONS_CONTRACT);
assert.equal(applicationContract.approval.requiredForEveryCall, true);
assert.equal(applicationContract.approval.modelMayExecuteWithoutUserApproval, false);
assert.equal(applicationContract.targetPolicy.targets[0], GRAPHICS_APPLICATION_ID);
assert.deepEqual(graphicsContract.actions.filter((action) => action.aiProposable).map((action) => action.id), ["graphics.layer.addShape", "graphics.layer.addText"]);
assert(permissions.sourceDeclaration.declarablePermissionIds.includes("app.actions.invoke"));
assert(permissions.permissions.some((permission) => permission.id === "app.actions.invoke" && permission.prompt === "host-owned-user-action"));
assert.match(declarations, /WebWindowsApplicationActionsV1\?: WebWindowsPublicAPI\.ApplicationActionsV1/);
assert.match(deskTalk, /if\(allowGraphicsTools\)\{ payload\.tools=graphicsToolDefinitions\(\); payload\.tool_choice='auto'; \}/);
assert.match(deskTalk, /if\(!event\.isTrusted\|\|apply\.disabled\) return/);

const origin = "https://webwindows.test";
const state = { documentId: "doc_test", revision: 0, selectedObjectId: null };
let executions = 0;
const childListeners = new Map();
const received = [];
const receivedListeners = new Set();

const childWindow = {
  location: { origin },
  addEventListener(type, callback) {
    if (!childListeners.has(type)) childListeners.set(type, new Set());
    childListeners.get(type).add(callback);
  },
  removeEventListener(type, callback) { childListeners.get(type)?.delete(callback); },
  emit(type, event) { for (const callback of childListeners.get(type) || []) callback(event); }
};

let hostPort;
const hostWindow = {
  postMessage(message, targetOrigin) {
    assert.equal(targetOrigin, origin);
    assert.equal(message.contract, APPLICATION_ACTIONS_CONTRACT);
    assert.equal(message.appId, GRAPHICS_APPLICATION_ID);
    const channel = new MessageChannel();
    hostPort = channel.port2;
    hostPort.onmessage = (event) => {
      received.push(event.data);
      for (const callback of receivedListeners) callback(event.data);
    };
    hostPort.start();
    childWindow.emit("message", {
      source: hostWindow,
      origin,
      data: {
        contract: APPLICATION_ACTIONS_CONTRACT,
        version: 1,
        type: "connected",
        targetAppId: GRAPHICS_APPLICATION_ID,
        connectId: message.connectId,
        sessionId: "session_0123456789abcdef0123456789abcdef"
      },
      ports: [channel.port1]
    });
  }
};

const bridge = startApplicationActionsBridge({
  currentWindow: childWindow,
  hostWindow,
  actionRegistry: {
    execute(request) {
      executions += 1;
      assert.equal(request.actionId, "graphics.layer.addShape");
      state.revision += 1;
      return "shape_test";
    }
  },
  getDocumentState: () => ({ ...state })
});

function waitFor(predicate) {
  if (predicate()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      receivedListeners.delete(check);
      reject(new Error("Timed out waiting for the application action bridge."));
    }, 1000);
    function check() {
      if (!predicate()) return;
      clearTimeout(timer);
      receivedListeners.delete(check);
      resolve();
    }
    receivedListeners.add(check);
  });
}

function request(requestId, expectedRevision) {
  return {
    contract: APPLICATION_ACTIONS_CONTRACT,
    version: 1,
    type: "action.request",
    sessionId: "session_0123456789abcdef0123456789abcdef",
    requestId,
    targetAppId: GRAPHICS_APPLICATION_ID,
    documentId: state.documentId,
    expectedRevision,
    selectedObjectId: state.selectedObjectId,
    actionId: "graphics.layer.addShape",
    params: { kind: "ellipse", x: 10, y: 15, width: 80, height: 60, fill: "#ffffff", stroke: "#000000", strokeWidth: 2 }
  };
}

try {
  await waitFor(() => received.some((message) => message.type === "ready"));

  const validId = "request_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  hostPort.postMessage(request(validId, 0));
  await waitFor(() => received.some((message) => message.type === "action.result" && message.requestId === validId));
  const success = received.find((message) => message.type === "action.result" && message.requestId === validId);
  assert.equal(success.ok, true);
  assert.equal(success.revision, 1);
  assert.equal(executions, 1);

  const staleId = "request_bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
  hostPort.postMessage(request(staleId, 0));
  await waitFor(() => received.some((message) => message.type === "action.result" && message.requestId === staleId));
  const stale = received.find((message) => message.type === "action.result" && message.requestId === staleId);
  assert.equal(stale.ok, false);
  assert.equal(stale.error.code, "document-changed");
  assert.equal(executions, 1);

  hostPort.postMessage(request(validId, 1));
  await waitFor(() => received.filter((message) => message.type === "action.result" && message.requestId === validId).length === 2);
  const replay = received.filter((message) => message.type === "action.result" && message.requestId === validId)[1];
  assert.equal(replay.ok, false);
  assert.equal(replay.error.code, "replayed-request");
  assert.equal(executions, 1);

  const selectionId = "request_cccccccccccccccccccccccccccccccc";
  hostPort.postMessage({ ...request(selectionId, 1), actionId: "graphics.selection.delete", params: {}, selectedObjectId: "object_stale" });
  await waitFor(() => received.some((message) => message.type === "action.result" && message.requestId === selectionId));
  const staleSelection = received.find((message) => message.type === "action.result" && message.requestId === selectionId);
  assert.equal(staleSelection.ok, false);
  assert.equal(staleSelection.error.code, "selection-changed");
  assert.equal(executions, 1);
} finally {
  bridge.close();
  hostPort?.close();
}

process.stdout.write("Application Actions bridge smoke passed.\n");
