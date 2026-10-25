import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const context = {
  window: {},
  document: { addEventListener() {} },
  localStorage: { getItem: () => "zh", setItem() {} },
  navigator: { language: "zh-CN", languages: ["zh-CN"] },
  Node: { ELEMENT_NODE: 1 },
  NodeFilter: { SHOW_TEXT: 4 },
  MutationObserver: class {},
  CustomEvent: class {}
};

vm.runInNewContext(
  fs.readFileSync(path.join(root, "assets/js/tw.js"), "utf8") +
    ";globalThis.__translate=translateText;",
  context
);
for (const file of ["i18n-shell.js", "i18n-cloud.js", "i18n-editors.js", "sysinfo-i18n.js", "camera-i18n.js"]) {
  const fullPath = path.join(root, "assets/js", file);
  if (fs.existsSync(fullPath)) vm.runInNewContext(fs.readFileSync(fullPath, "utf8"), context);
}

const pages = [
  "index.html", "function-center.html", "sysinfo.html", "settings.html", "login.html",
  "developer.html", "developer-studio.html", "cloud/browser/files.asp", "cloud/browser/private-files.asp",
  "worker_SheetCreater.html", "worker_SlideEditor.html", "worker_WriteEditor.html"
];
// Runtime-created copy is not present in the HTML source. Keep representative
// DeskTalk and Developer Center messages here so they receive the same locale
// coverage as static labels.
const runtimeCopy = [
  "Alerter 已接管 alert()", "已撤销接管 alert()", "离开", "文字聊天", "语音通话", "视频通话", "文件分享",
  "立即聊天", "加好友", "已是好友", "已在你的好友列表", "好友仅保存在此设备；登录服务不可用时无法同步",
  "登录后可将“不打扰”同步为“不被推荐”。", "设置已保存在此设备；登录后可同步到服务器。",
  "已开启不打扰并从推荐中隐藏", "已允许出现在推荐中", "隐私设置未能保存，请登录后重试",
  "你已选择“不被推荐”，已从在线推荐列表中隐藏。", "你目前允许出现在在线推荐列表中。", "隐私设置已更新",
  "昵称/颜色已保存", "颜色已保存（登录账户昵称不可在此修改）", "已登录：昵称由系统账户管理，不能在此修改", "昵称已更新",
  "请先打开好友会话", "请先加「", "」为好友以使用", "当前会话或云资源不可用", "文件分享失败（HTTP ", "发送文件",
  "云文件已准备，但聊天消息未发送成功", "正在打开云端文件选择器…", "云资料选择器未加载，请刷新页面后重试",
  "允许的文件", "已取消选择文件", "文件必须为 1 字节至 15 MB", "文件已选中，正在安全检查并发送…", "文件已发送",
  "请确认你拥有该图片的使用权，且内容合法、适宜公开分享。", "云资料选择器尚未加载", "PNG 表情", "表情必须是 PNG 图片",
  "PNG 表情最大 512 KB", "图片尺寸不能超过 512×512", "PNG 图片处理失败", "处理后的 PNG 超过 512 KB",
  "自定义表情已发送", "表情发送失败", "自定义表情", "分享文件", "下载", "文件已过期或无权访问", "下载失败",
  "通话已结束", "语音通话", "视频通话", "结束通话", "当前浏览器不支持实时通话", "正在呼叫「", "」…", "无法启动通话：",
  "接听失败：", "请检查麦克风/摄像头权限", "邀请来自 ", "。接听？", "来自「", "」的新消息",
  "当前免费 AI 模型访问量较大，自动重试后仍未恢复。请稍等一会儿再发送，我会保留当前对话。",
  "桌讯 AI 的服务凭据暂时不可用，请稍后再试。", "对话内容或本次问题过长，已超出模型单次处理上限。我已重置对话上下文，请重新发送。",
  "桌讯 AI 服务暂时不可用，请稍后再试。", "这次请求未能完成，请调整问题后再试。",
  "模型繁忙，", " 秒后重试…", "思考中…", "发送", "Graphics 操作建议", "添加矩形", "添加椭圆", "添加直线", "添加图形", "添加文字“",
  "，位置（", "”，位置（", "），大小 ", "确认并应用", "正在请求确认…", "Graphics 动作连接尚未就绪。", "已应用到 Graphics（文档版本 ",
  "）。", "已取消。", "未执行：", "操作失败。", "此请求没有启用 Graphics 动作工具。", "网络连接暂时不可用，请检查连接后再试。",
  "表情", "选择表情", "☁️ 自定义", "从 WebWindows 云资料选择 PNG 表情", "讯址中心请求失败", "至 ", "（无主题）",
  "收件", " 封", " 封未读", "已发送", "默认讯址", "尚未连接", "设为默认", "移除", "已登记 ", "个邮件服务器讯址。",
  "尚未添加讯址。添加后可设为默认发件讯址。", "尚未配置讯址；添加后可通过 IMAP 收信、SMTP 发信。",
  "登录后可检查邮件中心连接状态。", "讯址中心就绪：MailKit ", "；支持预设及自定义 IMAP/SMTP 服务器。",
  "讯址中心已部署，但尚未完成数据库、数据表或加密密钥配置（", "）。", "讯址中心正在启动，请稍后重试。",
  "讯址中心尚未部署或不可访问；请先完成 MailKit 部署。", "邮筒目前没有信件。", "还没有邮送记录。", "废纸篓是空的。",
  "请先以正式 WebWindows 账号登录，并在讯址设置中添加讯址。", "正在从讯址中心读取…", "读取失败：", "正在读取邮件…",
  "主题", "寄件人", "时间", "（无正文）", "恢复", "移至废纸篓", "移动失败：", "移除失败：", "请填写收件人和正文。",
  "请先在讯址设置中添加并保存讯址。", "正在通过讯址中心邮送…", "邮件已通过 SMTP 邮送。", "邮送失败：",
  "请输入有效的邮箱地址。", "请输入邮箱授权码。", "正在加密保存并验证收信连接…", "请填写 IMAP 与 SMTP 主机名。",
  "讯址保存后无法读取", "讯址已加密保存，收件与发件服务器连接验证通过（收件箱当前 ", " 封）。",
  "讯址已保存，但连接验证失败：", "讯址未保存：", "。可检查授权码与服务商 IMAP 设置后重新保存。",
  "尚未申请开发者资格。", "申请正在等待管理员审核。", "开发者资格已批准", "，当前 Key：", "，请生成 API Key。",
  "开发者资格已暂停，原 API Key 已撤销。", "当前状态：", "请先登录 WebWindows，再申请开发者资格。",
  "开发者申请已提交，等待管理员审核。", "生成新 Key 会立即撤销旧 Key，确定继续吗？", "新 API Key 已生成，请立即安全保存。",
  "请先从云资料选择 ZIP 功能包。", "Manifest JSON 格式无效。", "正在提交 Manifest……", "官方文档当前未发布",
  "官方文档版本信息读取失败：", "请选择私人云资料中的保存位置……", "正在读取并保存 ", "样例……", "已保存到私人云资料：",
  "样例保存失败。", "已复制", "ZIP 功能包必须在 22 字节到 10 MB 之间。", "所选文件不是有效的 ZIP 数据。",
  "正在检查 ", "云资料功能包已准备：", "，浏览器哈希已计算。", "，哈希将由服务器计算。", "功能包上传失败（",
  "云资料读取失败（", "请求失败（"
];
const latestBundle = "assets/js/tw.js?v=20261025-language-residuals-1";
const latestDeskTalk = "assets/js/desktalk.js?v=20261025-runtime-i18n-1";
const deskTalkSource = fs.readFileSync(path.join(root, "assets/js/desktalk.js"), "utf8");
assert.match(deskTalkSource, /function aiRoleLabel\(role\)/, "DeskTalk must use its role-specific localized labels");
assert.match(deskTalkSource, /data-i18n-ignore/, "user-supplied chat content must not be rewritten by UI translation");
assert.match(deskTalkSource, /webwindows:language-changed[^\n]*refreshAIRoleLabels/, "DeskTalk role labels must update when the UI language changes");
// These simplified-only forms should not remain in Traditional Chinese or Japanese UI.
const simplifiedOnly = {
  tw: /[这边后开关发们说与为远动处务员请让选项语显储仅转确认办导际页险护络电压输录读结进资会国图长时气议汇]/u,
  jp: /[这边后开关发们说与为远动处务员请让选项语显储仅转确认办导际页险护络电压输录读结进资]/u
};

function visibleCopy(source) {
  return source
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, "")
    .replace(/<code\b[^>]*>[\s\S]*?<\/code\s*>/gi, "")
    .replace(/<pre\b[^>]*>[\s\S]*?<\/pre\s*>/gi, "")
    .replace(/<%[\s\S]*?%>/g, "");
}

function candidates(source) {
  const values = [];
  for (const match of source.matchAll(/>([^<>]+)</g)) values.push(match[1]);
  for (const match of source.matchAll(/\b(?:title|placeholder|aria-label|alt)\s*=\s*["']([^"']*)["']/gi)) values.push(match[1]);
  return values.map((value) => value
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&#39;|&apos;/gi, "'").replace(/&quot;/gi, '"').replace(/\s+/g, " ").trim())
    .filter((value) => value && /\p{Script=Han}/u.test(value) && value.length <= 180 && !value.includes("${"));
}

let checked = 0;
for (const file of pages) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  assert.ok(source.includes(latestBundle), `${file} must load the refreshed language bundle`);
  if (file === "index.html") assert.ok(source.includes(latestDeskTalk), "index.html must load the refreshed DeskTalk script");
  for (const text of candidates(visibleCopy(source))) {
    const english = context.__translate(text, "en");
    assert.ok(!/\p{Script=Han}/u.test(english), `${file} retains untranslated CJK in English: ${text} -> ${english}`);
    for (const language of ["tw", "jp"]) {
      const localized = context.__translate(text, language);
      assert.ok(!simplifiedOnly[language].test(localized), `${file} retains simplified copy in ${language}: ${text} -> ${localized}`);
    }
    checked += 1;
  }
}

assert.equal(context.__translate("新手入门", "jp"), "はじめに");
assert.equal(context.__translate("公共资料由维护人员在后台统一管理。", "en"), "Public files are managed by administrators.");
assert.equal(context.__translate("显示所选地区的全球重大灾害风险信息。数据来自 GDACS，不替代当地政府警报。", "jp"),
  "選択した地域に関する世界の重大災害リスクを表示します。データは GDACS に基づき、現地政府の警報に代わるものではありません。");
assert.equal(context.__translate("正在呼叫「Alice」…", "en"), "Calling “Alice”…");
assert.equal(context.__translate("视频通话邀请来自 Alice。接听？", "en"), "Video call invitation from Alice. Answer?");
assert.equal(context.__translate("视频通话邀请来自 Alice。接听？", "jp"), "ビデオ通話からの着信：Alice。応答しますか？");
assert.equal(context.__translate("添加矩形，位置（10, 20），大小 30 × 40。", "en"), "Add rectangle at (10, 20), size 30 × 40。");
const runtimeGaps = [];
for (const text of runtimeCopy) {
  const english = context.__translate(text, "en");
  if (/\p{Script=Han}/u.test(english)) runtimeGaps.push(`en: ${text} -> ${english}`);
  for (const language of ["tw", "jp"]) {
    const localized = context.__translate(text, language);
    if (simplifiedOnly[language].test(localized)) runtimeGaps.push(`${language}: ${text} -> ${localized}`);
  }
}
if (runtimeGaps.length) {
  const uniqueGaps = [...new Set(runtimeGaps)];
  console.error(`runtime copy has locale gaps (${uniqueGaps.length}):\n${uniqueGaps.join("\n")}`);
  process.exitCode = 1;
} else {
  console.log(`runtime copy passed (${runtimeCopy.length} DeskTalk/Developer Center messages)`);
}
console.log(`language residual smoke test passed (${checked} static copy fragments across ${pages.length} pages)`);
