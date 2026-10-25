import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = process.argv[2] || fileURLToPath(new URL("..", import.meta.url));
const languageSource = fs.readFileSync(path.join(root, "assets/js/tw.js"), "utf8");
const context = { window: {}, document: { addEventListener() {} }, localStorage: { getItem: () => "zh", setItem() {} },
  navigator: { language: "zh-CN", languages: ["zh-CN"] }, Node: { ELEMENT_NODE: 1 }, NodeFilter: { SHOW_TEXT: 4 },
  MutationObserver: class {}, CustomEvent: class {} };
vm.runInNewContext(languageSource + ";globalThis.__catalog=languageCatalog;globalThis.__translate=translateText;", context);
const sysinfoI18nSource = fs.readFileSync(path.join(root, "assets/js/sysinfo-i18n.js"), "utf8");
vm.runInNewContext(sysinfoI18nSource, context);

for (const language of ["tw", "en", "jp"]) assert.ok(Object.keys(context.__catalog[language]).length >= 100, `${language} catalog is unexpectedly small`);

const surfaces = ["index.html", "settings.html", "login.html", "worker_SheetCreater.html", "worker_WriteEditor.html",
  "worker_SlideEditor.html", "function-center.html", "developer.html", "sysinfo.html", "cloud/browser/files.asp", "cloud/browser/private-files.asp"];
for (const file of surfaces) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  assert.match(source, /assets\/js\/tw\.js/, `${file} is not connected to the shared language library`);
}

const critical = ["设置", "语言与区域", "登录", "用户名", "密码", "云资料", "保存", "取消", "功能中心", "开发者中心",
  "从云资料打开", "另存到云资料", "正在保存", "保存失败", "未保存", "关闭", "最小化", "最大化",
  // 设置 → 应用（启动项）选项卡（T-031：其它语言下必须整句翻译，缺键会半截混排）
  "应用", "启动项", "启用", "毫秒", "后台启动", "最小化启动", "正常窗口",
  "管理 WebWindows 应用的桌面行为。启动项只保存当前使用者的配置，应用自身不能绕过启动管理修改该列表。",
  "桌面会话就绪（session-ready）后，已启用的启动项会按设定延迟依次自动启动。关闭开关即停止该应用的自动启动。",
  "启动项服务尚未就绪，请重新打开设置。", "正在读取启动项……", "启动项读取失败。", "当前没有可配置的应用。",
  " 的启动项已保存。", " 的启动项保存失败。", " 启动模式", " 启动延迟（毫秒）"];
for (const source of critical) {
  for (const language of ["tw", "en", "jp"]) {
    assert.ok(Object.prototype.hasOwnProperty.call(context.__catalog[language], source), `missing ${language} translation key: ${source}`);
  }
}

const sysinfoPage = fs.readFileSync(path.join(root, "sysinfo.html"), "utf8");
const sysinfoBundleOrder = [
  sysinfoPage.indexOf("assets/js/tw.js?v=20261025-language-residuals-1"),
  sysinfoPage.indexOf("assets/js/sysinfo-i18n.js?v=20261025-language-sync-1"),
  sysinfoPage.indexOf("assets/js/sysinfo.js?v=20261025-language-sync-1")
];
assert.ok(sysinfoBundleOrder.every((position) => position >= 0), "System Information must load the current shared and focused language bundles");
assert.ok(sysinfoBundleOrder[0] < sysinfoBundleOrder[1] && sysinfoBundleOrder[1] < sysinfoBundleOrder[2],
  "System Information language supplement must load after tw.js and before dynamic content");
for (const source of ["系统信息分类", "版本与构建", "当前版本", "构建时间", "上一版本", "当前运行环境",
  "运行模式", "设备与能力", "服务节点", "设备概要", "设备类型", "实时状态", "存储提供程序", "设备接口能力",
  "这里是服务节点信息，不代表当前用户设备。用户空间按账号所属数据中心分配。"]) {
  for (const language of ["tw", "en", "jp"]) {
    assert.ok(Object.hasOwn(context.__catalog[language], source), `missing ${language} System Information translation: ${source}`);
  }
}
assert.equal(context.__translate("版本与构建", "jp"), "バージョンとビルド");
assert.equal(context.__translate("当前版本", "jp"), "現在のバージョン");
assert.equal(context.__translate("浏览器 / WebWindows OS", "jp"), "ブラウザー / WebWindows OS");
assert.equal(context.__translate("设备接口不可用", "en"), "Device API unavailable");
assert.equal(context.__translate(" 个已授权位置", "jp"), " か所の許可済み場所");

const functionCenter = fs.readFileSync(path.join(root, "function-center.html"), "utf8");
assert.match(functionCenter, /assets\/js\/tw\.js\?v=20261025-language-residuals-1/, "Function Center language bundle cache key was not refreshed");
assert.match(functionCenter, /function-center\.js\?v=20261022-uninstall-flow-1/, "Function Center script cache key was not refreshed");
const functionCenterCritical = [
  "功能分类", "WebWindows 功能仓库", "功能仓库", "办公与文件", "目录功能 ", "我的功能 ", "可添加 ", "系统功能 ",
  "搜索名称、功能 ID 或文件格式", "搜索功能", "浏览 WebWindows 当前提供的全部功能。",
  "这里显示当前使用者已经添加的功能。", "从服务器功能仓库添加新的使用关联。",
  "由管理员配置并随 WebWindows 提供的受保护功能。", "支持云资料中文档、表格、演示文稿和其他文件的功能。",
  "WebWindows 内置系统功能。", "可关联到当前使用者的 WebWindows 功能。", "支持 ", " 文件。",
  "发现、添加、打开和管理 WebWindows 功能。", "创建和编辑 WebWindows 功能项目。",
  "查找 WebWindows 的使用方法、功能边界和故障处理说明。",
  "支持当前位置、附近地点、连续导航、路线费用与桌讯出行建议的跨设备地图。",
  "没有符合当前条件的功能。", "目录已就绪。", "正在读取功能仓库……", "正在刷新服务器功能仓库……",
  "已连接服务器功能仓库。", "已连接服务器功能仓库，并补齐内置核心功能。",
  "服务器目录暂不可用，正在使用内置容灾目录。", "当前离线，正在使用上次同步的功能目录。",
  "同步中", "已同步", "离线待同步", "等待重试", "准备同步", "登录账户", "已添加", "可添加", "添加", "移除", "打开", "版本",
  "这只会解除当前使用者的功能关联。服务器程序文件、云资料和个人数据都会保留。",
  "确定从当前使用者移除“", "”吗？", "正在移除 ", " 的使用关联……",
  " 已移除；服务器程序文件、云资料和个人数据均已保留。", "正在添加 ", "……", " 已关联到当前使用者。"
];
for (const source of functionCenterCritical) {
  for (const language of ["tw", "en", "jp"]) {
    assert.ok(Object.prototype.hasOwnProperty.call(context.__catalog[language], source), `missing ${language} Function Center translation: ${source}`);
  }
}
assert.equal(context.__translate("支持 .xlsx、.xls、.csv 文件。", "jp"), "対応形式: .xlsx、.xls、.csv ファイルです。");
assert.equal(context.__translate("支持 .xlsx, .xls, .csv 文件。", "en"), "Supports .xlsx, .xls, .csv files.");
assert.equal(context.__translate("发现、添加、打开和管理 WebWindows 功能。", "en"), "Discover, add, open, and manage WebWindows features.");
assert.equal(context.__translate("创建和编辑 WebWindows 功能项目。", "jp"), "WebWindows 機能プロジェクトを作成・編集します。");
assert.equal(context.__translate("WebWindows 内置系统功能。", "jp"), "WebWindows の組み込みシステム機能です。");
console.log("shared language coverage and hard-coded surface scan passed");
