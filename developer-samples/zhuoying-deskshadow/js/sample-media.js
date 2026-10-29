/* DeskShadow sample media: deterministic canvas motion studies, encoded locally.
 * No network, user media, filesystem picker, audio track or realtime recording.
 * Every generated scene is a normal H.264 MP4 consumed by the existing pipeline. */
(function (global) {
  "use strict";
  var ZY = global.ZY = global.ZY || {};
  var FPS = 15;
  var SCALE = 1000000;
  var SIZES = { "16:9": [480, 270], "9:16": [270, 480], "1:1": [384, 384], "4:5": [384, 480] };

  function isSupported() {
    return typeof global.VideoEncoder === "function" &&
      typeof global.VideoEncoder.isConfigSupported === "function" &&
      typeof global.VideoFrame === "function" && !!global.MP4Box &&
      typeof global.MP4Box.createFile === "function" && typeof global.DataStream === "function";
  }

  function hash(value) {
    var result = 0;
    for (var i = 0; i < value.length; i++) result = ((result << 5) - result + value.charCodeAt(i)) | 0;
    return result >>> 0;
  }

  function color(hex, alpha) {
    return "rgba(" + parseInt(hex.slice(1, 3), 16) + "," + parseInt(hex.slice(3, 5), 16) + "," +
      parseInt(hex.slice(5, 7), 16) + "," + alpha + ")";
  }

  function rounded(ctx, x, y, width, height, radius) {
    var r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function wrap(ctx, value, maxWidth, maxLines) {
    var chars = Array.from(String(value || "").slice(0, 100));
    var lines = [], current = "";
    for (var i = 0; i < chars.length; i++) {
      var next = current + chars[i];
      if (current && ctx.measureText(next).width > maxWidth) {
        lines.push(current); current = chars[i];
        if (lines.length === maxLines - 1) {
          while (i + 1 < chars.length && ctx.measureText(current + chars[i + 1] + "…").width <= maxWidth) {
            current += chars[++i];
          }
          if (i + 1 < chars.length) current += "…";
          break;
        }
      } else current = next;
    }
    if (current) lines.push(current);
    return lines;
  }

  function draw(ctx, width, height, template, scene, index, progress) {
    var accent = /^#[0-9a-f]{6}$/i.test(template.accent || "") ? template.accent : "#9b5cf6";
    var seed = hash(String(template.id) + ":" + index);
    var unit = Math.min(width, height);
    var x = width / 2, y = height * 0.43, radius = unit * 0.22;
    var angle = progress * Math.PI * 2;
    var gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#101626"); gradient.addColorStop(1, "#20213b");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
    var glow = ctx.createRadialGradient(x, y, 0, x, y, unit * 0.65);
    glow.addColorStop(0, color(accent, 0.35)); glow.addColorStop(1, color(accent, 0));
    ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "rgba(255,255,255,.07)";
    for (var gx = 15; gx < width; gx += 24) {
      for (var gy = 75; gy < height - 32; gy += 24) {
        ctx.beginPath(); ctx.arc(gx, gy, 0.8, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.save(); ctx.translate(x, y);
    var motif = (seed + index) % 4;
    if (motif === 0) {
      ctx.strokeStyle = color(accent, 0.48); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.3, radius * 0.6, -0.4, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, radius * 0.7, radius * 1.2, 0.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, 0, radius * (0.58 + Math.sin(angle) * 0.05), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#f6e7c6"; ctx.beginPath(); ctx.arc(Math.cos(angle) * radius * 1.25, Math.sin(angle) * radius * 0.59, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, radius * 0.3, -Math.PI / 2, angle - Math.PI / 2); ctx.stroke();
    } else if (motif === 1) {
      for (var b = 0; b < 5; b++) {
        var barHeight = radius * (0.6 + ((seed >> b) % 6) * 0.16 + Math.sin(angle + b) * 0.12);
        ctx.fillStyle = b === index % 5 ? "#f6e7c6" : color(accent, 0.45 + b * 0.1);
        rounded(ctx, -radius * 1.1 + b * radius * 0.47, radius * 0.7 - barHeight, radius * 0.29, barHeight, 5); ctx.fill();
      }
      ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-radius * 1.25, radius * 0.85); ctx.lineTo(radius * 1.25, radius * 0.85); ctx.stroke();
    } else if (motif === 2) {
      for (var c = 2; c >= 0; c--) {
        ctx.save(); ctx.translate(c * 10, -c * 9); ctx.rotate((c - 1) * 0.07 + Math.sin(angle) * 0.025);
        ctx.fillStyle = c ? color(accent, 0.19 + c * 0.1) : "#252d46";
        ctx.strokeStyle = color(accent, 0.75); ctx.lineWidth = 1.5;
        rounded(ctx, -radius, -radius * 0.7, radius * 2, radius * 1.4, 12); ctx.fill(); ctx.stroke();
        if (!c) {
          ctx.fillStyle = accent; rounded(ctx, -radius * 0.75, -radius * 0.42, radius * 0.43, radius * 0.43, 5); ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,.65)"; rounded(ctx, -radius * 0.14, -radius * 0.33, radius * 0.82, 5, 2); ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,.2)"; rounded(ctx, -radius * 0.14, -radius * 0.11, radius * 0.57, 4, 2); ctx.fill();
          rounded(ctx, -radius * 0.75, radius * 0.27, radius * (0.7 + progress * 0.7), 5, 2); ctx.fill();
        }
        ctx.restore();
      }
    } else {
      for (var ring = 3; ring > 0; ring--) {
        ctx.save(); ctx.rotate(angle * 0.15 + ring * 0.24);
        ctx.strokeStyle = color(accent, 0.2 + (4 - ring) * 0.2); ctx.lineWidth = 2;
        var size = radius * ring * 0.7;
        rounded(ctx, -size / 2, -size / 2, size, size, 12); ctx.stroke(); ctx.restore();
      }
      ctx.fillStyle = "#f6e7c6"; ctx.beginPath(); ctx.arc(Math.sin(angle) * radius * 0.6, Math.cos(angle) * radius * 0.6, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    ctx.textBaseline = "top"; ctx.textAlign = "left";
    ctx.font = "600 10px 'Segoe UI', 'Microsoft YaHei', sans-serif";
    ctx.fillStyle = color(accent, 1); ctx.fillText("DESKSHADOW  /  " + ("0" + (index + 1)).slice(-2), 18, 16);
    ctx.font = "11px 'Segoe UI', 'Microsoft YaHei', sans-serif";
    ctx.fillStyle = "#aeb7ce"; ctx.fillText("桌影 · 程序生成样例", 18, 33);
    ctx.textAlign = "center";
    ctx.font = "700 " + Math.round(unit * 0.073) + "px 'Segoe UI', 'Microsoft YaHei', sans-serif";
    ctx.fillStyle = "#f5f6fc";
    var titleLines = wrap(ctx, scene.title, width - 40, 2);
    var titleY = height * 0.68;
    for (var line = 0; line < titleLines.length; line++) ctx.fillText(titleLines[line], x, titleY + line * unit * 0.09);
    ctx.font = "11px 'Segoe UI', 'Microsoft YaHei', sans-serif";
    ctx.fillStyle = "#a4adc4";
    var name = wrap(ctx, template.name, width - 40, 1)[0] || "";
    ctx.fillText(name, x, Math.max(height * 0.85, titleY + titleLines.length * unit * 0.09 + 8));
    ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.fillRect(18, height - 9, width - 36, 2);
    ctx.fillStyle = accent; ctx.fillRect(18, height - 9, (width - 36) * progress, 2);
  }

  function copyDescription(value) {
    if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength).slice().buffer;
    return new Uint8Array(value).slice().buffer;
  }

  async function sceneVideo(template, scene, index, config, notify) {
    var duration = Number(scene.duration);
    if (!Number.isFinite(duration) || duration <= 0 || duration > 30) throw new Error("样例分镜时长必须为 0 到 30 秒之间的数值。");
    if (typeof scene.title !== "string" || !scene.title.trim() || scene.title.length > 200) throw new Error("样例分镜标题无效。");
    var totalUs = Math.round(duration * SCALE);
    var count = Math.max(1, Math.ceil(duration * FPS));
    var canvas = document.createElement("canvas"); canvas.width = config.width; canvas.height = config.height;
    var ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("无法创建样例画布。");
    var samples = [], frameDurations = Object.create(null), description = null, encodeError = null;
    var encoder = new global.VideoEncoder({
      output: function (chunk, meta) {
        var data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
        samples.push({ data: data, key: chunk.type === "key", timestamp: chunk.timestamp });
        if (meta && meta.decoderConfig && meta.decoderConfig.description) description = copyDescription(meta.decoderConfig.description);
      },
      error: function (error) { encodeError = error; }
    });
    try {
      encoder.configure(config);
      for (var frameIndex = 0; frameIndex < count; frameIndex++) {
        if (encodeError) throw encodeError;
        var timestamp = Math.round(frameIndex * totalUs / count);
        var frameDuration = Math.round((frameIndex + 1) * totalUs / count) - timestamp;
        frameDurations[timestamp] = frameDuration;
        draw(ctx, config.width, config.height, template, scene, index, frameIndex / Math.max(1, count - 1));
        var frame = new global.VideoFrame(canvas, { timestamp: timestamp, duration: frameDuration });
        try { encoder.encode(frame, { keyFrame: frameIndex % (FPS * 2) === 0 }); }
        finally { frame.close(); }
        if ((frameIndex + 1) % 8 === 0) {
          await encoder.flush();
          if (encodeError) throw encodeError;
          notify((frameIndex + 1) / count);
          await new Promise(function (resolve) { setTimeout(resolve, 0); });
        }
      }
      await encoder.flush();
      if (encodeError) throw encodeError;
    } finally {
      if (encoder.state !== "closed") encoder.close();
      canvas.width = 0; canvas.height = 0;
    }
    if (!description || samples.length !== count) throw new Error("样例视频编码不完整，未生成媒体文件。");
    samples.sort(function (a, b) { return a.timestamp - b.timestamp; });
    var mux = global.MP4Box.createFile();
    var track = mux.addTrack({
      type: "avc1", timescale: SCALE, duration: totalUs, width: config.width, height: config.height,
      avcDecoderConfigRecord: description, language: "und"
    });
    for (var i = 0; i < samples.length; i++) {
      var sample = samples[i];
      mux.addSample(track, sample.data, {
        duration: frameDurations[sample.timestamp], cts: sample.timestamp, dts: sample.timestamp, is_sync: sample.key
      });
    }
    var stream = new global.DataStream(); stream.endianness = global.DataStream.BIG_ENDIAN;
    mux.write(stream);
    var blob = new Blob([new Uint8Array(stream.buffer, 0, stream.position)], { type: "video/mp4" });
    return {
      clipIndex: index,
      blob: blob,
      duration: duration,
      name: String(template.name + "-" + (index + 1) + "-" + scene.title).replace(/[\\/:*?"<>|]/g, "_") + ".mp4",
      spec: {
        rendererVersion: 1,
        templateId: template.id,
        sceneIndex: index,
        template: {
          id: template.id,
          name: template.name,
          aspectRatio: template.aspectRatio,
          accent: /^#[0-9a-f]{6}$/i.test(template.accent || "") ? template.accent : "#9b5cf6"
        },
        scene: { title: scene.title, duration: duration }
      }
    };
  }

  async function configFor(aspectRatio) {
    if (!isSupported()) throw new Error("生成样例画面需要安全环境中的 WebCodecs VideoEncoder 与 MP4Box。");
    if (!Object.prototype.hasOwnProperty.call(SIZES, aspectRatio)) throw new Error("样例画幅不受支持。");
    var size = SIZES[aspectRatio];
    var config = {
      codec: "avc1.42001f", width: size[0], height: size[1], bitrate: 360000, framerate: FPS,
      latencyMode: "realtime", avc: { format: "avc" }
    };
    if (!(await global.VideoEncoder.isConfigSupported(config)).supported) {
      throw new Error("当前浏览器没有可用的 H.264 样例视频编码器。");
    }
    return config;
  }

  function validTemplateIdentity(template) {
    return template && typeof template.id === "string" && template.id.length > 0 && template.id.length <= 160 &&
      typeof template.name === "string" && template.name.trim().length > 0 && template.name.length <= 160;
  }

  async function generate(template, onProgress) {
    if (!validTemplateIdentity(template) || !Array.isArray(template.scenes) || !template.scenes.length || template.scenes.length > 12) {
      throw new Error("样例模板必须具有有效名称并包含 1 到 12 个分镜。");
    }
    var config = await configFor(template.aspectRatio);
    var result = [], total = template.scenes.length;
    function progress(sceneIndex, fraction) {
      if (typeof onProgress === "function") onProgress({
        completed: result.length, total: total, sceneIndex: sceneIndex, progress: (sceneIndex + fraction) / total
      });
    }
    progress(0, 0);
    for (var index = 0; index < total; index++) {
      var activeIndex = index;
      var sceneResult = await sceneVideo(template, template.scenes[index], index, config, function (fraction) { progress(activeIndex, fraction); });
      result.push(sceneResult);
      progress(index, 1);
    }
    return result;
  }

  async function regenerate(spec, onProgress) {
    if (!spec || spec.rendererVersion !== 1 || !validTemplateIdentity(spec.template) ||
        spec.templateId !== spec.template.id || !Number.isInteger(spec.sceneIndex) || spec.sceneIndex < 0 || spec.sceneIndex > 11 ||
        !/^#[0-9a-f]{6}$/i.test(spec.template.accent || "") || !spec.scene ||
        typeof spec.scene.title !== "string" || !spec.scene.title.trim() || spec.scene.title.length > 200 ||
        typeof spec.scene.duration !== "number" || !Number.isFinite(spec.scene.duration) || spec.scene.duration <= 0 || spec.scene.duration > 30) {
      throw new Error("样例恢复参数无效或渲染版本不受支持，请重新载入样例。");
    }
    var config = await configFor(spec.template.aspectRatio);
    var template = {
      id: spec.template.id, name: spec.template.name,
      aspectRatio: spec.template.aspectRatio, accent: spec.template.accent
    };
    var scene = { title: spec.scene.title, duration: spec.scene.duration };
    function progress(value) {
      if (typeof onProgress === "function") onProgress({ progress: value });
    }
    progress(0);
    var result = await sceneVideo(template, scene, spec.sceneIndex, config, progress);
    progress(1);
    return result;
  }

  ZY.sampleMedia = Object.freeze({ generate: generate, regenerate: regenerate, isSupported: isSupported });
})(window);
