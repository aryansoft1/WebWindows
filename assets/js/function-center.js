(function () {
  "use strict";

  const viewText = {
    all: ["全部功能", "浏览 WebWindows 当前提供的全部功能。"],
    installed: ["我的功能", "这里显示当前使用者已经添加的功能。"],
    available: ["可添加", "从服务器功能仓库添加新的使用关联。"],
    system: ["系统功能", "由管理员配置并随 WebWindows 提供的受保护功能。"],
    office: ["办公与文件", "支持云资料中文档、表格、演示文稿和其他文件的功能。"],
    games: ["游戏", "添加和管理游戏，开始新的旅程。"]
  };

  // 精选横幅候选人：按顺序择优，全部缺失时回退到目录中的首个功能。
  const FEATURED_PREFERENCE = [
    "com.aryansoft.webwindows.exodus",
    "webwindows.system.navigation",
    "com.aryansoft.webwindows.graphics",
    "webwindows.system.camera",
    "com.aryansoft.webwindows.calculator"
  ];

  const FEATURED_VIEW_PREFERENCE = {
    installed: [
      "com.aryansoft.webwindows.aplay",
      "com.aryansoft.webwindows.dreama",
      "com.aryansoft.webwindows.sheet"
    ],
    available: [
      "com.aryansoft.webwindows.graphics",
      "com.aryansoft.webwindows.calculator",
      "com.aryansoft.webwindows.exodus"
    ],
    system: ["webwindows.system.navigation", "webwindows.system.camera"],
    office: [
      "com.aryansoft.webwindows.sheet",
      "com.aryansoft.webwindows.write",
      "com.aryansoft.webwindows.slide",
      "com.aryansoft.webwindows.graphics",
      "com.aryansoft.webwindows.calculator"
    ],
    games: ["com.aryansoft.webwindows.exodus"]
  };

  const CATEGORY_LABEL = { games: "游戏", office: "办公与文件", system: "系统功能" };
  const PERMISSION_LABEL = { geolocation: "位置信息" };

  let activeView = "all";
  let pendingRemoval = null;
  let removing = false;
  let detailTarget = null;
  let ratingSummaries = {};
  let ratingSummariesLoaded = false;

  function canClearUserData(app) {
    return app?.id === "com.aryansoft.webwindows.exodus" &&
      app.dataManagement?.adapter === "exodus-local-v1";
  }

  function updateRemovalAction() {
    const option = document.getElementById("removeFunctionDataOption");
    const button = document.getElementById("removeFunctionConfirm");
    if (!option || !button) return;
    const clear = !option.hidden && document.getElementById("removeFunctionClearData")?.checked;
    button.textContent = clear
      ? "删除数据并卸载" : "卸载";
  }

  function hostWindow() {
    try {
      return window.parent?.WebWindows?.apps ? window.parent : window;
    } catch (_) {
      return window;
    }
  }

  function registry() {
    return hostWindow().WebWindows?.apps || null;
  }

  function openDeveloperCenter() {
    const host = hostWindow();
    if (typeof host.openWindow === "function") {
      host.openWindow(
        "developer-center",
        "开发者中心",
        "developer.html?v=20260729-7",
        "assets/icons/logo_large.png",
        true,
        "",
        "1020px",
        "725px"
      );
      return;
    }
    window.location.href = "/developer.html";
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function setStatus(message, error) {
    const status = document.getElementById("catalogStatus");
    if (Array.isArray(message)) {
      status.replaceChildren(...message.map((part) => part instanceof Node ? part : document.createTextNode(String(part))));
    } else {
      status.textContent = message || "";
    }
    status.classList.toggle("error", Boolean(error));
  }

  function isolatedText(value, translateKnownName = false) {
    const text = String(value ?? "");
    const i18n = window.WebWindowsI18n;
    const language = i18n?.getLanguage?.() || "zh";
    const dictionary = i18n?.catalog?.[language] || {};
    const label = translateKnownName && Object.prototype.hasOwnProperty.call(dictionary, text)
      ? i18n.translate(text, language) : text;
    const node = element("span", "", label);
    node.setAttribute("data-i18n-ignore", "");
    return node;
  }

  function setParts(node, parts) {
    node.replaceChildren(...parts.map((part) => part instanceof Node ? part : document.createTextNode(String(part))));
  }

  function setOptionalText(node, content) {
    if (Array.isArray(content)) setParts(node, content);
    else node.textContent = content;
  }

  function isSystem(app, association) {
    return association.state === "system" ||
      app.type === "system" ||
      app.install?.uninstallable === false;
  }

  function fileExtensions(app) {
    return [...new Set((app.fileHandlers || [])
      .flatMap((handler) => handler.extensions || []))];
  }

  function isOffice(app) {
    const extensions = fileExtensions(app);
    return app.category === "office" || extensions.some((extension) =>
      [".doc", ".docx", ".xls", ".xlsx", ".csv", ".ppt", ".pptx", ".pdf"]
        .includes(String(extension).toLowerCase())
    );
  }

  function descriptionFor(app) {
    if (app.description) return app.description;
    const extensions = fileExtensions(app);
    if (extensions.length) {
      const host = hostWindow();
      const language = (host.WebWindowsI18n || window.WebWindowsI18n)?.getLanguage?.() || "zh";
      return language === "en"
        ? "Supports the file formats listed below."
        : "支持下方列出的文件格式。";
    }
    if (app.type === "system") return "WebWindows 内置系统功能。";
    return "可关联到当前使用者的 WebWindows 功能。";
  }

  function publisherFor(app) {
    const publisher = app.publisher && typeof app.publisher === "object" ? app.publisher : {};
    const system = app.type === "system" || app.install?.uninstallable === false;
    return {
      authorName: String(publisher.authorName || (system ? "admin" : "个人开发者")),
      companyName: String(publisher.companyName || (system ? "亚原软件" : "个人开发者"))
    };
  }

  function ratingFor(app) {
    return ratingSummaries[app.id] || app.rating || { average: 0, count: 0 };
  }

  function ratingLabel(app) {
    const rating = ratingFor(app);
    const count = Number(rating.count) || 0;
    const average = Number(rating.average) || 0;
    return count ? `★ ${average.toFixed(1)}（${count}）` : "暂无评分";
  }

  async function loadRatingSummaries(appIds) {
    const summaries = {};
    for (let offset = 0; offset < appIds.length; offset += 100) {
      const query = new URLSearchParams({ appIds: appIds.slice(offset, offset + 100).join(",") });
      const response = await fetch(`api/function-reviews.asp?${query}`, {
        credentials: "same-origin",
        cache: "no-store",
        headers: { "X-WebWindows-Request": "function-review" }
      });
      if (!response.ok) throw new Error(`评分读取失败（${response.status}）。`);
      const payload = await response.json();
      if (!payload?.ok) throw new Error(payload?.message || "评分读取失败。");
      Object.assign(summaries, payload.summaries || {});
    }
    ratingSummaries = summaries;
  }

  function showStars(value) {
    const stars = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
    return `${"★".repeat(stars)}${"☆".repeat(5 - stars)}`;
  }

  function hasWebWindowsSession() {
    try {
      return Boolean(JSON.parse(hostWindow().sessionStorage.getItem("webwindows_user") || "null"));
    } catch (_) {
      return false;
    }
  }

  async function loadReviewDetails(app, refreshCatalog = false) {
    const summary = document.getElementById("functionReviewSummary");
    const list = document.getElementById("functionReviewList");
    const form = document.getElementById("functionReviewForm");
    const loginHint = document.getElementById("functionReviewLoginHint");
    const status = document.getElementById("functionReviewStatus");
    const query = new URLSearchParams({ appId: app.id });
    status.textContent = "正在读取评价……";
    list.replaceChildren();
    try {
      const response = await fetch(`api/function-reviews.asp?${query}`, {
        credentials: "same-origin",
        cache: "no-store",
        headers: { "X-WebWindows-Request": "function-review" }
      });
      const payload = await response.json();
      if (!response.ok || !payload?.ok) throw new Error(payload?.message || "评价读取失败。");
      ratingSummaries[app.id] = payload.summary || { average: 0, count: 0 };
      summary.textContent = Number(payload.summary?.count)
        ? `${showStars(payload.summary.average)} ${Number(payload.summary.average).toFixed(1)} · ${payload.summary.count} 条评价`
        : "暂无评分和评价";
      const signedIn = hasWebWindowsSession();
      form.hidden = !signedIn;
      loginHint.hidden = signedIn;
      if (payload.myReview) {
        document.getElementById("functionReviewRating").value = String(payload.myReview.rating);
        document.getElementById("functionReviewText").value = payload.myReview.comment || "";
      } else {
        document.getElementById("functionReviewRating").value = "5";
        document.getElementById("functionReviewText").value = "";
      }
      const reviews = Array.isArray(payload.reviews) ? payload.reviews : [];
      if (!reviews.length) list.appendChild(element("p", "review-empty", "还没有用户评价。"));
      reviews.forEach((review) => {
        const item = element("article", "review-item");
        const heading = element("div", "review-heading");
        heading.append(element("strong", "", showStars(review.rating)),
          element("span", "", review.author || "WebWindows 用户"),
          element("time", "", review.updatedAt || ""));
        item.append(heading, element("p", "", review.comment || "（未填写文字评价）"));
        list.appendChild(item);
      });
      status.textContent = "";
      if (refreshCatalog) await renderCatalog();
    } catch (error) {
      status.textContent = error.message || "评价服务暂不可用。";
      summary.textContent = "评分暂不可用";
      form.hidden = true;
      loginHint.hidden = !hasWebWindowsSession();
    }
  }

  async function submitReview(event) {
    event.preventDefault();
    const app = detailTarget;
    if (!app) return;
    const button = document.getElementById("submitFunctionReview");
    const status = document.getElementById("functionReviewStatus");
    const body = new URLSearchParams({
      appId: app.id,
      rating: document.getElementById("functionReviewRating").value,
      comment: document.getElementById("functionReviewText").value
    });
    button.disabled = true;
    status.textContent = "正在提交评价……";
    try {
      const response = await fetch("api/function-reviews.asp", {
        method: "POST",
        credentials: "same-origin",
        headers: { "X-WebWindows-Request": "function-review" },
        body
      });
      const payload = await response.json();
      if (!response.ok || !payload?.ok) throw new Error(payload?.message || "评价提交失败。");
      status.textContent = "评价已保存。每个账户可以更新自己的评价。";
      await loadReviewDetails(app, true);
    } catch (error) {
      status.textContent = error.message || "评价提交失败。";
    } finally {
      button.disabled = false;
    }
  }

  function categoryLabel(app) {
    return CATEGORY_LABEL[app.category] || (app.type === "system" ? "系统功能" : "应用");
  }

  function categoryKey(app) {
    if (app.category === "games") return "games";
    if (app.category === "office" || isOffice(app)) return "office";
    if (app.type === "system") return "system";
    return "apps";
  }

  function scopeLabel() {
    try {
      const host = hostWindow();
      const user = JSON.parse(host.sessionStorage.getItem("webwindows_user") || "null");
      if (!user) return ["本机使用者", " · ", "仅本机"];
      const state = host.WebWindows?.functionSync?.getState?.();
      const suffix = {
        syncing: "同步中",
        synced: "已同步",
        offline: "离线待同步",
        error: "等待重试",
        local: "仅本机"
      }[state?.status] || "准备同步";
      return [isolatedText(user.nickname || user.username || "登录账户"), " · ", suffix];
    } catch (_) {
      return ["本机使用者", " · ", "仅本机"];
    }
  }

  function renderScopeLabel() {
    setParts(document.getElementById("accountScope"), scopeLabel());
  }

  function renderRepositoryState() {
    const status = registry()?.getRepositoryStatus?.() || {};
    const indicator = document.getElementById("repositoryIndicator");
    indicator.className = status.source === "server" ? "online" : "fallback";
    document.getElementById("repositoryName").textContent =
      status.repository?.name || "WebWindows 功能仓库";
    document.getElementById("repositoryMessage").textContent =
      status.message || "目录已就绪。";
  }

  function updateSummary(records) {
    const systemCount = records.filter(({ app, association }) =>
      isSystem(app, association)).length;
    const installedCount = records.filter(({ app, association }) =>
      !isSystem(app, association) && association.installed).length;
    const availableCount = records.filter(({ app, association }) =>
      !isSystem(app, association) && !association.installed).length;
    const summary = document.getElementById("catalogSummary");
    summary.replaceChildren(...[
      ["目录功能 ", records.length], ["我的功能 ", installedCount],
      ["可添加 ", availableCount], ["系统功能 ", systemCount]
    ].map(([label, count]) => {
      const item = element("span");
      setParts(item, [label, String(count)]);
      return item;
    }));
  }

  function actionButton(label, className, handler, extraClass = "") {
    const button = element("button", className + extraClass, label);
    button.type = "button";
    button.addEventListener("click", handler);
    return button;
  }

  function requestRemoval(app) {
    if (removing) return;
    pendingRemoval = app;
    setParts(document.getElementById("removeFunctionMessage"), [
      "确定为当前使用者卸载“", isolatedText(app.name, true), "”吗？"
    ]);
    const cleanupAvailable = canClearUserData(app);
    const checkbox = document.getElementById("removeFunctionClearData");
    const option = document.getElementById("removeFunctionDataOption");
    const note = document.getElementById("removeFunctionNote");
    if (checkbox) checkbox.checked = false;
    if (option) option.hidden = !cleanupAvailable;
    if (note) note.textContent = cleanupAvailable
      ? "卸载后会从“我的功能”、开始菜单和桌面移除。默认保留本浏览器的游戏进度；勾选下方选项才会清理游戏数据。"
      : "卸载后会从“我的功能”、开始菜单和桌面移除；可以稍后从“可添加”重新安装。云资料和个人数据保留。";
    updateRemovalAction();
    const detailDialog = document.getElementById("functionDetailDialog");
    if (detailDialog?.open) closeDetailDialog();
    const dialog = document.getElementById("removeFunctionDialog");
    if (typeof dialog.showModal === "function") dialog.showModal();
  }

  function launchApp(app) {
    return async () => {
      try {
        await registry().launch(app.id);
      } catch (error) {
        setStatus(error.message || "功能启动失败。", true);
      }
    };
  }

  function installApp(app) {
    return async () => {
      try {
        setStatus(["正在添加 ", isolatedText(app.name, true), "……"]);
        await registry().install(app.id, { source: "repository" });
        await renderCatalog();
        setStatus([isolatedText(app.name, true), " 已关联到当前使用者。"]);
      } catch (error) {
        setStatus(error.message || "添加失败。", true);
      }
    };
  }

  function appendActions(container, app, association) {
    const system = isSystem(app, association);
    if (association.installed) {
      container.appendChild(actionButton("打开", "", launchApp(app)));
    }
    if (!system && association.installed) {
      container.appendChild(actionButton("卸载", "danger", () => requestRemoval(app)));
    } else if (!system) {
      container.appendChild(actionButton("添加", "primary", installApp(app)));
    }
  }

  function installStateLabel(app, association) {
    const system = isSystem(app, association);
    if (system) return "系统功能";
    return association.installed ? "已添加" : "可添加";
  }

  function buildMetaChips(app, association) {
    const chips = [];
    const system = isSystem(app, association);
    const official = system || app.install?.source === "preinstalled" || app.sourceType === "system";
    if (official) chips.push(element("span", "system", "官方"));
    chips.push(element("span", "", `版本 ${app.version || "1.0.0"}`));
    const publisher = publisherFor(app);
    chips.push(element("span", "publisher-chip", `作者 ${publisher.authorName}`));
    chips.push(element("span", "publisher-chip", `公司 ${publisher.companyName}`));
    chips.push(element("span", "rating-chip", ratingLabel(app)));
    if (app.category === "games") chips.push(element("span", "category-games", "游戏"));
    const extensions = fileExtensions(app);
    if (extensions.length) {
      const chip = element("span", "", extensions.join("、"));
      chip.setAttribute("data-i18n-ignore", "");
      chips.push(chip);
    }
    return chips;
  }

  function decorateDetailTarget(node, app, association) {
    node.addEventListener("click", (event) => {
      if (event.target.closest("button")) return;
      openDetailDialog(app, association);
    });
    node.addEventListener("keydown", (event) => {
      if (event.target !== node) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openDetailDialog(app, association);
      }
    });
    node.tabIndex = 0;
  }

  function createCard(app, association) {
    const card = element("article", "catalog-card");
    card.dataset.functionId = app.id;
    card.dataset.sourceType = app.sourceType || "system";
    card.dataset.releaseBinding = app.releaseBinding || "system";
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", "查看详情：" + (app.name || app.id));

    const head = element("div", "catalog-card-head");
    const iconWrap = element("div", "catalog-card-icon");
    iconWrap.dataset.category = categoryKey(app);
    const icon = document.createElement("img");
    icon.src = app.icon;
    icon.alt = "";
    iconWrap.appendChild(icon);
    head.appendChild(iconWrap);

    const headings = element("div", "catalog-card-headings");
    const title = element("h3", "", "");
    setOptionalText(title, app.name);
    headings.appendChild(title);
    headings.appendChild(element("div", "catalog-card-category", categoryLabel(app)));
    head.appendChild(headings);
    card.appendChild(head);

    const description = element("p", "catalog-card-desc");
    setOptionalText(description, descriptionFor(app));
    card.appendChild(description);

    const publisher = publisherFor(app);
    card.appendChild(element("p", "catalog-card-publisher",
      `作者：${publisher.authorName} · 所属公司：${publisher.companyName}`));
    card.appendChild(element("p", "catalog-card-rating", ratingLabel(app)));

    const metadata = element("div", "catalog-card-meta");
    buildMetaChips(app, association).forEach((chip) => metadata.appendChild(chip));
    card.appendChild(metadata);

    const actions = element("div", "catalog-card-actions");
    appendActions(actions, app, association);
    card.appendChild(actions);

    decorateDetailTarget(card, app, association);
    return card;
  }

  function fillGrid(grid, cards) {
    grid.replaceChildren(...cards);
  }

  function hideEmptySections() {
    document.querySelectorAll(".catalog-section").forEach((section) => {
      const grid = section.querySelector(".catalog-grid");
      section.hidden = !(grid.children.length > 0);
    });
  }

  function matchesView(app, association) {
    const system = isSystem(app, association);
    if (activeView === "installed") return !system && association.installed;
    if (activeView === "available") return !system && !association.installed;
    if (activeView === "system") return system;
    if (activeView === "office") return isOffice(app);
    if (activeView === "games") return app.category === "games";
    return true;
  }

  function chooseFeaturedApp(records) {
    const matching = records.filter(({ app, association }) => matchesView(app, association));
    const candidates = matching.length ? matching : records;
    const preference = matching.length
      ? FEATURED_VIEW_PREFERENCE[activeView] || FEATURED_PREFERENCE
      : FEATURED_PREFERENCE;
    const byId = new Map(candidates.map(({ app }) => [app.id, app]));
    return preference.map((id) => byId.get(id))
      .find((app) => app) || candidates[0]?.app || null;
  }

  function renderHero(records) {
    const hero = document.getElementById("heroFeatured");
    const featuredApp = chooseFeaturedApp(records);
    if (!featuredApp) {
      hero.hidden = true;
      return;
    }
    const association = records.find(({ app }) => app.id === featuredApp.id)?.association;
    hero.hidden = false;
    document.getElementById("heroIcon").src = featuredApp.icon;
    setOptionalText(document.getElementById("heroTitle"), featuredApp.name);
    setOptionalText(document.getElementById("heroDescription"), descriptionFor(featuredApp));

    const meta = document.getElementById("heroMeta");
    meta.replaceChildren(...buildMetaChips(featuredApp, association));

    const actions = document.getElementById("heroActions");
    actions.replaceChildren();
    appendActions(actions, featuredApp, association);
  }

  async function renderCatalog() {
    const api = registry();
    const grid = document.getElementById("catalogGrid");
    if (!api) {
      setStatus("功能注册服务不可用。请从 WebWindows 桌面打开功能中心。", true);
      return;
    }

    setStatus("正在读取功能仓库……");
    await api.ready();
    const catalog = (await api.listCatalog())
      .filter((app) => app.placement?.allFunctions !== false);
    const records = await Promise.all(catalog.map(async (app) => ({
      app,
      association: await api.getInstallation(app)
    })));
    if (!ratingSummariesLoaded) {
      ratingSummariesLoaded = true;
      try { await loadRatingSummaries(catalog.map((app) => app.id)); }
      catch (error) { console.warn("[FunctionCenter] 评分暂不可用。", error); }
    }
    updateSummary(records);
    renderRepositoryState();
    renderScopeLabel();
    renderHero(records);

    const search = document.getElementById("functionCenterSearch").value
      .trim().toLowerCase();
    const filtered = records.filter(({ app, association }) => {
      const publisher = publisherFor(app);
      const searchable = `${app.name} ${app.id} ${publisher.authorName} ${publisher.companyName} ${fileExtensions(app).join(" ")}`.toLowerCase();
      return (!search || searchable.includes(search)) && matchesView(app, association);
    });

    const isHome = activeView === "all" && !search && records.length > 0;
    if (isHome) {
      renderHomeSections(records);
      grid.hidden = true;
    } else {
      renderFlatGrid(filtered);
    }
    setStatus("");
  }

  function renderFlatGrid(filtered) {
    const grid = document.getElementById("catalogGrid");
    document.getElementById("homeSections").hidden = true;
    grid.hidden = false;
    if (!filtered.length) {
      fillGrid(grid, [element("div", "catalog-empty", "没有符合当前条件的功能。")]);
      return;
    }
    fillGrid(grid, filtered.map(({ app, association }) => createCard(app, association)));
  }

  function renderHomeSections(records) {
    const home = document.getElementById("homeSections");
    const grouped = { apps: [], office: [], games: [], system: [] };
    records.forEach(({ app, association }) => {
      grouped[categoryKey(app)].push(createCard(app, association));
    });
    Object.keys(grouped).forEach((key) => {
      fillGrid(document.querySelector(`[data-section-grid="${key}"]`), grouped[key]);
    });
    hideEmptySections();
    home.hidden = false;
  }

  function selectView(view) {
    activeView = view;
    document.querySelectorAll("[data-view]").forEach((button) => {
      button.classList.toggle("active", button.dataset.view === view);
    });
    const text = viewText[view] || viewText.all;
    const title = document.getElementById("viewTitle");
    const description = document.getElementById("viewDescription");
    if (title) title.textContent = text[0];
    if (description) description.textContent = text[1];
    renderCatalog().catch((error) => setStatus(error.message, true));
  }

  async function removePending() {
    if (!pendingRemoval) return;
    const app = pendingRemoval;
    pendingRemoval = null;
    const clearData = canClearUserData(app) && document.getElementById("removeFunctionClearData")?.checked === true;
    let dataCleared = false;
    removing = true;
    try {
      setStatus(["正在卸载 ", isolatedText(app.name, true), "……"]);
      if (clearData) {
        const cleaner = window.WebWindows?.exodusData;
        if (!cleaner?.supports(app)) throw new Error("游戏数据清理服务未加载，请刷新后重试。");
        await cleaner.clear(app);
        dataCleared = true;
      }
      await registry().uninstall(app.id, { retainData: !clearData });
      activeView = "installed";
      document.querySelectorAll("[data-view]").forEach((button) => {
        button.classList.toggle("active", button.dataset.view === activeView);
      });
      const text = viewText.installed;
      const title = document.getElementById("viewTitle");
      const description = document.getElementById("viewDescription");
      if (title) title.textContent = text[0];
      if (description) description.textContent = text[1];
      await renderCatalog();
      setStatus([isolatedText(app.name, true), clearData
        ? " 已卸载，本浏览器中的游戏存档、截图和设置已清理。"
        : " 已卸载；已从我的功能、开始菜单和桌面移除，云资料和个人数据已保留。"]);
    } catch (error) {
      setStatus((dataCleared ? "本浏览器的游戏数据已清理，但卸载失败：" : "") + (error.message || "卸载失败。"), true);
    } finally { removing = false; }
  }

  function openDetailDialog(app, association) {
    detailTarget = app;
    document.getElementById("functionDetailIcon").src = app.icon;
    document.getElementById("functionDetailName").textContent = app.name;
    setOptionalText(document.getElementById("functionDetailDescription"), descriptionFor(app));

    const tags = document.getElementById("functionDetailTags");
    const system = isSystem(app, association);
    const official = system || app.install?.source === "preinstalled" || app.sourceType === "system";
    const tagNodes = [];
    if (official) tagNodes.push(element("span", system ? "system" : "", "官方"));
    tagNodes.push(element("span", "", installStateLabel(app, association)));
    tagNodes.push(element("span", app.category === "games" ? "category-games" : "", categoryLabel(app)));
    tags.replaceChildren(...tagNodes);

    const facts = document.getElementById("functionDetailFacts");
    const permissionLabels = (Array.isArray(app.permissions) ? app.permissions : [])
      .map((permission) => PERMISSION_LABEL[permission] || permission);
    const publisher = publisherFor(app);
    const rating = ratingFor(app);
    const factNodes = [
      ["版本", `v${app.version || "1.0.0"}`],
      ["分类", categoryLabel(app)],
      ["状态", installStateLabel(app, association)],
      ["作者", publisher.authorName],
      ["所属公司", publisher.companyName],
      ["评分", Number(rating.count) ? `${Number(rating.average).toFixed(1)} / 5（${rating.count}）` : "暂无评分"],
      ...(permissionLabels.length ? [["权限", permissionLabels.join("、")]] : [])
    ].map(([label, value]) => {
      const box = element("div");
      box.appendChild(element("dt", "", label));
      const valueNode = element("dd", "", "");
      setOptionalText(valueNode, value);
      box.appendChild(valueNode);
      return box;
    });
    setParts(facts, factNodes);

    const formats = document.getElementById("functionDetailFormats");
    const extensions = fileExtensions(app);
    const formatNodes = extensions.map((extension) => {
      const chip = element("span", "", extension);
      chip.setAttribute("data-i18n-ignore", "");
      return chip;
    });
    setParts(formats, formatNodes);

    const actions = document.getElementById("functionDetailActions");
    actions.replaceChildren();
    appendActions(actions, app, association);

    const dialog = document.getElementById("functionDetailDialog");
    if (typeof dialog.showModal === "function") dialog.showModal();
    loadReviewDetails(app);
  }

  function closeDetailDialog() {
    const dialog = document.getElementById("functionDetailDialog");
    dialog.close();
    detailTarget = null;
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("developerCenterEntry").addEventListener("click", openDeveloperCenter);
    document.getElementById("refreshCatalog").addEventListener("click", async () => {
      try {
        setStatus("正在刷新服务器功能仓库……");
        await registry()?.reload?.();
        ratingSummariesLoaded = false;
        await renderCatalog();
      } catch (error) {
        setStatus(error.message || "功能仓库刷新失败。", true);
      }
    });
    document.querySelectorAll("[data-view]").forEach((button) => {
      button.addEventListener("click", () => selectView(button.dataset.view));
    });
    document.getElementById("functionCenterSearch").addEventListener("input", () => {
      renderCatalog().catch((error) => setStatus(error.message, true));
    });
    document.getElementById("functionDetailClose").addEventListener("click", closeDetailDialog);
    document.getElementById("functionReviewForm").addEventListener("submit", submitReview);
    document.getElementById("functionDetailDialog").addEventListener("click", (event) => {
      if (event.target === event.currentTarget) closeDetailDialog();
    });
    const dialog = document.getElementById("removeFunctionDialog");
    document.getElementById("removeFunctionClearData")?.addEventListener("change", updateRemovalAction);
    dialog.addEventListener("close", () => {
      if (dialog.returnValue === "confirm") removePending();
      else pendingRemoval = null;
      dialog.returnValue = "";
    });

    const host = hostWindow();
    if (host !== window) {
      host.addEventListener("webwindows:installation-changed", () => {
        renderCatalog().catch((error) => setStatus(error.message, true));
      });
      host.addEventListener("webwindows:function-sync-state", () => {
        renderScopeLabel();
      });
    }
    renderCatalog().catch((error) => setStatus(error.message || "功能中心初始化失败。", true));
  });
})();
