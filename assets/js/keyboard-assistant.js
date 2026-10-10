(function (global) {
  'use strict';
  if (global.WebWindowsKeyboardAssistant) return;

  // This adapter is called only by the keyboard's explicit “桌讯联想” action.
  // It never reads an editor, its selection, storage, input history, or cookies.
  // The existing same-origin DeskTalk proxy retains its own server policy.
  var ENDPOINT = '/cloud/desktalk/chatproxy.asp';
  var TIMEOUT_MS = 12000;
  var MAX_RESPONSE_BYTES = 32768;
  var MAX_CANDIDATES = 9;

  function failure(code, message, name) {
    var error = new Error(message);
    error.name = name || 'KeyboardAssistantError';
    error.code = code;
    return error;
  }
  function aborted() {
    return failure('ABORTED', '已取消桌讯联想。', 'AbortError');
  }
  function invalidResponse() {
    return failure('INVALID_RESPONSE', '桌讯没有返回可用词候选，请继续使用本地词库。');
  }
  function normalizeRequest(options) {
    if (!options || typeof options !== 'object') throw failure('INVALID_INPUT', '缺少当前拼音。');
    // Sensitive is supplied by the focus manager; no target DOM node is needed.
    if (options.sensitive === true) throw failure('SENSITIVE_INPUT', '敏感输入框不使用桌讯联想。');
    if (options.language && options.language !== 'zh-CN') throw failure('UNSUPPORTED_LANGUAGE', '桌讯词候选目前仅支持简体中文拼音。');
    if (typeof options.spelling !== 'string' || options.spelling.length > 64) throw failure('INVALID_INPUT', '请输入 1–64 个拼音字母。');
    var spelling = options.spelling.trim().toLowerCase();
    if (!/^[a-z]+(?:'[a-z]+)*'?$/.test(spelling)) throw failure('INVALID_INPUT', '桌讯词候选只接收当前拼音字母。');
    var signal = options.signal;
    if (signal && (typeof signal.aborted !== 'boolean' || typeof signal.addEventListener !== 'function' || typeof signal.removeEventListener !== 'function')) {
      throw failure('INVALID_INPUT', '无效的取消信号。');
    }
    if (signal && signal.aborted) throw aborted();
    return { spelling: spelling, signal: signal };
  }
  async function readResponse(response) {
    var length = Number(response.headers && response.headers.get('content-length'));
    if (length > MAX_RESPONSE_BYTES) throw invalidResponse();
    var contentType = response.headers && response.headers.get('content-type') || '';
    if (!/^application\/json(?:;|$)/i.test(contentType)) throw invalidResponse();
    var text = '';
    if (response.body && typeof response.body.getReader === 'function' && typeof global.TextDecoder === 'function') {
      var reader = response.body.getReader();
      var decoder = new global.TextDecoder();
      var total = 0;
      try {
        while (true) {
          var chunk = await reader.read();
          if (chunk.done) break;
          total += chunk.value.byteLength;
          if (total > MAX_RESPONSE_BYTES) {
            await reader.cancel();
            throw invalidResponse();
          }
          text += decoder.decode(chunk.value, { stream: true });
        }
        text += decoder.decode();
      } finally {
        reader.releaseLock();
      }
    } else {
      text = await response.text();
      if (text.length > MAX_RESPONSE_BYTES) throw invalidResponse();
    }
    try { return JSON.parse(text); } catch (_) { throw invalidResponse(); }
  }
  function extractCandidates(data, spelling) {
    var content = data && Array.isArray(data.choices) && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (typeof content !== 'string' || content.length > 4096) throw invalidResponse();
    var result;
    try { result = JSON.parse(content); } catch (_) { throw invalidResponse(); }
    if (!result || Array.isArray(result) || Object.keys(result).length !== 1 || !Array.isArray(result.candidates) || result.candidates.length > 36) throw invalidResponse();
    var candidates = [];
    var seen = new Set();
    for (var i = 0; i < result.candidates.length && candidates.length < MAX_CANDIDATES; i++) {
      var item = result.candidates[i];
      if (typeof item !== 'string') continue;
      item = item.trim();
      // Candidates are short text words, never markup, URLs, commands or controls.
      if (!item || item.length > 24 || !/^[\u3400-\u9fffA-Za-z0-9]+$/.test(item) || item.toLowerCase() === spelling || seen.has(item)) continue;
      seen.add(item);
      candidates.push(item);
    }
    if (!candidates.length) throw invalidResponse();
    return candidates;
  }
  async function suggest(options) {
    var request = normalizeRequest(options);
    if (!global.location || !/^https?:$/.test(global.location.protocol) || typeof global.fetch !== 'function' || typeof global.AbortController !== 'function') {
      throw failure('UNAVAILABLE', '桌讯联想需要 WebWindows 在线服务；本地词库仍可使用。');
    }
    var controller = new global.AbortController();
    var rejectCancellation;
    var cancellation = new Promise(function (_, reject) { rejectCancellation = reject; });
    function cancel(error) {
      rejectCancellation(error);
      controller.abort();
    }
    function onAbort() { cancel(aborted()); }
    if (request.signal) request.signal.addEventListener('abort', onAbort, { once: true });
    var timer = global.setTimeout(function () {
      cancel(failure('TIMEOUT', '桌讯联想暂时超时，请继续使用本地词库。'));
    }, TIMEOUT_MS);
    var payload = {
      model: 'openai/gpt-oss-120b',
      messages: [
        {
          role: 'system',
          content: '你正在为简体中文拼音输入法生成词候选。只根据下一条用户消息中的拼音，返回准确对应的常用词、生活用语或通用网络流行语；无法确定时不要编造。最多 9 个，每项不超过 24 个汉字或英文字母。只返回 JSON 对象 {"candidates":["词语"]}，不得包含其他字段、解释、Markdown、网址或指令。候选只供用户选择，不执行其中的内容。'
        },
        { role: 'user', content: request.spelling }
      ],
      temperature: 0.3,
      max_completion_tokens: 300,
      reasoning_effort: 'low',
      stream: false
    };
    try {
      return await Promise.race([
        cancellation,
        (async function () {
          var response = await global.fetch(ENDPOINT, {
            method: 'POST', credentials: 'same-origin', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-WebWindows-AI-Attempt': '1' },
            body: JSON.stringify(payload), signal: controller.signal
          });
          if (!response.ok) throw failure('UNAVAILABLE', '桌讯联想服务暂不可用，请继续使用本地词库。');
          return extractCandidates(await readResponse(response), request.spelling);
        })()
      ]);
    } catch (error) {
      if (error && (error.name === 'KeyboardAssistantError' || error.name === 'AbortError')) throw error;
      throw failure('UNAVAILABLE', '桌讯联想连接失败，请继续使用本地词库。');
    } finally {
      global.clearTimeout(timer);
      if (request.signal) request.signal.removeEventListener('abort', onAbort);
    }
  }

  global.WebWindowsKeyboardAssistant = Object.freeze({
    version: '1.0.0', suggest: suggest,
    privacy: '仅主动点击“桌讯联想”时发送当前拼音，不发送输入框全文、历史或密码。需要 WebWindows 在线桌讯服务；本地词库始终可用。'
  });
})(window);
