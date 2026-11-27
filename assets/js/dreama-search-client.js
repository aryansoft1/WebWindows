(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.DreamaSearch = factory(root);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  var ENDPOINT = '/api/dreama-assistant.asp';
  var MAX_QUERY_LENGTH = 1000;
  var REGIONS = ['cn', 'global', 'jp', 'us'];
  var MODES = ['web', 'assistant'];

  function SearchError(code, status, retryAfter) {
    var messages = {
      invalid_request: 'The search request is invalid.',
      access_denied: 'Access to the search service was denied.',
      request_too_large: 'The search request is too large.',
      rate_limited: 'The search service limit has been reached.',
      upstream_error: 'The search provider is unavailable.',
      service_not_configured: 'The search service is not configured.',
      service_unavailable: 'The search service is unavailable.',
      request_timeout: 'The search request timed out.',
      invalid_response: 'The search service returned an invalid response.',
      network_error: 'The search service could not be reached.',
      aborted: 'The search request was cancelled.',
      request_failed: 'The search request failed.'
    };
    this.name = 'DreamaSearchError';
    this.code = Object.prototype.hasOwnProperty.call(messages, code) ? code : 'request_failed';
    this.message = messages[this.code];
    this.status = Number.isFinite(status) ? status : 0;
    this.retryAfter = Number.isFinite(retryAfter) ? Math.min(86400, Math.max(0, retryAfter)) : 0;
    if (Error.captureStackTrace) Error.captureStackTrace(this, SearchError);
  }
  SearchError.prototype = Object.create(Error.prototype);
  SearchError.prototype.constructor = SearchError;

  function plainText(value, limit, singleLine) {
    if (typeof value !== 'string') return '';
    var text = value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
    if (singleLine) text = text.replace(/\s+/g, ' ');
    return text.trim().slice(0, limit);
  }

  // References are always data. Callers must use textContent for their text,
  // and this module never converts an answer or a reference into HTML.
  function safeReference(reference) {
    if (!reference || typeof reference !== 'object' || Array.isArray(reference)) return null;
    if (typeof reference.url !== 'string') return null;
    var rawUrl = reference.url.trim();
    if (!rawUrl || rawUrl.length > 4096 || /[\u0000-\u0020\u007f]/.test(rawUrl)) return null;
    var parsed;
    try { parsed = new URL(rawUrl); } catch (_) { return null; }
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
        !parsed.hostname || parsed.username || parsed.password) return null;
    var item = {
      title: plainText(reference.title, 512, true) || parsed.hostname,
      url: parsed.href,
      snippet: plainText(typeof reference.snippet === 'string' ? reference.snippet : reference.content, 2000, true)
    };
    if (reference.fetchStatus === 'fetched' || reference.fetchStatus === 'missing') {
      item.fetchStatus = reference.fetchStatus;
      if (reference.fetchStatus === 'missing') item.snippet = '';
      if (reference.fetchStatus === 'fetched' && typeof reference.fetchedAt === 'string' &&
          /^\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|\+00:00)$/.test(reference.fetchedAt) &&
          Number.isFinite(Date.parse(reference.fetchedAt))) item.fetchedAt = reference.fetchedAt;
    }
    return item;
  }

  function normalizedReferences(candidates) {
    var references = [];
    var seen = Object.create(null);
    candidates = Array.isArray(candidates) ? candidates : [];
    for (var i = 0; i < candidates.length && i < 1000 && references.length < 50; i += 1) {
      var reference = safeReference(candidates[i]);
      if (!reference) continue;
      var key = reference.url.split('#')[0];
      if (seen[key]) continue;
      seen[key] = true;
      references.push(reference);
    }
    return references;
  }

  function normalize(response, options) {
    if (!response || typeof response !== 'object' || Array.isArray(response) ||
        response.ok === false || response.error) {
      throw new SearchError('invalid_response', 502, 0);
    }
    var canonical = typeof response.answer === 'string' || Array.isArray(response.references);
    var answer, references, grounded, source, warning = '';
    if (canonical) {
      var completion = response.completion && response.completion.choices && response.completion.choices[0] && response.completion.choices[0].message;
      if (response.completion && (!completion || typeof completion.content !== 'string')) throw new SearchError('invalid_response', 502, 0);
      answer = plainText(typeof response.answer === 'string' ? response.answer : completion && completion.content, 64000, false);
      references = normalizedReferences(response.references);
      grounded = response.grounded === true && references.length > 0;
      source = plainText(response.source, 120, true) || 'DeskTalk';
      warning = plainText(response.warning, 2000, false);
    } else {
      var message = response.choices && response.choices[0] && response.choices[0].message;
      if (!message || typeof message.content !== 'string') throw new SearchError('invalid_response', 502, 0);
      answer = plainText(message.content, 64000, false);
      var candidates = [];
      var tools = Array.isArray(message.executed_tools) ? message.executed_tools : [];
      var webRecords = false;
      for (var t = 0; t < tools.length && t < 100; t += 1) {
        var tool = tools[t];
        if (!tool || typeof tool !== 'object') continue;
        var searchResults = tool.search_results && tool.search_results.results;
        var browserResults = tool.browser_results;
        if (Array.isArray(searchResults) || Array.isArray(browserResults)) webRecords = true;
        var records = (Array.isArray(searchResults) ? searchResults : [])
          .concat(Array.isArray(browserResults) ? browserResults : []);
        for (var r = 0; r < records.length && candidates.length < 1000; r += 1) {
          var record = records[r];
          if (record && typeof record === 'object') {
            candidates.push({ title: record.title, url: record.url, snippet: record.content });
          }
        }
      }
      // Only the tool's structured URL fields establish source cards. Model
      // Markdown, citation markers and document annotations cannot establish URLs.
      references = normalizedReferences(candidates);
      grounded = references.length > 0;
      source = grounded ? 'desktalk-web' : 'desktalk-ai';
      var expectsWeb = !options || options.mode !== 'assistant';
      if (!grounded && (expectsWeb || webRecords)) warning = 'no_verified_sources';
    }
    var result = {
      answer: answer,
      references: references,
      grounded: grounded,
      source: source,
      model: plainText(response.model, 160, true)
    };
    if (warning) result.warning = warning;
    return result;
  }

  function retryAfterSeconds(response) {
    var value = '';
    try { value = String(response.headers.get('Retry-After') || '').trim(); } catch (_) { return 0; }
    if (/^\d+$/.test(value)) return Math.min(86400, Number(value));
    var date = Date.parse(value);
    return Number.isFinite(date) ? Math.min(86400, Math.max(0, Math.ceil((date - Date.now()) / 1000))) : 0;
  }

  function responseError(response) {
    var status = Number(response.status) || 0;
    var code = 'request_failed';
    if (status === 401 || status === 403) code = 'access_denied';
    else if (status === 413) code = 'request_too_large';
    else if (status === 429) code = 'rate_limited';
    else if (status === 502) code = 'upstream_error';
    else if (status === 503) code = 'service_not_configured';
    else if (status === 504) code = 'request_timeout';
    else if (status >= 500) code = 'service_unavailable';
    else if (status >= 400) code = 'invalid_request';
    return new SearchError(code, status, retryAfterSeconds(response));
  }

  async function search(options) {
    options = options || {};
    var query = typeof options.query === 'string' ? options.query.trim() : '';
    var mode = options.mode === undefined ? 'web' : options.mode;
    var region = options.region === undefined ? 'global' : options.region;
    var locale = options.locale === undefined ? 'zh-CN' : options.locale;
    if (!query || query.length > MAX_QUERY_LENGTH || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(query) ||
        MODES.indexOf(mode) === -1 || REGIONS.indexOf(region) === -1 ||
        typeof locale !== 'string' || locale.length > 35 || !/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(locale)) {
      throw new SearchError('invalid_request', 400, 0);
    }
    if (options.signal && options.signal.aborted) throw new SearchError('aborted', 0, 0);
    var fetcher = options.fetchImpl;
    if (fetcher === undefined && typeof root.fetch === 'function') fetcher = root.fetch.bind(root);
    if (typeof fetcher !== 'function') throw new SearchError('network_error', 0, 0);
    var response;
    try {
      response = await fetcher(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-WebWindows-Request': 'dreama-search' },
        credentials: 'same-origin',
        cache: 'no-store',
        signal: options.signal,
        body: JSON.stringify({ query: query, mode: mode, region: region, locale: locale, private: options.private === true })
      });
    } catch (error) {
      if ((options.signal && options.signal.aborted) || (error && error.name === 'AbortError')) {
        throw new SearchError('aborted', 0, 0);
      }
      throw new SearchError('network_error', 0, 0);
    }
    if (!response || typeof response.ok !== 'boolean') throw new SearchError('invalid_response', 502, 0);
    if (!response.ok) throw responseError(response);
    var data;
    try { data = await response.json(); } catch (_) { throw new SearchError('invalid_response', 502, 0); }
    return normalize(data, { mode: mode });
  }

  return Object.freeze({ search: search, normalize: normalize, safeReference: safeReference });
});
