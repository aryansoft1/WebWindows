/* 桌影 app.js：全局命名空间、能力探测、工程数据状态与持久化、顶栏动作。
 * 工程脚本使用经典脚本；window.WebWindows 可能不存在。
 * 宿主 API 先能力探测，文件操作统一经 WebWindows 文件对话框，缺失时明确提示。 */
(function () {
  "use strict";
  var ZY = (window.ZY = window.ZY || {});

  var STORAGE_PROJECT_KEY = "ww.deskshadow.project.v1"; /* 工程数据 localStorage 键 */
  var FPS = 30; /* 标尺帧刻度的默认帧率 */

  /* ---------------- 工具 ---------------- */

  function uid(prefix) {
    return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function fmtTime(totalSeconds) {
    var s = Math.max(0, totalSeconds || 0);
    var m = Math.floor(s / 60);
    var r = s - m * 60;
    var pad = String(m);
    if (pad.length < 2) pad = "0" + pad;
    return pad + ":" + (r < 10 ? "0" : "") + r.toFixed(1);
  }

  /* ---------------- 会话级运行态 ---------------- */

  var session = {
    mediaUrls: {} /* mediaId -> 本地 objectURL；二进制不入工程文件，仅会话内可用 */
  };
  var mediaImportProject = null;
  var mediaImportQueue = Promise.resolve();

  var ui = {
    selection: null /* { kind: "clip"|"caption", id } */,
    playhead: 0 /* 播放头（秒） */
  };

  /* ---------------- 工程模型 ----------------
   * 工程根对象（localStorage / 保存下载 / 打开加载三者同构）：
   *   format / formatVersion：格式标识与兼容版本号
   *   settings.aspectRatio   画幅预设（16:9|9:16|1:1|4:5），作用于预览画框与 V3 导出
   *   media[]                素材登记表（仅元数据；媒体二进制不入工程文件，见 README 诚实边界）
   *   clips[]                视频轨/音频轨片段
   *     .track     "video" | "audio"
   *     .mediaId   指向 media[]；null = 无媒质的空片段（排版占位）
   *     .start     片段在时间线上的起点（秒）
   *     .duration  片段时长（秒）
   *     .speed     变速倍率（0.25~4，暂存倍率；保持音调的重采样属导出管线 V3）
   *     .volume    音量单值（0~1.5；音量曲线关键帧属 V2+）
   *     .filter    滤镜预设键（见 clips.js ZY.clips.FILTER_PRESETS；CSS filter 字符串常量）
   *     .transitionOut 与相邻同轨片段衔接处的过渡（none|crossfade|fadeBlack|flashWhite）
   *   captions[]             字幕卡：start/end 秒、text、fontSize、outline（描边）、align（底部居中，V1 固定值）
   */
  function defaultProject() {
    return {
      format: "webwindows.zhuoying.project",
      formatVersion: 1,
      id: uid("proj"),
      name: "未命名工程",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      settings: { fps: FPS, aspectRatio: "16:9" },
      media: [],
      clips: [],
      captions: []
    };
  }

  var project = defaultProject();

  function persist() {
    project.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_PROJECT_KEY, JSON.stringify(protect(project)));
    } catch (e) {
      statusMessage("工程未能写入 localStorage：" + e.message, true);
    }
  }

  /* objectURL 这类会话字段绝不写入持久层。 */
  function protect(root) {
    return {
      format: root.format,
      formatVersion: root.formatVersion,
      id: root.id,
      name: root.name,
      createdAt: root.createdAt,
      updatedAt: root.updatedAt,
      settings: root.settings,
      media: root.media,
      clips: root.clips,
      captions: root.captions
    };
  }

  function loadPersisted() {
    var raw = null;
    try {
      raw = localStorage.getItem(STORAGE_PROJECT_KEY);
    } catch (e) { return; }
    if (!raw) return;
    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      statusMessage("既有工程数据解析失败，已使用新工程", true);
      return;
    }
    if (parsed && parsed.format === project.format) project = parsed;
  }

  function setSelection(kind, id) {
    ui.selection = kind && id ? { kind: kind, id: id } : null;
    if (ZY.clips) ZY.clips.render();
    ZY.timeline.render();
    updateStatusfields();
  }

  function selectedClip() {
    if (!ui.selection || ui.selection.kind !== "clip") return null;
    return findClipById(ui.selection.id);
  }

  function findClipById(id) {
    var i;
    for (i = 0; i < project.clips.length; i++) {
      if (project.clips[i].id === id) return project.clips[i];
    }
    return null;
  }

  function findCaptionById(id) {
    var i;
    for (i = 0; i < project.captions.length; i++) {
      if (project.captions[i].id === id) return project.captions[i];
    }
    return null;
  }

  function addClip(track, opts) {
    var clip = {
      id: uid("c"),
      track: track, /* "video" | "audio" */
      name: (opts && opts.name) || "空片段",
      mediaId: (opts && opts.mediaId) || null,
      start: (opts && typeof opts.start === "number") ? opts.start : 0,
      duration: (opts && opts.duration) || 4,
      speed: 1,
      volume: 1,
      filter: "none",
      transitionOut: "none"
    };
    project.clips.push(clip);
    persist();
    return clip;
  }

  function removeClip(id) {
    var i;
    for (i = 0; i < project.clips.length; i++) {
      if (project.clips[i].id === id) { project.clips.splice(i, 1); break; }
    }
    if (ui.selection && ui.selection.id === id) ui.selection = null;
    persist();
    if (ZY.clips) ZY.clips.render();
    ZY.timeline.render();
    updateStatusfields();
  }

  function removeCaption(id) {
    var i;
    for (i = 0; i < project.captions.length; i++) {
      if (project.captions[i].id === id) { project.captions.splice(i, 1); break; }
    }
    if (ui.selection && ui.selection.id === id) ui.selection = null;
    persist();
    ZY.clips.render();
    ZY.timeline.render();
    updateStatusfields();
  }

  function addCaptionAt(sec) {
    var cap = {
      id: uid("t"),
      start: Math.max(0, Math.round(sec * 10) / 10),
      end: Math.max(0, Math.round(sec * 10) / 10) + 2,
      text: "字幕卡",
      fontSize: 24,
      outline: true,
      align: "bottom-center" /* V1 固定底部居中 */
    };
    project.captions.push(cap);
    ui.selection = { kind: "caption", id: cap.id };
    persist();
    ZY.clips.render();
    ZY.timeline.render();
    updateStatusfields();
    return cap;
  }

  /* ---------------- 能力探测（诊断面板数据源） ---------------- */
  /* 探测结果如实记录，不做任何“乐观假设”；以下 boolean 均为真实检测结果。 */

  function webWindowsObject() {
    try {
      if (window.WebWindows && typeof window.WebWindows === "object") return window.WebWindows;
    } catch (e) {}
    try {
      if (window.parent !== window && window.parent.WebWindows && typeof window.parent.WebWindows === "object") {
        return window.parent.WebWindows;
      }
    } catch (e) {}
    try {
      if (window.top !== window && window.top.WebWindows && typeof window.top.WebWindows === "object") {
        return window.top.WebWindows;
      }
    } catch (e) {}
    return null;
  }

  function fileDialogApi() {
    var candidates = [];
    try { candidates.push(window.WebWindows); } catch (e) {}
    try {
      if (window.parent !== window) candidates.push(window.parent.WebWindows);
    } catch (e) {}
    try {
      if (window.top !== window && window.top !== window.parent) candidates.push(window.top.WebWindows);
    } catch (e) {}
    for (var i = 0; i < candidates.length; i++) {
      var api = candidates[i] && candidates[i].fileDialog;
      if (api && typeof api.open === "function" && typeof api.read === "function") return api;
    }
    return null;
  }

  var fileDialogLoadPromise = null;

  function ensureFileDialogApi() {
    var api = fileDialogApi();
    if (api) return Promise.resolve(api);
    try {
      if (window.self !== window.top) return Promise.resolve(null);
    } catch (e) {
      return Promise.resolve(null);
    }
    if (!fileDialogLoadPromise) {
      fileDialogLoadPromise = new Promise(function (resolve) {
        var script = document.createElement("script");
        script.src = "/assets/js/cloud-file-dialog.js?v=20261024-deskshadow-1";
        script.onload = function () { resolve(fileDialogApi()); };
        script.onerror = function () { resolve(null); };
        document.head.appendChild(script);
      });
    }
    return fileDialogLoadPromise;
  }

  function detectEnvironment() {
    var ww = webWindowsObject();
    var fileDialog = fileDialogApi();
    var info = {
      /* WebWindows Host 是否存在（真值仅指检测到宿主对象，不代表功能可用） */
      hostDetected: !!(ww && typeof ww === "object"),
      isIframed: false,
      origin: "",
      deviceNamespace: !!(ww && ww.device && typeof ww.device === "object"),
      fileDialogNamespace: !!fileDialog,
      fileDialogOpen: !!(fileDialog && typeof fileDialog.open === "function" && typeof fileDialog.read === "function"),
      fileDialogSaveBlob: !!(fileDialog && typeof fileDialog.saveBlob === "function"),
      dialogNamespace: !!(ww && ww.dialog && typeof ww.dialog === "object"),
      aiNamespace: !!(ww && ww.ai && typeof ww.ai === "object"),
      aiRequestAssist: !!(ww && ww.ai && typeof ww.ai.requestAssist === "function"),
      localStorage: (function () {
        try { localStorage.setItem("ww.deskshadow.probe", "1"); localStorage.removeItem("ww.deskshadow.probe"); return true; }
        catch (e) { return false; }
      })(),
      mediaRecorder: typeof MediaRecorder !== "undefined",
      webCodecsVideoEncoder: typeof window.VideoEncoder === "function",
      webCodecsVideoDecoder: typeof window.VideoDecoder === "function",
      webCodecsAudioEncoder: typeof window.AudioEncoder === "function",
      captureStream: typeof HTMLCanvasElement !== "undefined" && typeof HTMLCanvasElement.prototype.captureStream === "function"
    };
    try {
      info.isIframed = window.self !== window.top;
    } catch (e) {
      info.isIframed = true;
    }
    try {
      info.origin = String(location.origin || location.href || "");
    } catch (e) {
      info.origin = "unknown";
    }
    return info;
  }

  var envInfo = null;

  function env() {
    if (!envInfo) envInfo = detectEnvironment();
    return envInfo;
  }

  /* ---------------- 顶栏动作（WebWindows 云文件对话框） ---------------- */

  function statusMessage(msg, isWarn) {
    var el = document.getElementById("status-host");
    if (el) el.textContent = msg || "";
    if (el) el.dataset.warn = isWarn ? "1" : "0";
  }

  function newProject() {
    try {
      replaceProject(defaultProject(), []);
      statusMessage("已新建工程");
    } catch (error) { statusMessage(error.message, true); }
  }

  /* 打开工程：通过 WebWindows 云文件对话框选择并读取工程文件。 */
  function openProject() {
    var api = fileDialogApi();
    if (!api || typeof api.open !== "function" || typeof api.read !== "function") {
      statusMessage("WebWindows 云文件对话框未就绪，无法打开工程。请在 WebWindows 中打开桌影。", true);
      return;
    }
    var owner = project;
    api.open({
      title: ZY.i18n.t("打开桌影工程"),
      fileTypes: [{ name: ZY.i18n.t("桌影工程"), extensions: ["json"] }],
      multiple: false,
      purpose: "deskshadow-project-open",
      location: "private"
    }).then(async function (resource) {
      if (!resource || project !== owner) return;
      var blob = await api.read(resource);
      var data = JSON.parse(await blob.text());
      if (project !== owner) return;
      replaceProject(data, []);
      statusMessage("工程已载入：" + project.name + (resource.name ? "（" + resource.name + "）" : ""));
    }).catch(function (error) {
      statusMessage("打开工程失败：" + (error && error.message || error), true);
    });
  }

  function loaded(data) {
    if (!data || data.format !== project.format || data.formatVersion !== 1) {
      throw new Error("不是桌影 V1 工程文件（format/formatVersion 不匹配）");
    }
    project = defaultProject();
    var keys = ["id", "name", "createdAt", "updatedAt", "settings", "media", "clips", "captions"];
    var i;
    for (i = 0; i < keys.length; i++) {
      if (data[keys[i]] !== undefined) project[keys[i]] = data[keys[i]];
    }
    /* 载入的工程不含媒体二进制：引用此工程 media 里的素材没有本地 URL，预览不可用，须重新导入 —— 如实提示 */
    session.mediaUrls = {};
    var v = ZY.player.videoEl();
    if (v) v.removeAttribute("src");
    ui.selection = null;
    ui.playhead = 0;
    if (ZY.clips) ZY.clips.render();
    ZY.timeline.render();
  }

  /* 切换模板/工程时释放旧的会话媒体与解码器，再挂载新来源。 */
  function replaceProject(data, sources) {
    if (!data || data.format !== "webwindows.zhuoying.project" || data.formatVersion !== 1 || !Array.isArray(data.clips) || !Array.isArray(data.media) || !Array.isArray(data.captions)) throw new Error("工程结构无效。");
    if (ZY.export && ZY.export.state.active) throw new Error("请等待导出完成再切换工程。");
    ZY.player.pause();
    Object.keys(session.mediaPipelines || {}).forEach(function (id) {
      try { session.mediaPipelines[id].pipeline.destroy(); } catch (_) {}
    });
    Object.keys(session.mediaUrls).forEach(function (id) { URL.revokeObjectURL(session.mediaUrls[id]); });
    session.mediaPipelines = {};
    session.mediaProviders = {};
    mediaImportProject = null;
    mediaImportQueue = Promise.resolve();
    loaded(data);
    (sources || []).forEach(function (source) {
      session.mediaUrls[source.id] = URL.createObjectURL(source.blob);
      session.mediaProviders[source.id] = ZY.pipeline.makeSliceProvider(source.blob);
    });
    persist();
    rerenderAll();
    ZY.player.seekTo(0);
    updateStatusfields();
  }

  /* 保存工程：使用 WebWindows 云文件对话框选择私人云资料保存位置。 */
  function saveProject() {
    var api = fileDialogApi();
    if (!api || typeof api.saveBlob !== "function") {
      statusMessage("WebWindows 云文件保存对话框未就绪，无法保存工程。请在 WebWindows 中打开桌影。", true);
      return;
    }
    var text = JSON.stringify(protect(project), null, 2);
    var filename = (project.name || "project").replace(/[\\/:*?"<>|]/g, "_") + ".zhuoying.json";
    api.saveBlob({
      title: ZY.i18n.t("保存桌影工程"),
      suggestedName: filename,
      fileTypes: [{ name: ZY.i18n.t("桌影工程"), extensions: ["json"] }],
      purpose: "deskshadow-project-save",
      location: "private"
    }, new Blob([text], { type: "application/json;charset=utf-8" })).then(function (resource) {
      if (resource) statusMessage("工程已保存到云资料：" + (resource.path || resource.name || filename));
      else statusMessage("已取消保存工程");
    }).catch(function (error) {
      statusMessage("保存工程失败：" + (error && error.message || error), true);
    });
  }

  function mediaMimeType(resource, blob) {
    var name = String(resource && (resource.name || resource.path) || "");
    var extension = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
    var known = {
      mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm",
      ogv: "video/ogg", mkv: "video/x-matroska", mp3: "audio/mpeg", wav: "audio/wav",
      m4a: "audio/mp4", aac: "audio/aac", ogg: "audio/ogg", oga: "audio/ogg",
      opus: "audio/opus", flac: "audio/flac", aiff: "audio/aiff", wma: "audio/x-ms-wma"
    };
    var type = String(resource && resource.mimeType || blob && blob.type || "").split(";")[0].toLowerCase();
    if ((!type || type === "application/octet-stream" || (type.indexOf("video/") !== 0 && type.indexOf("audio/") !== 0)) && known[extension]) {
      type = known[extension];
    }
    return type;
  }

  /* 导入素材：从 WebWindows 云资料选择音视频，再通过 fileDialog.read 读取 Blob。 */
  async function importMedia() {
    var api = fileDialogApi();
    if (!api || typeof api.open !== "function" || typeof api.read !== "function") {
      statusMessage("WebWindows 云文件对话框未就绪，无法导入素材。请在 WebWindows 中打开桌影。", true);
      return;
    }
    var owner = project;
    var resources;
    try {
      resources = await api.open({
        title: ZY.i18n.t("导入音视频素材"),
        fileTypes: [{
          name: ZY.i18n.t("音视频文件"),
          extensions: ["mp4", "m4v", "mov", "webm", "ogv", "mkv", "mp3", "wav", "m4a", "aac", "ogg", "oga", "opus", "flac", "aiff", "wma"]
        }],
        multiple: true,
        purpose: "deskshadow-media-import",
        location: "private"
      });
    } catch (error) {
      statusMessage("打开云资料失败：" + (error && error.message || error), true);
      return;
    }
    if (!resources || project !== owner) return;
    if (!Array.isArray(resources)) resources = [resources];
    if (mediaImportProject !== owner) {
      mediaImportProject = owner;
      mediaImportQueue = Promise.resolve();
    }
    var minimumStart = Math.max(0, ui.playhead || 0);
    var added = 0;
    for (var i = 0; i < resources.length; i++) {
      var resource = resources[i];
      var name = String(resource && (resource.name || resource.path) || "音视频素材").split(/[\\/]/).pop();
      try {
        var blob = await api.read(resource);
        if (project !== owner) return;
        var type = mediaMimeType(resource, blob);
        var isVideo = type.indexOf("video/") === 0;
        var isAudio = type.indexOf("audio/") === 0;
        if (!isVideo && !isAudio) continue;
        if (!blob.size) continue;
        if (type && blob.type !== type) blob = blob.slice(0, blob.size, type);
        var media = {
          id: uid("m"),
          name: name,
          type: isVideo ? "video" : "audio",
          duration: null,
          sizeBytes: blob.size
        };
        project.media.push(media);
        session.mediaUrls[media.id] = URL.createObjectURL(blob);
        var pipeline = window.ZY && ZY.pipeline && ZY.pipeline.detect();
        if (pipeline && pipeline.ready) {
          session.mediaProviders = session.mediaProviders || {};
          session.mediaProviders[media.id] = ZY.pipeline.makeSliceProvider(blob);
        }
        added++;
        queueImportedClip(owner, media, minimumStart);
      } catch (error) {
        statusMessage("读取素材失败：" + name + "（" + (error && error.message || error) + "）", true);
      }
    }
    if (added > 0) {
      persist();
      statusMessage("从云资料登记 " + added + " 项，读取时长后依次加入对应轨道（媒体仅会话内暂存）");
    } else {
      statusMessage("没有可导入的音视频文件", true);
    }
  }

  /* 按选择顺序等待真实时长，再创建片段；不异步改写用户已编辑的片段。 */
  function queueImportedClip(owner, media, minimumStart) {
    mediaImportQueue = mediaImportQueue.then(async function () {
      if (project !== owner || owner.media.indexOf(media) < 0) return;
      var duration = await probeDuration(media);
      if (project !== owner || owner.media.indexOf(media) < 0) return;
      if (duration === null) {
        statusMessage("无法读取素材时长，未加入时间线：" + media.name, true);
        return;
      }
      media.duration = duration;
      var start = minimumStart;
      for (var i = 0; i < owner.clips.length; i++) {
        var existing = owner.clips[i];
        if (existing.track === media.type) start = Math.max(start, existing.start + existing.duration);
      }
      var clip = addClip(media.type, {
        name: media.name, mediaId: media.id, start: start, duration: duration
      });
      if (!ui.selection) setSelection("clip", clip.id);
      else {
        if (ZY.clips) ZY.clips.render();
        ZY.timeline.render();
        updateStatusfields();
      }
      statusMessage("已加入" + (media.type === "video" ? "视频" : "音频") + "轨：" + media.name);
    }).catch(function (error) {
      if (project === owner) statusMessage("导入素材失败：" + media.name + " — " + error.message, true);
    });
  }

  function probeDuration(m) {
    var url = session.mediaUrls[m.id];
    if (!url) return Promise.resolve(null);
    return new Promise(function (resolve) {
      var p = document.createElement(m.type === "video" ? "video" : "audio");
      function finish(duration) {
        p.onloadedmetadata = p.onerror = null;
        p.removeAttribute("src");
        p.load();
        resolve(duration);
      }
      p.preload = "metadata";
      p.onloadedmetadata = function () {
        finish(isFinite(p.duration) && p.duration > 0 ? p.duration : null);
      };
      p.onerror = function () { finish(null); };
      p.src = url;
    });
  }

  function rerenderAll() {
    ZY.player.applyAspectRatio();
    ZY.timeline.render();
    if (ZY.clips) ZY.clips.render();
    if (ZY.export) ZY.export.render();
    if (ZY.templates) ZY.templates.refresh();
  }

  function updateStatusfields() {
    var host = env();
    var statusEl = document.getElementById("status-host");
    if (statusEl && !statusEl.textContent) {
      statusEl.textContent = host.hostDetected
        ? "WebWindows Host：检测到（能力矩阵见“诊断”）"
        : "WebWindows Host：未检测到（浏览器直接打开，按降级路径运行）";
    }
    var sel = document.getElementById("status-sel");
    if (sel) {
      var c = selectedClip();
      var s = null;
      if (ui.selection && ui.selection.kind === "caption") s = findCaptionById(ui.selection.id);
      sel.textContent = ui.selection
        ? "选中：" + (c ? c.name : "字幕卡")
        : "未选中（单击时间线片段或双击字幕轨）";
      if (c) sel.textContent += " · " + fmtTime(c.start) + " → " + fmtTime(c.start + c.duration);
      if (s) sel.textContent += " · " + fmtTime(s.start) + " → " + fmtTime(s.end);
    }
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    /* 语言偏好恢复（独立键，不入工程） */
    var lang = "zh";
    try { lang = localStorage.getItem("ww.deskshadow.lang") || "zh"; } catch (e) {}
    ZY.i18n.setLang(lang);
    var langSel = document.getElementById("lang");
    langSel.value = ZY.i18n.getLang();
    langSel.addEventListener("change", function () { ZY.i18n.setLang(langSel.value); });

    envInfo = detectEnvironment();
    loadPersisted();

    document.getElementById("btn-new").addEventListener("click", newProject);
    document.getElementById("btn-open").addEventListener("click", openProject);
    document.getElementById("btn-save").addEventListener("click", saveProject);
    document.getElementById("btn-import").addEventListener("click", importMedia);
    document.getElementById("btn-split").addEventListener("click", function () {
      ZY.timeline.splitSelectedAtPlayhead();
    });

    ZY.player.init();
    ZY.timeline.init();
    ZY.clips.init();
    ZY.ai.init();
    ZY.export.init();
    if (ZY.templates) ZY.templates.init();

    rerenderAll();
    updateStatusfields();
  }

  /* 对外 API */
  ZY.env = { detect: detectEnvironment };
  Object.defineProperty(ZY.env, "info", { get: function () { return env(); } });
  ZY.session = session;
  ZY.project = {};
  Object.defineProperties(ZY.project, {
    data: { get: function () { return project; } }
  });
  ZY.util = { uid: uid, clamp: clamp, fmtTime: fmtTime, statusMessage: statusMessage };
  ZY.ui = ui;
  Object.defineProperty(ZY, "FPS", { value: FPS });
  ZY.state = {
    replaceProject: replaceProject,
    persist: persist,
    setSelection: setSelection,
    selectedClip: selectedClip,
    findClipById: findClipById,
    findCaptionById: findCaptionById,
    addClip: addClip,
    removeClip: removeClip,
    removeCaption: removeCaption,
    addCaptionAt: addCaptionAt,
    updateStatusfields: updateStatusfields
  };
  ZY.fileDialog = { get: fileDialogApi };

  function start() {
    ensureFileDialogApi().then(boot);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
