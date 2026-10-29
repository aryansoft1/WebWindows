/* 桌影是独立个人工具，界面固定使用简体中文。
 * 保留 t/apply 接口供现有面板调用，不读取或写入系统及应用语言偏好。 */
(function () {
  "use strict";
  var ZY = (window.ZY = window.ZY || {});

  function t(key) { return key; }

  function apply(root) {
    var scope = root || document;
    var nodes = scope.querySelectorAll("[data-i18n]");
    var i;
    var node;
    var key;
    for (i = 0; i < nodes.length; i++) {
      node = nodes[i];
      if (node.children.length > 0) continue;
      key = node.getAttribute("data-i18n") || String(node.textContent || "").replace(/^\s+|\s+$/g, "");
      if (!key) continue;
      if (node.getAttribute("data-i18n") !== key) node.setAttribute("data-i18n", key);
      node.textContent = t(key);
    }
    nodes = scope.querySelectorAll("[data-i18n-title]");
    for (i = 0; i < nodes.length; i++) {
      node = nodes[i];
      key = node.getAttribute("data-i18n-title") || node.getAttribute("title") || "";
      if (!key) continue;
      node.setAttribute("title", t(key));
    }
  }

  function setLang() {
    document.documentElement.lang = "zh-CN";
    apply(document);
  }

  function getLang() { return "zh"; }

  ZY.i18n = { t: t, apply: apply, setLang: setLang, getLang: getLang, langs: ["zh"] };
  // WebWindows 父窗口检测此入口后交由应用处理，避免自动翻译桌影 DOM。
  window.setLanguage = setLang;
})();
