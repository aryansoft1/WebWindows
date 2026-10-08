(function () {
  "use strict";
  const core = window.WebWindowsCameraCore;
  const recognition = window.WebWindowsCameraRecognition;
  const $ = (selector) => document.querySelector(selector);
  const video = $("#video"), preview = $("#preview"), empty = $("#emptyCamera");
  const LOGIN_BACKEND_ENABLED = false;
  const state = {
    stream: null, facing: "environment", pages: [], activePage: -1, mode: "photo",
    hasPreview: false, busy: false, epoch: 0, cancelTask: null, jobOwner: null, qrTimer: null, arTimer: null,
    qrLive: false, arLive: false, loopEpoch: 0, cloudConsent: false, cloudProcessing: false,
    status: null, translationMessage: null, qrVerdict: null, qrMissed: false, targetSelected: false, login: null
  };
  const t = (value) => window.WebWindowsI18n?.translate(String(value)) || String(value);
  const modes = {
    photo: { action: "拍照", heading: "照片", hint: "图片保留在此设备，保存时可选择云资料。" },
    scan: { action: "扫描文档", heading: "文档", hint: "对准纸张，轻点快门自动校正。" },
    qr: { action: "识别二维码", heading: "扫码结果", hint: "将二维码放入框内，即可自动识别。" },
    translate: { action: "拍照翻译", heading: "文字翻译", hint: "对准文字，轻点快门即可识别并翻译。" }
  };

  function setStatus(message, error) {
    state.status = { message, error };
    $("#cameraStatus").textContent = t(message);
    $("#cameraStatus").classList.toggle("error", Boolean(error));
  }
  function translationStatus(message) { state.translationMessage = message; $("#translationStatus").textContent = t(message); }
  function privacy(cloud) {
    state.cloudProcessing = cloud;
    $("#privacyBadge").classList.toggle("cloud", cloud);
    $("#privacyBadge span:last-child").textContent = t(cloud ? "仅文字云翻译" : "本地处理");
  }
  function showResults() { document.body.classList.add("results-visible"); }
  function invalidate() {
    state.epoch++; state.cancelTask?.(); state.cancelTask = null;
    state.jobOwner = null; state.busy = false;
  }
  function updateControls() {
    const hasImage = state.hasPreview || Boolean(state.stream);
    const action = !hasImage || (state.mode === "photo" && !state.stream) ? "启用相机" : modes[state.mode].action;
    $("#captureLabel").textContent = t(action);
    $("#capture").setAttribute("aria-label", t(action));
    $("#capture").title = t(action);
    $("#capture").disabled = state.busy;
    $("#capture").setAttribute("aria-busy", String(state.busy));
    $("#startCamera").disabled = state.busy;
    $("#openCloudImage").disabled = state.busy;
    $("#cameraSelect").disabled = state.busy || $("#cameraSelect").options.length < 2;
    $("#switchCamera").disabled = state.busy || !state.stream || $("#cameraSelect").options.length < 2;
    $("#stopCamera").disabled = !state.stream;
    $("#cameraExit").hidden = !state.hasPreview;
    for (const id of ["detectEdges", "rotate", "addPage", "scanQr", "runOcr"]) $("#" + id).disabled = state.busy || !hasImage;
    $("#filter").disabled = state.busy || !hasImage;
    $("#runTranslate").disabled = state.busy || !$("#ocrText").value.trim();
    $("#copyTranslation").disabled = !$("#translatedText").value.trim();
    $("#downloadImage").disabled = state.busy || !hasImage;
    $("#downloadPdf").disabled = state.busy || (!hasImage && !state.pages.length);
    $("#toggleQrLive").disabled = !state.stream;
    $("#toggleAr").disabled = !state.stream;
    $("#toggleQrLive").textContent = t(state.qrLive ? "停止实时识别" : "开始实时识别");
    $("#toggleAr").textContent = t(state.arLive ? "停止场景翻译" : "开始场景翻译");
  }
  function stopLoops() {
    state.loopEpoch++;
    state.qrLive = false; state.arLive = false;
    clearTimeout(state.qrTimer); clearTimeout(state.arTimer);
    state.qrTimer = null; state.arTimer = null;
    $("#arOverlay").hidden = true;
    updateControls();
  }
  function progress(event, active) {
    if (!active()) return;
    const labels = {
      "ocr-loading": "正在准备本地识字，首次使用需要下载语言包……",
      "ocr-recognizing": "正在本地识别文字……",
      "translation-loading": "正在准备设备翻译模型……"
    };
    const label = labels[event.stage] || "正在处理……";
    const percent = typeof event.progress === "number" ? " " + Math.round(Math.max(0, Math.min(1, event.progress)) * 100) + "%" : "";
    translationStatus(label + percent); setStatus(label + percent);
  }
  async function task(operation, valid = () => true) {
    if (state.busy) return;
    const epoch = state.epoch, owner = Symbol("camera-job");
    const active = () => state.epoch === epoch && valid();
    state.busy = true; state.jobOwner = owner; updateControls();
    const canceled = new Promise((resolve) => { state.cancelTask = () => resolve(); });
    try { return await Promise.race([operation(active), canceled]); }
    catch (error) {
      if (active()) { setStatus(error.message, true); translationStatus(error.message); showResults(); }
      throw error;
    } finally {
      if (state.jobOwner === owner) { state.busy = false; state.cancelTask = null; state.jobOwner = null; updateControls(); }
    }
  }
  function execute(operation) { return task(operation).catch(() => {}); }
  function cloneCanvas(source) {
    const canvas = document.createElement("canvas");
    canvas.width = source.width; canvas.height = source.height;
    canvas.getContext("2d").drawImage(source, 0, 0); return canvas;
  }
  function currentCanvas(preferLive = false) {
    if ((!preferLive || !state.stream) && state.hasPreview) return cloneCanvas(preview);
    if (!state.stream || !video.videoWidth || !video.videoHeight || video.readyState < 2) throw new Error("相机画面尚未就绪，请稍后重试。");
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 2400 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale); canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas;
  }
  function showCanvas(canvas) {
    preview.width = canvas.width; preview.height = canvas.height;
    preview.getContext("2d").drawImage(canvas, 0, 0);
    state.hasPreview = true;
    preview.style.display = "block"; video.style.display = "none"; empty.hidden = true;
    updateControls();
  }
  function resumeView() {
    invalidate(); stopLoops(); state.hasPreview = false;
    preview.style.display = "none"; video.style.display = state.stream ? "block" : "none"; empty.hidden = Boolean(state.stream);
    document.body.classList.remove("results-visible"); updateControls();
    if (state.mode === "qr" && state.stream) startQrLive();
  }
  function canvasBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("无法生成图片文件。")), type, quality));
  }
  async function playCamera() {
    let timeout;
    try {
      await Promise.race([video.play(), new Promise((_, reject) => {
        timeout = setTimeout(() => reject(new Error("相机画面准备超时，请重试。")), 12000);
      })]);
    } finally { clearTimeout(timeout); }
  }
  async function listCameras() {
    const devices = (await navigator.mediaDevices.enumerateDevices()).filter((device) => device.kind === "videoinput");
    const select = $("#cameraSelect"); select.replaceChildren();
    devices.forEach((device, index) => {
      const option = document.createElement("option"); option.value = device.deviceId;
      option.setAttribute("data-i18n-ignore", "");
      option.textContent = device.label || t("摄像头") + " " + (index + 1); select.append(option);
    });
    const activeId = state.stream?.getVideoTracks()[0]?.getSettings()?.deviceId;
    if (activeId) select.value = activeId;
    updateControls(); return devices;
  }
  function stopCamera() {
    invalidate(); stopLoops();
    state.stream?.getTracks().forEach((track) => track.stop());
    state.stream = null; video.srcObject = null; video.style.display = "none";
    empty.hidden = state.hasPreview; updateControls();
  }
  async function startCamera(deviceId, active = () => true) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("此浏览器不支持摄像头访问。");
    const previousStream = state.stream;
    let nextStream;
    setStatus("正在请求摄像头权限……");
    try {
      const constraint = deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: state.facing }, width: { ideal: 1920 }, height: { ideal: 1080 } };
      nextStream = await navigator.mediaDevices.getUserMedia({ audio: false, video: constraint });
      if (!active()) { nextStream.getTracks().forEach((track) => track.stop()); return; }
      video.srcObject = nextStream; await playCamera();
      if (!active()) { nextStream.getTracks().forEach((track) => track.stop()); if (video.srcObject === nextStream) video.srcObject = state.stream; return; }
      previousStream?.getTracks().forEach((track) => track.stop());
      stopLoops(); state.stream = nextStream; state.hasPreview = false;
      video.style.display = "block"; preview.style.display = "none"; empty.hidden = true;
      await listCameras().catch(() => {});
      if (!active()) return;
      setStatus("相机已启用。选择模式后轻点快门。"); updateControls();
      if (state.mode === "qr") startQrLive();
    } catch (error) {
      nextStream?.getTracks().forEach((track) => track.stop());
      if (video.srcObject === nextStream) video.srcObject = state.stream;
      const message = error.name === "NotAllowedError" ? "摄像头权限被拒绝。仍可从云资料选择图片。" :
        error.name === "NotFoundError" ? "没有检测到摄像头。仍可从云资料选择图片。" : t("无法启用摄像头") + "：" + error.message;
      throw new Error(message);
    }
  }
  async function loadImage(file, active) {
    if (!file?.type?.startsWith("image/")) throw new TypeError("请选择图片文件。");
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close?.();
    if (!active()) return;
    stopLoops(); showCanvas(canvas); privacy(false); setStatus("已载入图片，识别在此设备进行。");
    if (state.mode === "qr") await detectQr(canvas, active);
    else if (state.mode === "translate") await ocrAndTranslate(canvas, active, false);
    if (active()) showResults();
  }
  function sharedFileDialog() {
    try { if (window.parent !== window && window.parent.location.origin === location.origin) return window.parent.WebWindows?.fileDialog || window.WebWindows?.fileDialog; } catch (_) {}
    return window.WebWindows?.fileDialog;
  }
  function systemDialog() {
    try { if (window.parent !== window && window.parent.location.origin === location.origin) return window.parent.WebWindows?.dialog || window.WebWindows?.dialog; } catch (_) {}
    return window.WebWindows?.dialog;
  }
  async function confirmWithSystemDialog(message, options) {
    const api = systemDialog();
    if (!api?.confirm) throw new Error(t("WebWindows 系统确认对话框未就绪。"));
    return api.confirm(t(message), {
      title: t(options?.title || "照相机与扫描"), confirmLabel: t(options?.confirmLabel || "确定"), cancelLabel: t(options?.cancelLabel || "取消")
    });
  }
  async function alertWithSystemDialog(message, options) {
    const api = systemDialog();
    if (!api?.alert) { setStatus(message, true); return; }
    await api.alert(t(message), { title: t(options?.title || "照相机与扫描"), confirmLabel: t("确定") });
  }
  async function openCloudImage(active) {
    const api = sharedFileDialog();
    if (!api?.open || !api?.read) throw new Error("云资料公共选择窗口未就绪。");
    const resource = await api.open({
      title: t("从云资料选择图片"), extensions: ["jpg", "jpeg", "png", "webp", "gif", "bmp", "heic", "heif"], purpose: "camera-image-open"
    });
    if (!resource || !active()) return;
    const blob = await api.read(resource);
    const extension = String(resource.name || resource.path || "").split(".").pop().toLowerCase();
    const mime = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", bmp: "image/bmp", heic: "image/heic", heif: "image/heif" };
    const image = blob.type?.startsWith("image/") ? blob : blob.slice(0, blob.size, mime[extension] || "application/octet-stream");
    await loadImage(image, active);
  }
  async function saveCloudOutput(blob, options) {
    const api = sharedFileDialog();
    if (!api?.saveBlob) throw new Error("云资料公共保存窗口未就绪。");
    const saved = await api.saveBlob({ title: t(options.title), suggestedName: options.suggestedName, extensions: options.extensions, purpose: options.purpose }, blob);
    if (saved) setStatus(options.successMessage);
    return saved;
  }
  function renderPages() {
    const container = $("#pages"); container.replaceChildren();
    state.pages.forEach((canvas, index) => {
      const item = document.createElement("div"); item.className = "page" + (index === state.activePage ? " active" : "");
      const select = document.createElement("button"); select.type = "button"; select.setAttribute("aria-label", t("查看第 {page} 页").replace("{page}", index + 1));
      const image = document.createElement("img"); image.src = canvas.toDataURL("image/jpeg", .55); image.alt = t("第 {page} 页").replace("{page}", index + 1);
      select.append(image); select.onclick = () => { state.activePage = index; showCanvas(canvas); renderPages(); };
      const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "×";
      remove.setAttribute("aria-label", t("删除第 {page} 页").replace("{page}", index + 1));
      remove.onclick = () => { state.pages.splice(index, 1); state.activePage = Math.min(state.activePage, state.pages.length - 1); renderPages(); updateControls(); };
      item.append(select, remove); container.append(item);
    });
  }
  function processedCurrent() { return core.applyFilter(currentCanvas(), state.mode === "scan" ? $("#filter").value : "color"); }
  function corrected(canvas) {
    const data = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height);
    return core.warpPerspective(canvas, core.detectDocumentCorners(data));
  }
  function renderMissingQr() {
    state.qrVerdict = null; state.qrMissed = true;
    const title = document.createElement("strong"); title.textContent = t("未发现二维码");
    const hint = document.createElement("p"); hint.textContent = t("请靠近、保持光线均匀后重试。");
    $("#qrResult").className = "result"; $("#qrResult").replaceChildren(title, hint);
  }
  async function detectQr(canvas, active) {
    const results = await recognition.decodeQr(canvas);
    if (!active()) return null;
    if (!results.length) {
      renderMissingQr();
      return null;
    }
    const verdict = core.classifyQrPayload(results[0].rawValue, location.href);
    renderQrVerdict(verdict); showResults(); setStatus("已识别二维码，请核对结果。"); return verdict;
  }
  function renderQrVerdict(verdict) {
    state.qrVerdict = verdict; state.qrMissed = false;
    const result = $("#qrResult"); result.className = "result " + verdict.risk; result.replaceChildren();
    const title = document.createElement("strong"); title.textContent = t(verdict.risk === "blocked" ? "已阻止" : "已识别（不会自动打开）");
    const value = document.createElement("p"); value.setAttribute("data-i18n-ignore", ""); value.textContent = verdict.raw;
    const reason = document.createElement("p"); reason.textContent = t(verdict.reason);
    result.append(title, value, reason);
    if (verdict.url && verdict.risk === "confirm") {
      const button = document.createElement("button"); button.textContent = t("核对并打开 {host}").replace("{host}", verdict.displayHost);
      button.onclick = async () => {
        try {
          const message = t("即将打开以下网站：\n{host}\n\n完整地址：\n{url}\n\n确定继续？").replace("{host}", verdict.displayHost).replace("{url}", verdict.url);
          if (await confirmWithSystemDialog(message)) window.open(verdict.url, "_blank", "noopener,noreferrer");
        } catch (error) { setStatus(error.message, true); }
      };
      result.append(button);
    }
  }
  function selectedSourceLanguage(text) { return $("#sourceLanguage").value === "auto" ? core.detectTextLanguage(text) : $("#sourceLanguage").value; }
  async function runOcr(canvas, active) {
    privacy(false); translationStatus("正在本地识别文字……"); setStatus("正在本地识别文字……");
    const result = await recognition.recognize(canvas, { language: $("#sourceLanguage").value, onProgress: (event) => progress(event, active) });
    if (!active()) return null;
    $("#ocrText").value = result.text || "";
    if (!$("#ocrText").value.trim()) throw new Error("未识别到文字，请靠近或选择清晰图片。");
    return result;
  }
  async function translateText(text, active) {
    if (!text.trim()) throw new Error("没有可翻译的原文。");
    translationStatus("正在翻译文字……"); setStatus("正在翻译文字……");
    const translated = await recognition.translate(text, {
      sourceLanguage: selectedSourceLanguage(text), targetLanguage: $("#targetLanguage").value,
      onProgress: (event) => progress(event, active),
      allowCloud: async () => {
        if (!active()) return false;
        if (!state.cloudConsent) {
          const approved = await confirmWithSystemDialog("此设备暂时无法本地翻译。仅发送识别文字，不会发送照片。是否继续？", { title: "使用云端翻译", confirmLabel: "使用云端翻译" });
          if (!active() || !approved) return false;
          state.cloudConsent = true;
        }
        privacy(true); translationStatus("正在云端翻译文字，照片不会上传。"); return true;
      }
    });
    if (!active()) return null;
    $("#translatedText").value = translated.text || "";
    privacy(translated.provider === "cloud-translator");
    translationStatus(translated.provider === "cloud-translator" ? "云端翻译完成，仅发送了文字。" : "设备翻译完成，文字未上传。");
    setStatus("翻译完成。"); return translated;
  }
  async function ocrAndTranslate(canvas, active, overlay) {
    const ocr = await runOcr(canvas, active);
    if (!ocr || !active()) return;
    const result = await translateText(ocr.text, active);
    if (!result || !active()) return;
    if (overlay) {
      $("#arOverlay").replaceChildren(Object.assign(document.createElement("span"), { textContent: result.text }));
      $("#arOverlay").hidden = false;
    } else showResults();
  }
  function startQrLive() {
    if (!state.stream) { setStatus("请先启用相机。", true); return; }
    stopLoops(); state.qrLive = true; const token = state.loopEpoch;
    const valid = () => state.qrLive && state.loopEpoch === token && state.mode === "qr";
    const tick = async () => {
      if (!valid()) return;
      if (!state.busy) {
        try {
          const verdict = await task((active) => detectQr(currentCanvas(true), active), valid);
          if (verdict && valid()) { stopLoops(); return; }
        } catch (_) { if (valid()) stopLoops(); return; }
      }
      if (valid()) state.qrTimer = setTimeout(tick, 700);
    };
    updateControls(); state.qrTimer = setTimeout(tick, 0);
  }
  function startArLive() {
    if (!state.stream) { setStatus("请先启用相机。", true); return; }
    stopLoops(); state.arLive = true; const token = state.loopEpoch;
    const valid = () => state.arLive && state.loopEpoch === token && state.mode === "translate";
    const tick = async () => {
      if (!valid()) return;
      if (!state.busy) {
        try { await task((active) => ocrAndTranslate(currentCanvas(true), active, true), valid); }
        catch (_) { if (valid()) stopLoops(); return; }
      }
      if (valid()) state.arTimer = setTimeout(tick, 2200);
    };
    updateControls(); state.arTimer = setTimeout(tick, 0);
  }
  function setMode(mode) {
    const wasBusy = state.busy;
    invalidate(); stopLoops(); state.mode = mode; document.body.dataset.mode = mode;
    document.querySelectorAll(".tabs button").forEach((button) => {
      const selected = button.dataset.tab === mode; button.classList.toggle("active", selected);
      if (selected) button.setAttribute("aria-current", "page"); else button.removeAttribute("aria-current");
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => panel.classList.toggle("active", panel.id === mode));
    $("#modeHint").textContent = t(modes[mode].hint); $("#resultHeading").textContent = t(modes[mode].heading);
    $("#downloadImage").textContent = t(mode === "scan" ? "保存扫描图片" : "保存照片");
    document.body.classList.remove("results-visible"); updateControls();
    if (wasBusy) {
      setStatus(state.stream ? "相机已启用。选择模式后轻点快门。" : state.hasPreview ? "已载入图片，识别在此设备进行。" : "尚未访问摄像头。");
      translationStatus("设备翻译不可用时，可在确认后仅发送文字到云端翻译。");
    }
    if (mode === "qr" && state.stream && !state.hasPreview) startQrLive();
    else if (mode === "qr" && state.hasPreview && !state.busy) execute((active) => detectQr(currentCanvas(), active));
  }
  function capture() {
    return execute(async (active) => {
      stopLoops();
      if ((!state.stream && !state.hasPreview) || (state.mode === "photo" && !state.stream)) { await startCamera(null, active); return; }
      const canvas = currentCanvas(state.mode === "photo" || state.mode === "scan");
      if (state.mode === "qr") { await detectQr(canvas, active); if (active()) showResults(); }
      else if (state.mode === "translate") { showCanvas(canvas); await ocrAndTranslate(canvas, active, false); }
      else {
        showCanvas(state.mode === "scan" ? corrected(canvas) : canvas); showResults();
        setStatus(state.mode === "scan" ? "已在本地完成边缘估计与四角校正。" : "已拍摄；画面仍只在本地内存中。");
      }
    });
  }
  async function loginRequest(action, fields) {
    if (!LOGIN_BACKEND_ENABLED) throw new Error("扫码登录后端未启用；数据库迁移完成前不会发送登录请求。");
    const response = await fetch(`api/camera-login.asp?action=${encodeURIComponent(action)}`, {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "X-WebWindows-Request": "camera-login-v1" },
      body: new URLSearchParams(fields || {})
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload?.ok) throw new Error(payload?.message || t("登录请求失败（{status}）").replace("{status}", response.status));
    return payload;
  }


  document.querySelectorAll(".tabs button").forEach((button) => button.onclick = () => setMode(button.dataset.tab));
  $("#startCamera").onclick = () => execute((active) => startCamera(null, active));
  $("#stopCamera").onclick = () => { stopCamera(); setStatus("相机已停止。"); };
  $("#cameraExit").onclick = () => state.stream ? resumeView() : execute((active) => startCamera(null, active));
  $("#closeResults").onclick = () => document.body.classList.remove("results-visible");
  $("#cameraSelect").onchange = (event) => execute((active) => startCamera(event.target.value, active));
  $("#switchCamera").onclick = () => execute(async (active) => {
    const devices = await listCameras(), current = $("#cameraSelect").selectedIndex;
    if (devices.length && active()) await startCamera(devices[(current + 1) % devices.length].deviceId, active);
  });
  $("#openCloudImage").onclick = () => execute(openCloudImage);
  $("#capture").onclick = capture;
  $("#detectEdges").onclick = () => execute(() => { showCanvas(corrected(currentCanvas())); setStatus("已在本地完成边缘估计与四角校正。"); });
  $("#rotate").onclick = () => execute(() => showCanvas(core.rotateCanvas(currentCanvas(), 90)));
  $("#filter").onchange = () => execute(() => showCanvas(processedCurrent()));
  $("#addPage").onclick = () => execute(() => {
    state.pages.push(processedCurrent()); state.activePage = state.pages.length - 1; renderPages();
    setStatus(t("已加入第 {page} 页。").replace("{page}", state.pages.length));
  });
  $("#downloadImage").onclick = () => execute(async () => {
    await saveCloudOutput(await canvasBlob(processedCurrent(), "image/jpeg", .92), {
      title: state.mode === "scan" ? "保存扫描图片" : "保存照片", suggestedName: state.mode === "scan" ? "WebWindows-Scan.jpg" : "WebWindows-Photo.jpg",
      extensions: ["jpg", "jpeg"], purpose: "camera-image", successMessage: "图片已保存到云资料。"
    });
  });
  $("#downloadPdf").onclick = () => execute(async () => {
    const blob = await core.createPdfFromCanvases(state.pages.length ? state.pages : [processedCurrent()]);
    await saveCloudOutput(blob, { title: "保存扫描 PDF", suggestedName: "WebWindows-Scan.pdf", extensions: ["pdf"], purpose: "camera-scan-pdf", successMessage: "PDF 已保存到云资料。" });
  });
  $("#scanQr").onclick = () => execute(async (active) => { stopLoops(); await detectQr(currentCanvas(), active); if (active()) showResults(); });
  $("#toggleQrLive").onclick = () => { if (state.qrLive) { invalidate(); stopLoops(); } else startQrLive(); };
  $("#runOcr").onclick = () => execute(async (active) => { stopLoops(); const result = await runOcr(currentCanvas(), active); if (active()) { if (result) translationStatus("文字识别完成，可修改原文后翻译。"); showResults(); } });
  $("#runTranslate").onclick = () => execute(async (active) => { stopLoops(); await translateText($("#ocrText").value, active); if (active()) showResults(); });
  $("#ocrText").oninput = updateControls;
  $("#sourceLanguage").onchange = () => { invalidate(); stopLoops(); };
  $("#targetLanguage").onchange = () => { state.targetSelected = true; invalidate(); stopLoops(); };
  $("#toggleAr").onclick = () => { if (state.arLive) { invalidate(); stopLoops(); } else { if (state.hasPreview) resumeView(); startArLive(); } };
  $("#copyTranslation").onclick = async () => {
    try { await navigator.clipboard.writeText($("#translatedText").value); translationStatus("译文已复制。"); }
    catch (_) { $("#translatedText").focus(); $("#translatedText").select(); translationStatus("请长按或使用键盘复制已选中的译文。"); }
  };
  $("#createLoginQr").onclick = async () => { try { const result = await loginRequest("create", { device: `${navigator.platform || "Web"} · ${navigator.userAgent.slice(0, 80)}` }); state.login = result; const qrPayload = `${location.origin}/camera.html?loginChallenge=${encodeURIComponent(result.challenge)}`; core.renderQrCode($("#loginQr"), qrPayload); $("#loginCode").textContent = result.challenge; $("#loginStatus").textContent = `等待已登录设备确认；${result.expiresInSeconds} 秒后失效。`; $("#consumeLogin").disabled = false; $("#revokeLogin").disabled = false; } catch (error) { $("#loginStatus").textContent = error.message; } };
  $("#approveLogin").onclick = async () => {
    try {
      const challenge = $("#challengeInput").value.trim();
      const inspected = await loginRequest("inspect", { challenge });
      const message = t("确认让以下设备登录？\n{device}\n\n创建时间：{createdAt}\n此操作不会向二维码写入你的 cookie。")
        .replace("{device}", inspected.device).replace("{createdAt}", inspected.createdAt);
      if (!await confirmWithSystemDialog(message)) return;
      await loginRequest("approve", { challenge, confirm: "1" });
      await alertWithSystemDialog("已确认。请回到发起设备完成登录。");
    } catch (error) {
      await alertWithSystemDialog(error.message);
    }
  };
  $("#consumeLogin").onclick = async () => { try { await loginRequest("consume", { challenge: state.login?.challenge || "" }); const result = await loginRequest("finalize"); sessionStorage.setItem("webwindows_user", JSON.stringify(result.user)); sessionStorage.setItem("webwindows_user_nickname", result.user.nickname); if (window.parent !== window && typeof window.parent.initUserStatus === "function") window.parent.initUserStatus(); $("#loginStatus").textContent = "登录完成。旧会话已废弃，新会话已建立；该票据不能重放。"; $("#consumeLogin").disabled = true; $("#revokeLogin").disabled = true; } catch (error) { $("#loginStatus").textContent = error.message; } };
  $("#revokeLogin").onclick = async () => { try { await loginRequest("revoke", { challenge: state.login?.challenge || "" }); $("#loginStatus").textContent = "挑战已撤销。"; $("#consumeLogin").disabled = true; $("#revokeLogin").disabled = true; } catch (error) { $("#loginStatus").textContent = error.message; } };

  navigator.mediaDevices?.addEventListener?.("devicechange", () => { if (state.stream) listCameras().catch(() => {}); });
  function defaultTargetLanguage() {
    if (state.targetSelected) return;
    const language = window.WebWindowsI18n?.getLanguage?.() || document.documentElement.lang || "zh";
    $("#targetLanguage").value = /^en/.test(language) ? "en" : /^(jp|ja)/.test(language) ? "ja" : "zh";
  }
  window.addEventListener("webwindows:language-changed", () => {
    defaultTargetLanguage();
    updateControls(); privacy(state.cloudProcessing);
    $("#modeHint").textContent = t(modes[state.mode].hint); $("#resultHeading").textContent = t(modes[state.mode].heading);
    $("#downloadImage").textContent = t(state.mode === "scan" ? "保存扫描图片" : "保存照片");
    if (state.status) setStatus(state.status.message, state.status.error);
    if (state.translationMessage) translationStatus(state.translationMessage);
    if (state.qrVerdict) renderQrVerdict(state.qrVerdict);
    else if (state.qrMissed) renderMissingQr();
    renderPages();
  });
  window.addEventListener("pagehide", (event) => { stopCamera(); if (!event.persisted) recognition.dispose(); });
  document.addEventListener("DOMContentLoaded", defaultTargetLanguage, { once: true });
  setMode("photo"); privacy(false);
})();
