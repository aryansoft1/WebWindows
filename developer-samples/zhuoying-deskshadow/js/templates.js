/* 桌影模板库：可编辑分镜工程、程序生成样例、云资料替换和保存。 */
(function () {
  "use strict";
  var ZY = window.ZY;
  var selectedId = "";
  var category = "全部";
  var onlyFavorites = false;
  var onlyRecent = false;
  var busy = false;
  var pending = null;
  var prefs = { favorites: [], recent: [] };
  var PREF_KEY = "ww.deskshadow.template-preferences.v1";

  function catalog() { return ZY.templateCatalog || []; }
  function find(id) {
    var item = catalog().find(function (template) { return template.id === id; });
    if (!item) throw new Error("未知模板：" + id);
    return item;
  }
  function createProject(id, mode) {
    var template = find(id);
    var now = new Date().toISOString();
    var project = {
      format: "webwindows.zhuoying.project", formatVersion: 1,
      id: ZY.util.uid("proj"), name: template.name + (mode === "sample" ? " · 样例" : " · 我的剪辑"),
      createdAt: now, updatedAt: now,
      settings: { fps: 30, aspectRatio: template.aspectRatio, templateId: template.id, templateMode: mode === "sample" ? "sample" : "template" },
      media: [], clips: [], captions: []
    };
    var time = 0;
    template.scenes.forEach(function (scene) {
      project.clips.push({
        id: ZY.util.uid("c"), track: "video", name: scene.title, mediaId: null,
        start: time, duration: scene.duration, speed: 1, volume: 1,
        filter: scene.filter, transitionOut: scene.transitionOut,
        templateSlot: { title: scene.title, note: scene.note }
      });
      project.captions.push({
        id: ZY.util.uid("t"), start: time, end: time + scene.duration,
        text: scene.caption, fontSize: 36, outline: true, align: "bottom-center"
      });
      time += scene.duration;
    });
    return project;
  }
  function el(id) { return document.getElementById(id); }
  function node(tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function duration(template) { return template.scenes.reduce(function (total, scene) { return total + scene.duration; }, 0); }
  function status(message, warn) {
    el("template-library-status").textContent = message;
    el("template-library-status").dataset.warn = warn ? "1" : "0";
  }
  function remember() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (_) {}
  }
  function markUsed(id) {
    prefs.recent = [id].concat(prefs.recent.filter(function (value) { return value !== id; })).slice(0, 8);
    remember();
  }
  function renderCategories() {
    var host = el("template-categories");
    host.replaceChildren();
    ["全部"].concat(Array.from(new Set(catalog().map(function (item) { return item.category; })))).forEach(function (name) {
      var count = name === "全部" ? catalog().length : catalog().filter(function (item) { return item.category === name; }).length;
      var button = node("button", "zy-template-category", name + " " + count);
      button.type = "button";
      button.setAttribute("aria-pressed", String(category === name));
      button.addEventListener("click", function () { category = name; renderCategories(); renderCards(); });
      host.appendChild(button);
    });
  }
  function filtered() {
    var query = el("template-search").value.trim().toLowerCase();
    var ratio = el("template-ratio").value;
    var list = catalog().filter(function (item) {
      var searchable = [item.name, item.category, item.description].concat(item.tags, item.scenes.map(function (scene) { return scene.title + " " + scene.note; })).join(" ").toLowerCase();
      return (category === "全部" || item.category === category) && (!ratio || ratio === item.aspectRatio) &&
        (!onlyFavorites || prefs.favorites.indexOf(item.id) >= 0) && (!onlyRecent || prefs.recent.indexOf(item.id) >= 0) && (!query || searchable.indexOf(query) >= 0);
    });
    if (onlyRecent) list.sort(function (a, b) { return prefs.recent.indexOf(a.id) - prefs.recent.indexOf(b.id); });
    return list;
  }
  function renderCards() {
    var list = filtered();
    var grid = el("template-grid");
    grid.replaceChildren();
    el("template-results-count").textContent = list.length + " 套模板";
    el("template-favorites").setAttribute("aria-pressed", String(onlyFavorites));
    el("template-recent").setAttribute("aria-pressed", String(onlyRecent));
    list.forEach(function (item) {
      var card = node("article", "zy-template-card");
      card.dataset.selected = String(item.id === selectedId);
      card.style.setProperty("--template-color", item.accent);
      var button = node("button", "zy-template-pick");
      button.type = "button";
      button.dataset.templateId = item.id;
      button.setAttribute("aria-pressed", String(item.id === selectedId));
      var cover = node("div", "zy-template-cover");
      cover.appendChild(node("span", "zy-template-kicker", item.category + " / " + item.aspectRatio));
      cover.appendChild(node("strong", "", item.name));
      cover.appendChild(node("span", "zy-template-cover-lines", "▰  ▰  ▰  ▰  ▰"));
      button.appendChild(cover);
      button.appendChild(node("span", "zy-template-card-meta", duration(item) + " 秒 · " + item.scenes.length + " 个分镜"));
      button.appendChild(node("span", "zy-template-card-description", item.description));
      button.addEventListener("click", function () { selectedId = item.id; pending = null; el("template-confirm").hidden = true; renderCards(); renderDetails(); });
      var favorite = prefs.favorites.indexOf(item.id) >= 0;
      var star = node("button", "zy-template-star", favorite ? "★" : "☆");
      star.type = "button";
      star.setAttribute("aria-label", (favorite ? "取消收藏" : "收藏") + item.name);
      star.setAttribute("aria-pressed", String(favorite));
      star.addEventListener("click", function () {
        prefs.favorites = favorite ? prefs.favorites.filter(function (id) { return id !== item.id; }) : prefs.favorites.concat(item.id);
        remember(); renderCards();
      });
      card.append(button, star);
      grid.appendChild(card);
    });
    if (!list.length) grid.appendChild(node("p", "zy-template-no-results", "没有匹配的模板。试试清空搜索、切换分类或画幅。"));
  }
  function renderDetails() {
    var item = find(selectedId);
    el("template-detail-category").textContent = item.category + " · " + item.aspectRatio + " · " + duration(item) + " 秒";
    el("template-detail-name").textContent = item.name;
    el("template-detail-description").textContent = item.description;
    var scenes = el("template-storyboard");
    scenes.replaceChildren();
    var time = 0;
    item.scenes.forEach(function (scene) {
      var li = node("li", "zy-template-scene");
      li.appendChild(node("small", "", ZY.util.fmtTime(time) + " — " + ZY.util.fmtTime(time + scene.duration)));
      li.appendChild(node("strong", "", scene.title));
      li.appendChild(node("p", "", scene.caption));
      li.appendChild(node("span", "", scene.note));
      scenes.appendChild(li);
      time += scene.duration;
    });
    el("template-sample").disabled = busy || !ZY.sampleMedia.isSupported();
  }
  function setBusy(value) {
    busy = value;
    el("template-library").setAttribute("aria-busy", String(value));
    ["template-apply", "template-save", "template-confirm-apply", "template-restore"].forEach(function (id) { el(id).disabled = value; });
    el("template-sample").disabled = value || !ZY.sampleMedia.isSupported();
  }
  function refresh() {
    var project = ZY.project.data;
    var item = catalog().find(function (value) { return value.id === (project.settings || {}).templateId; });
    var banner = el("template-project-banner");
    if (!banner) return;
    var missingSamples = project.media.some(function (media) { return media.sample && !ZY.session.mediaUrls[media.id]; });
    banner.hidden = !item && !missingSamples && project.clips.length > 0;
    var missing = project.clips.filter(function (clip) { return clip.templateSlot && (!clip.mediaId || !ZY.session.mediaUrls[clip.mediaId]); }).length;
    el("template-project-title").textContent = item ? item.name : (missingSamples ? "样例工程" : "从一个好故事开始");
    el("template-project-note").textContent = item ? (missing ? missing + " 个分镜等待素材 · 选中片段后点击“替换素材”" : "分镜、字幕、滤镜与转场均可继续编辑") : (missingSamples ? "恢复保存的样例画面后即可继续预览。" : catalog().length + " 套模板 · 每套都可载入可播放样例");
    el("template-restore").hidden = !missingSamples;
  }
  function open() {
    if (!selectedId) selectedId = catalog()[0].id;
    pending = null;
    el("template-confirm").hidden = true;
    status(ZY.sampleMedia.isSupported() ? "套用模板后替换素材，或载入程序生成样例试剪。样例不含配音、音乐或真实摄影。" : "当前浏览器不支持样例视频生成；仍可套用模板并从云资料替换素材。", false);
    renderCategories(); renderCards(); renderDetails();
    if (!el("template-library").open) el("template-library").showModal();
    el("template-search").focus();
  }
  async function load(id, mode) {
    if (busy) return;
    if (ZY.export.state.active) { status("请等待当前导出完成再切换工程。", true); return; }
    var owner = ZY.project.data;
    var project = createProject(id, mode);
    var sources = [];
    setBusy(true);
    try {
      if (mode === "sample") {
        var generated = await ZY.sampleMedia.generate(find(id), function (progress) {
          status("正在生成样例画面 " + Math.round(progress.progress * 100) + "% · 原工程在生成完成前保持可用");
        });
        generated.forEach(function (item) {
          var mediaId = ZY.util.uid("m");
          project.media.push({ id: mediaId, name: item.name, type: "video", duration: item.duration, sizeBytes: item.blob.size, sample: item.spec });
          project.clips[item.clipIndex].mediaId = mediaId;
          sources.push({ id: mediaId, blob: item.blob });
        });
      }
      if (ZY.project.data !== owner) throw new Error("工程已切换，未覆盖新的编辑内容。");
      ZY.state.replaceProject(project, sources);
      markUsed(id);
      refresh();
      el("template-library").close();
      ZY.util.statusMessage(mode === "sample" ? "样例已载入，可播放、改字幕、替换分镜并导出 MP4（无音轨演示）" : "模板已套用：选中分镜，使用“替换素材”填入云资料视频");
    } catch (error) { status("载入失败：" + (error.message || error), true); }
    finally { setBusy(false); }
  }
  function requestLoad(mode) {
    if (busy) return;
    var project = ZY.project.data;
    if (project.clips.length || project.captions.length || project.media.length) {
      pending = { id: selectedId, mode: mode };
      el("template-confirm").hidden = false;
      el("template-confirm-note").textContent = "将替换当前工程“" + project.name + "”。请先保存需要保留的修改。";
      el("template-confirm-apply").focus();
    } else load(selectedId, mode);
  }
  async function saveTemplate() {
    var api = ZY.fileDialog.get();
    if (!api || !api.saveBlob) { status("WebWindows 云文件保存对话框未就绪。", true); return; }
    setBusy(true);
    try {
      var project = createProject(selectedId);
      var filename = find(selectedId).name.replace(/[\\/:*?"<>|]/g, "_") + ".zhuoying.json";
      var saved = await api.saveBlob({ title: "保存桌影模板工程", suggestedName: filename, extensions: ["json"], location: "private", purpose: "deskshadow-template-save" }, new Blob([JSON.stringify(project, null, 2)], { type: "application/json" }));
      status(saved ? "模板工程已保存到云资料，可用“打开工程”继续编辑。" : "已取消保存模板工程。");
    } catch (error) { status("保存失败：" + error.message, true); }
    finally { setBusy(false); }
  }
  async function restore() {
    if (busy || ZY.export.state.active) return;
    var project = ZY.project.data;
    var missing = project.media.filter(function (media) { return media.sample && !ZY.session.mediaUrls[media.id]; });
    if (!missing.length) return;
    setBusy(true);
    try {
      var generated = [];
      for (var i = 0; i < missing.length; i++) {
        var item = await ZY.sampleMedia.regenerate(missing[i].sample, function (progress) {
          ZY.util.statusMessage("正在恢复样例画面 " + Math.round((i + progress.progress) / missing.length * 100) + "%");
        });
        generated.push(item);
      }
      if (ZY.project.data !== project) throw new Error("工程已切换，恢复已停止。");
      missing.forEach(function (media, index) {
        var item = generated[index];
        ZY.session.mediaUrls[media.id] = URL.createObjectURL(item.blob);
        ZY.session.mediaProviders = ZY.session.mediaProviders || {};
        ZY.session.mediaProviders[media.id] = ZY.pipeline.makeSliceProvider(item.blob);
      });
      refresh(); ZY.player.seekTo(ZY.ui.playhead);
      ZY.util.statusMessage("样例画面已恢复，现有字幕和剪辑设置保持可编辑。");
    } catch (error) { ZY.util.statusMessage("恢复失败：" + error.message, true); }
    finally { setBusy(false); }
  }
  function mediaDuration(url, track) {
    return new Promise(function (resolve, reject) {
      var video = document.createElement(track === "audio" ? "audio" : "video");
      var timer;
      function finish(error) {
        clearTimeout(timer);
        var duration = video.duration;
        video.onloadedmetadata = video.onerror = null;
        video.removeAttribute("src"); video.load();
        if (error) reject(error); else resolve(duration);
      }
      video.onloadedmetadata = function () {
        var valid = isFinite(video.duration) && video.duration > 0 && (track === "audio" || video.videoWidth > 0);
        finish(valid ? null : new Error("素材缺少所需的视频画面或有效时长。"));
      };
      video.onerror = function () { finish(new Error("浏览器无法读取这份素材。")); };
      timer = setTimeout(function () { finish(new Error("读取素材时长超时。")); }, 8000);
      video.preload = "metadata"; video.src = url; video.load();
    });
  }
  async function replaceClip(id) {
    if (busy || ZY.export.state.active) return;
    var owner = ZY.project.data;
    var clip = ZY.state.findClipById(id);
    var api = ZY.fileDialog.get();
    if (!clip || !api || !api.open || !api.read) { ZY.util.statusMessage("WebWindows 云文件对话框未就绪，无法替换素材。", true); return; }
    var url = null;
    setBusy(true);
    try {
      var resource = await api.open({ title: "替换分镜素材", location: "private", multiple: false, extensions: clip.track === "audio" ? ["mp3", "wav", "m4a", "aac", "ogg", "flac"] : ["mp4", "m4v", "mov", "webm", "ogv"], purpose: "deskshadow-template-replace" });
      if (!resource) return;
      var blob = await api.read(resource);
      if (owner !== ZY.project.data || owner.clips.indexOf(clip) < 0) return;
      url = URL.createObjectURL(blob);
      var seconds = await mediaDuration(url, clip.track);
      if (owner !== ZY.project.data || owner.clips.indexOf(clip) < 0) return;
      if (ZY.export.state.active) throw new Error("导出已开始，请等导出完成后再替换素材。");
      if (seconds + 0.05 < clip.duration * clip.speed) throw new Error("素材仅 " + seconds.toFixed(1) + " 秒，短于分镜所需 " + (clip.duration * clip.speed).toFixed(1) + " 秒。请先缩短片段或选择较长素材。");
      var oldId = clip.mediaId;
      var mediaId = ZY.util.uid("m");
      owner.media.push({ id: mediaId, name: resource.name || "替换素材", type: clip.track, duration: seconds, sizeBytes: blob.size });
      ZY.session.mediaUrls[mediaId] = url; url = null;
      ZY.session.mediaProviders = ZY.session.mediaProviders || {};
      ZY.session.mediaProviders[mediaId] = ZY.pipeline.makeSliceProvider(blob);
      clip.mediaId = mediaId;
      if (oldId && !owner.clips.some(function (value) { return value.mediaId === oldId; })) {
        var oldUrl = ZY.session.mediaUrls[oldId];
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        delete ZY.session.mediaUrls[oldId]; delete ZY.session.mediaProviders[oldId];
        var oldPipeline = (ZY.session.mediaPipelines || {})[oldId];
        if (oldPipeline) { try { oldPipeline.pipeline.destroy(); } catch (_) {} delete ZY.session.mediaPipelines[oldId]; }
        owner.media = owner.media.filter(function (media) { return media.id !== oldId; });
      }
      ZY.state.persist(); ZY.state.setSelection("clip", id); ZY.player.seekTo(clip.start); refresh();
      ZY.util.statusMessage("已替换“" + clip.name + "”素材，原时长、字幕、滤镜和转场保留。");
    } catch (error) { ZY.util.statusMessage("替换失败：" + error.message, true); }
    finally { if (url) URL.revokeObjectURL(url); setBusy(false); }
  }
  function init() {
    try {
      var stored = JSON.parse(localStorage.getItem(PREF_KEY) || "null");
      if (stored && Array.isArray(stored.favorites) && Array.isArray(stored.recent)) prefs = stored;
    } catch (_) {}
    selectedId = catalog()[0].id;
    el("btn-templates").addEventListener("click", open);
    el("template-open-library").addEventListener("click", open);
    el("template-close").addEventListener("click", function () { if (!busy) el("template-library").close(); });
    el("template-library").addEventListener("cancel", function (event) { if (busy) event.preventDefault(); });
    el("template-library").addEventListener("keydown", function (event) { event.stopPropagation(); });
    el("template-search").addEventListener("input", renderCards);
    el("template-ratio").addEventListener("change", renderCards);
    el("template-favorites").addEventListener("click", function () { onlyFavorites = !onlyFavorites; renderCards(); });
    el("template-recent").addEventListener("click", function () { onlyRecent = !onlyRecent; renderCards(); });
    el("template-apply").addEventListener("click", function () { requestLoad("template"); });
    el("template-sample").addEventListener("click", function () { requestLoad("sample"); });
    el("template-save").addEventListener("click", saveTemplate);
    el("template-restore").addEventListener("click", restore);
    el("template-confirm-apply").addEventListener("click", function () { if (pending) { var action = pending; pending = null; el("template-confirm").hidden = true; load(action.id, action.mode); } });
    el("template-cancel-apply").addEventListener("click", function () { pending = null; el("template-confirm").hidden = true; });
    refresh();
  }
  ZY.templates = { init: init, createProject: createProject, refresh: refresh, open: open, replaceClip: replaceClip };
})();
