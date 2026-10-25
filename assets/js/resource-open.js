(function () {
  "use strict";

  let pendingMedia = null;

  function t(text) {
    try {
      if (window.WebWindowsI18n && typeof window.WebWindowsI18n.translate === "function") {
        return window.WebWindowsI18n.translate(text);
      }
    } catch (_) {}
    return text;
  }

  function stableId(value) {
    let hash = 2166136261;
    const text = String(value || "");
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
  }

  async function openSpreadsheet(resource, app) {
    const query = new URLSearchParams({
      source: "cloud",
      scope: resource.scope || "public",
      nodeId: resource.nodeId || "local-main",
      path: resource.path || "",
      name: resource.name || "工作表.xlsx",
      readUrl: resource.url || "",
      readOnly: resource.permissions?.edit === true ? "0" : "1"
    });
    if (resource.editorDataUrl) query.set("editorDataUrl", resource.editorDataUrl);
    if (resource.saveEndpoint) query.set("saveEndpoint", resource.saveEndpoint);

    const identity = [
      "sheet-editor",
      resource.nodeId || "local-main",
      resource.scope || "public",
      resource.path || resource.name
    ].join(":");
    await window.WebWindows.apps.launch(app.id, {
      instanceId: `sheet-${stableId(identity)}`,
      resource,
      title: `${app.name} - ${resource.name || "工作表"}`,
      url: `worker_SheetCreater.html?${query.toString()}`
    });
  }

  async function openWriteEditor(resource, app) {
    const query = new URLSearchParams({
      source: "cloud",
      scope: resource.scope || "public",
      nodeId: resource.nodeId || "local-main",
      path: resource.path || "",
      name: resource.name || "文档.docx",
      readUrl: resource.url || "",
      readOnly: resource.permissions?.edit === true ? "0" : "1"
    });
    if (resource.editorDataUrl) query.set("editorDataUrl", resource.editorDataUrl);
    if (resource.saveEndpoint) query.set("saveEndpoint", resource.saveEndpoint);

    const identity = [
      "write-editor",
      resource.nodeId || "local-main",
      resource.scope || "public",
      resource.path || resource.name
    ].join(":");
    await window.WebWindows.apps.launch(app.id, {
      instanceId: `write-${stableId(identity)}`,
      resource,
      title: `${app.name} - ${resource.name || "文档"}`,
      url: `worker_WriteEditor.html?${query.toString()}`
    });
  }

  async function openSlideEditor(resource, app) {
    const query = new URLSearchParams({
      source: "cloud",
      scope: resource.scope || "public",
      nodeId: resource.nodeId || "local-main",
      path: resource.path || "",
      name: resource.name || "演示文稿.pptx",
      readUrl: resource.url || "",
      readOnly: "1"
    });
    const identity = [
      "slide-editor",
      resource.nodeId || "local-main",
      resource.scope || "public",
      resource.path || resource.name
    ].join(":");
    await window.WebWindows.apps.launch(app.id, {
      instanceId: `slide-${stableId(identity)}`,
      resource,
      title: `${app.name} - ${resource.name || "演示文稿"}`,
      url: `worker_SlideEditor.html?${query.toString()}`
    });
  }

  function mediaKind(resource) {
    const mimeType = String(resource.mimeType || resource.type || "").toLowerCase();
    if (mimeType.startsWith("audio/")) return "audio";
    if (mimeType.startsWith("video/")) return "video";
    const extension = String(resource.name || "").split(".").pop().toLowerCase();
    if (["mp3", "wav", "ogg", "oga", "m4a", "aac", "flac", "opus"].includes(extension)) return "audio";
    if (["mp4", "webm", "mov", "m4v", "ogv", "mkv"].includes(extension)) return "video";
    return "";
  }

  function safeMediaDescriptor(resource) {
    const kind = mediaKind(resource);
    if (!kind) throw new Error(t("APlay 不支持此媒体格式。"));
    const candidate = resource.url || resource.readUrl;
    if (!candidate) throw new Error(t("媒体资料缺少可用的读取地址。"));
    const url = new URL(candidate, window.location.href);
    if (!["http:", "https:", "blob:"].includes(url.protocol)) {
      throw new Error(t("媒体资料读取地址不安全。"));
    }
    if (resource.scope === "device" && url.protocol !== "blob:") {
      throw new Error(t("设备媒体必须通过受控临时地址打开。"));
    }
    if (url.protocol === "blob:" && !url.href.startsWith(`blob:${window.location.origin}/`)) {
      throw new Error(t("媒体临时地址不属于当前 WebWindows 会话。"));
    }
    return Object.freeze({
      name: String(resource.name || (kind === "audio" ? t("音频") : t("视频"))).slice(0, 240),
      mimeType: String(resource.mimeType || resource.type || "").slice(0, 120),
      kind,
      url: url.href,
      source: resource.scope === "device" ? "device" : (resource.scope === "private" ? "private" : "public")
    });
  }

  function aplayFrame() {
    return document.querySelector("#win-aplay iframe");
  }

  function deliverPendingMedia(frame) {
    if (!pendingMedia || !frame?.contentWindow) return false;
    frame.contentWindow.postMessage({
      type: "webwindows-aplay-open-media",
      media: pendingMedia
    }, window.location.origin);
    return true;
  }

  async function openMedia(resource, app) {
    pendingMedia = safeMediaDescriptor(resource);
    await window.WebWindows.apps.launch(app.id, {
      instanceId: "aplay",
      title: `${app.name} - ${pendingMedia.name}`,
      url: app.entry
    });
    const frame = aplayFrame();
    if (!frame) throw new Error(t("APlay 窗口未能启动。"));
    deliverPendingMedia(frame);
    frame.addEventListener("load", () => deliverPendingMedia(frame), { once: true });
  }

  async function openGraphics(resource, app) {
    const query = new URLSearchParams({
      source: "cloud",
      scope: resource.scope || "private",
      path: resource.path || "",
      name: resource.name || "design.wwgfx",
      readUrl: resource.url || resource.readUrl || "",
      writeUrl: resource.writeUrl || "/cloud/browser/private-resource.asp"
    });
    const revision = resource.revision || resource.etag;
    if (typeof revision === "string" && revision.length <= 160) query.set("revision", revision);
    const identity = ["graphics", resource.nodeId || "local-main", resource.scope || "private", resource.path || resource.name].join(":");
    const appUrl = new URL(app.entry, window.location.href);
    for (const [key, value] of query) appUrl.searchParams.set(key, value);
    await window.WebWindows.apps.launch(app.id, {
      instanceId: `graphics-${stableId(identity)}`,
      title: `${app.name} - ${resource.name || "Graphics"}`,
      url: `${appUrl.pathname}${appUrl.search}${appUrl.hash}`
    });
  }

  async function openGeneric(resource, app) {
    const resourceUrl = resource.url || resource.readUrl || "";
    if (!resourceUrl) {
      window.alert(t("此文件暂时没有可用的打开方式。"));
      return;
    }
    const extension = String(resource.name || resource.path || "").toLowerCase();
    const mimeType = String(resource.mimeType || resource.type || "").toLowerCase();
    const isPdf = mimeType === "application/pdf" || /\.pdf(?:$|[?#])/.test(extension);
    const targetUrl = isPdf
      ? (() => {
          const viewerUrl = new URL("/pdf-viewer.html", window.location.origin);
          viewerUrl.searchParams.set("scope", resource.scope || "public");
          viewerUrl.searchParams.set("nodeId", resource.nodeId || "local-main");
          viewerUrl.searchParams.set("path", resource.path || "");
          viewerUrl.searchParams.set("name", resource.name || "document.pdf");
          viewerUrl.searchParams.set("readUrl", resourceUrl);
          viewerUrl.searchParams.set("editable", resource.permissions?.edit === true ? "1" : "0");
          if (resource.saveEndpoint) viewerUrl.searchParams.set("saveEndpoint", resource.saveEndpoint);
          if (resource.writeUrl) viewerUrl.searchParams.set("writeUrl", resource.writeUrl);
          return `${viewerUrl.pathname}${viewerUrl.search}`;
        })()
      : resourceUrl;
    const identity = [
      "resource",
      resource.nodeId || "local-main",
      resource.scope || "public",
      resource.path || resource.name
    ].join(":");
    await window.WebWindows.apps.launch(app.id, {
      instanceId: `resource-${stableId(identity)}`,
      resource,
      title: resource.name || app.name,
      url: targetUrl
    });
  }

  window.openResource = async function (resource) {
    if (!resource || resource.protocol !== "webwindows-cloud-resource") {
      throw new Error(t("无效的 WebWindows 云资源描述。"));
    }
    const resolution = await window.WebWindows?.apps?.resolveResource(resource);
    if (!resolution) {
      window.alert(t("没有已安装的应用可以打开此文件。"));
      return;
    }

    switch (resolution.handler.adapter) {
      case "cloud-sheet":
        await openSpreadsheet(resource, resolution.app);
        return;
      case "cloud-write":
        await openWriteEditor(resource, resolution.app);
        return;
      case "cloud-slide":
        await openSlideEditor(resource, resolution.app);
        return;
      case "cloud-graphics":
        await openGraphics(resource, resolution.app);
        return;
      case "cloud-media":
        await openMedia(resource, resolution.app);
        return;
      case "direct-url":
        await openGeneric(resource, resolution.app);
        return;
      default:
        throw new Error(`${t("应用")} ${resolution.app.name} ${t("缺少可用的云资源启动适配器。")}`);
    }
  };

  window.addEventListener("message", async (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.data?.type === "webwindows-aplay-ready") {
      const frame = aplayFrame();
      if (frame?.contentWindow === event.source) deliverPendingMedia(frame);
      return;
    }
    if (event.data?.type !== "webwindows-open-resource") return;
    try {
      await window.openResource(event.data.resource);
    } catch (error) {
      console.error("[ResourceOpen]", error);
      window.alert(t(error.message || "资料打开失败。"));
    }
  });
})();
