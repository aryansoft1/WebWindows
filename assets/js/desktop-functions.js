(function () {
  "use strict";

  const ICON_GAP_X = 20;
  const ICON_GAP_Y = 20;
  const ICON_RETRY_PARAM = "wwIconRetry";
  const ICON_FALLBACK_SOURCE = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="2" y="2" width="60" height="60" rx="14" fill="#2563eb"/><path d="M16 22h6l4 20h-6zm15 0h6l-4 20h-6zm13 0h6l-4 20h-6z" fill="#fff"/></svg>'
  );

  function registry() {
    return window.WebWindows?.apps || null;
  }

  const STATIC_HIDDEN_KEY = "webwindows.desktop.hiddenIcons";

  function readStaticHidden() {
    try {
      const stored = JSON.parse(window.localStorage.getItem(STATIC_HIDDEN_KEY) || "[]");
      return Array.isArray(stored) ? stored.filter((id) => typeof id === "string") : [];
    } catch (_) {
      return [];
    }
  }

  function applyStaticHidden(host) {
    const hidden = new Set(readStaticHidden());
    host.querySelectorAll('.icon[id]:not([data-function-id])').forEach((element) => {
      if (hidden.has(element.id)) element.style.display = "none";
      else if (element.style.display === "none" && !element.classList.contains("function-desktop-icon")) {
        // 恢复时按新图标追加到末尾（原格子可能已被自动排列分给别人）
        if (typeof window.reinsertDesktopIcon === "function") window.reinsertDesktopIcon(element);
        else element.style.display = "";
      }
    });
  }

  function desktop() {
    return document.querySelector(".desktop");
  }

  function findExisting(appId) {
    const host = desktop();
    if (!host) return null;
    return Array.from(host.querySelectorAll(".icon[data-function-id]"))
      .find((element) => element.dataset.functionId === appId) || null;
  }

  function placeInFreeDesktopSlot(element, host) {
    const icons = Array.from(host.querySelectorAll(".icon[id]"))
      .filter((icon) => icon !== element && icon.style.display !== "none");
    const style = getComputedStyle(host);
    const originX = parseFloat(style.paddingLeft) || 20;
    const originY = parseFloat(style.paddingTop) || 20;
    const paddingRight = parseFloat(style.paddingRight) || 20;
    const paddingBottom = parseFloat(style.paddingBottom) || 20;
    const iconWidth = Math.max(
      element.offsetWidth || 76,
      ...icons.map((icon) => icon.offsetWidth || 76)
    );
    const iconHeight = Math.max(
      element.offsetHeight || 97,
      ...icons.map((icon) => icon.offsetHeight || 97)
    );
    const stepX = iconWidth + ICON_GAP_X;
    const stepY = iconHeight + ICON_GAP_Y;
    const rows = Math.max(
      1,
      Math.floor((host.clientHeight - originY - paddingBottom - iconHeight) / stepY) + 1
    );
    const occupied = new Set();

    icons.forEach((icon) => {
      const savedSlot = Number(icon.dataset.wwGridSlot);
      if (Number.isFinite(savedSlot)) {
        occupied.add(savedSlot);
        return;
      }
      const left = parseFloat(icon.style.left);
      const top = parseFloat(icon.style.top);
      if (!Number.isFinite(left) || !Number.isFinite(top)) return;
      const column = Math.max(0, Math.round((left - originX) / stepX));
      const row = Math.max(0, Math.round((top - originY) / stepY));
      occupied.add(column * rows + row);
    });

    let slot = 0;
    while (occupied.has(slot)) slot += 1;
    const column = Math.floor(slot / rows);
    const row = slot % rows;
    const x = Math.min(
      originX + column * stepX,
      Math.max(originX, host.clientWidth - paddingRight - iconWidth)
    );
    const y = originY + row * stepY;

    element.style.position = "absolute";
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
    element.style.zIndex = "";
    element.dataset.wwGridSlot = String(slot);

    // The window manager persists this only when a user layout already exists.
    // A first-run default layout must not become user data before the viewport settles.
    window.updateIconPositionState?.(element.id, x, y);
  }

  function retryIconUrl(source) {
    try {
      const url = new URL(source, document.baseURI);
      if (url.protocol !== "https:" && url.protocol !== "http:") return null;
      url.searchParams.set(ICON_RETRY_PARAM, String(Date.now()));
      return url.href;
    } catch (_) {
      return null;
    }
  }

  function setDesktopIconSource(image, source) {
    const iconSource = typeof source === "string" ? source.trim() : "";
    image.dataset.wwIconSource = iconSource;
    image.dataset.wwIconRetryAttempted = "false";
    image.dataset.wwIconState = "loading";
    image.onerror = () => {
      if (image.dataset.wwIconRetryAttempted !== "true") {
        image.dataset.wwIconRetryAttempted = "true";
        const retryUrl = retryIconUrl(iconSource);
        if (retryUrl) {
          image.dataset.wwIconState = "retrying";
          image.src = retryUrl;
          return;
        }
      }

      image.onerror = null;
      image.dataset.wwIconState = "fallback-loading";
      image.src = ICON_FALLBACK_SOURCE;
    };
    image.onload = () => {
      image.dataset.wwIconState = image.dataset.wwIconState === "fallback-loading"
        ? "fallback"
        : "loaded";
    };
    image.src = iconSource || ICON_FALLBACK_SOURCE;
  }

  function ensureDesktopIconImage(element, source) {
    let image = element.querySelector("img");
    if (!image) {
      image = document.createElement("img");
      image.alt = "";
      element.insertBefore(image, element.firstChild);
    }

    const iconSource = typeof source === "string" ? source.trim() : "";
    if (image.dataset.wwIconSource !== iconSource ||
        image.dataset.wwIconState === "fallback" ||
        (!image.dataset.wwIconState && !image.getAttribute("src"))) {
      setDesktopIconSource(image, iconSource);
    }
  }

  function createDesktopIcon(app) {
    const element = document.createElement("div");
    element.className = "icon no-auto function-desktop-icon";
    element.id = `function-${app.id.replace(/[^a-z0-9_-]/gi, "-")}`;
    element.dataset.functionId = app.id;
    element.tabIndex = 0;
    element.title = app.name;

    const image = document.createElement("img");
    image.alt = "";
    element.appendChild(image);
    setDesktopIconSource(image, app.icon);

    const label = document.createElement("label");
    label.textContent = app.name;
    element.appendChild(label);

    const launch = async () => {
      try {
        await registry().launch(app.id);
      } catch (error) {
        console.error("[DesktopFunctions]", error);
        window.alert(error.message || "功能启动失败。");
      }
    };
    element.addEventListener("click", launch);
    element.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        launch();
      }
    });
    return element;
  }

  async function refresh() {
    const api = registry();
    const host = desktop();
    if (!api || !host) return;
    await api.ready();
    const catalog = await api.listCatalog();
    const knownIds = new Set(catalog.map((app) => app.id));

    for (const app of catalog) {
      const installed = await api.isInstalled(app);
      let element = findExisting(app.id);
      if (!installed) {
        element?.remove();
        continue;
      }
      const visible = await api.isDesktopVisible(app);
      if (!element && visible) {
        element = createDesktopIcon(app);
        host.appendChild(element);
        placeInFreeDesktopSlot(element, host);
      }
      if (element) {
        if (visible) ensureDesktopIconImage(element, app.icon);
        const wasHidden = element.style.display === "none";
        element.style.display = visible ? "" : "none";
        element.setAttribute("aria-hidden", visible ? "false" : "true");
        if (visible && wasHidden && typeof window.reinsertDesktopIcon === "function") {
          // 注册表图标恢复显示：同样追加到末尾，避免与原格子的新主人重叠
          window.reinsertDesktopIcon(element);
        } else if (visible && element.classList.contains("function-desktop-icon") &&
            !element.dataset.wwGridSlot) {
          placeInFreeDesktopSlot(element, host);
        }
      }
    }

    document.querySelectorAll(".function-desktop-icon[data-function-id]")
      .forEach((element) => {
        if (!knownIds.has(element.dataset.functionId)) element.remove();
      });

    // 图标右键“隐藏图标”：静态图标按本地隐藏表应用
    applyStaticHidden(host);
  }

  window.WebWindows = window.WebWindows || {};
  window.WebWindows.desktopFunctions = { refresh };

  window.addEventListener("webwindows:installation-changed", () => {
    refresh().catch((error) => {
      console.error("[DesktopFunctions] 桌面功能状态刷新失败。", error);
    });
  });

  window.addEventListener("storage", (event) => {
    if (event.key !== STATIC_HIDDEN_KEY) return;
    const host = desktop();
    if (host) applyStaticHidden(host);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      refresh().catch((error) => {
        console.error("[DesktopFunctions] 初始化失败。", error);
      });
    }, { once: true });
  } else {
    refresh().catch((error) => {
      console.error("[DesktopFunctions] 初始化失败。", error);
    });
  }
})();
