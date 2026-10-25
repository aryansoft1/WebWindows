import assert from "node:assert/strict";
import fs from "node:fs/promises";
import vm from "node:vm";

const [languageSource, page, script, catalogSource] = await Promise.all([
  fs.readFile(new URL("../assets/js/tw.js", import.meta.url), "utf8"),
  fs.readFile(new URL("../function-center.html", import.meta.url), "utf8"),
  fs.readFile(new URL("../assets/js/function-center.js", import.meta.url), "utf8"),
  fs.readFile(new URL("../data/apps/system-apps.json", import.meta.url), "utf8")
]);
const context = {
  window: {},
  document: { addEventListener() {} },
  localStorage: { getItem: () => "jp", setItem() {} }
};
vm.runInNewContext(languageSource, context);
const i18n = context.window.WebWindowsI18n;
const catalog = JSON.parse(catalogSource);

assert.match(page, /assets\/js\/tw\.js\?v=20261025-language-residuals-1/,
  "Function Center must request the corrected language bundle");
assert.match(page, /assets\/js\/function-center\.js\?v=20261022-uninstall-flow-1/,
  "Function Center must request the corrected application-name handling");

const desktopRemovalMessage = "确定移除该功能的桌面关联吗？程序文件和个人数据会保留。";
const expectedDesktopRemoval = {
  jp: "この機能のデスクトップ関連付けを削除しますか？プログラムと個人データは保持されます。",
  en: "Remove this feature's desktop association? Program files and personal data will be kept.",
  tw: "確定移除此功能的桌面關聯嗎？程式檔案和個人資料會保留。"
};
for (const [language, expected] of Object.entries(expectedDesktopRemoval)) {
  assert.equal(i18n.translate(desktopRemovalMessage, language), expected,
    `${language} desktop removal confirmation works with the shared language bundle alone`);
}

// Check rendered translations, including longer sentences containing shorter
// translation keys. Checking dictionary presence alone would miss mixed output.
const expectedJapanese = new Map([
  ["卸载", "アンインストール"],
  ["卸载功能", "機能をアンインストール"],
  ["确认卸载", "アンインストールを確認"],
  ["删除数据并卸载", "データを削除してアンインストール"],
  ["正在卸载 ", "アンインストール中: "],
  ["卸载失败。", "アンインストールに失敗しました。"],
  ["卸载后会从“我的功能”、开始菜单和桌面移除。默认保留本浏览器的游戏进度；勾选下方选项才会清理游戏数据。", "アンインストールすると「マイ機能」、スタートメニュー、デスクトップから削除されます。このブラウザーのゲーム進行状況は既定で保持され、ゲームデータを削除するには下の項目を選択してください。"],
  ["卸载后会从“我的功能”、开始菜单和桌面移除；可以稍后从“可添加”重新安装。云资料和个人数据保留。", "アンインストールすると「マイ機能」、スタートメニュー、デスクトップから削除されます。「追加可能」から再インストールできます。クラウド資料と個人データは保持されます。"],
  ["支持下方列出的文件格式。", "以下のファイル形式に対応しています。"],
  ["游戏", "ゲーム"],
  ["添加和管理游戏，开始新的旅程。", "ゲームを追加・管理し、新しい旅を始めましょう。"],
  ["同时删除此浏览器中的游戏存档、截图和设置", "このブラウザーのセーブデータ、スクリーンショット、設定も削除する"],
  ["将清除本浏览器内所有“出埃及记”游戏数据，无法撤销。请先关闭游戏窗口。其他应用、Windows 版和其他设备的数据不受影响。", "このブラウザー内の「出エジプト記」の全ゲームデータを削除します。元には戻せません。先にゲームウィンドウを閉じてください。他のアプリ、Windows 版、他のデバイスのデータには影響しません。"],
  ["游戏数据清理服务未加载，请刷新后重试。", "ゲームデータの削除サービスが読み込まれていません。ページを更新して再試行してください。"],
  [" 已卸载，本浏览器中的游戏存档、截图和设置已清理。", " はアンインストールされ、このブラウザー内のセーブデータ、スクリーンショット、設定は削除されました。"],
  [" 已卸载；已从我的功能、开始菜单和桌面移除，云资料和个人数据已保留。", " はアンインストールされ、「マイ機能」、スタートメニュー、デスクトップから削除されました。クラウド資料と個人データは保持されています。"],
  ["本浏览器的游戏数据已清理，但卸载失败：", "このブラウザーのゲームデータは削除されましたが、アンインストールに失敗しました："],
  ["功能仓库刷新失败。", "機能リポジトリを更新できませんでした。"],
  ["功能中心初始化失败。", "機能センターを初期化できませんでした。"]
]);
for (const [source, expected] of expectedJapanese) {
  assert.ok(page.includes(source) || script.includes(source), `outdated Function Center fixture: ${source}`);
  assert.equal(i18n.translate(source, "jp"), expected, `Japanese Function Center output: ${source}`);
  for (const language of ["tw", "en", "jp"]) {
    assert.ok(Object.hasOwn(i18n.catalog[language], source), `missing ${language} full-string translation: ${source}`);
    assert.equal(i18n.translate(source, language), i18n.catalog[language][source],
      `${language} translation must not be changed by shorter replacement keys: ${source}`);
  }
}

const applicationCases = [
  {
    id: "com.aryansoft.webwindows.calculator",
    jp: ["高機能電卓", "数式計算、括弧の編集、科学関数、物理・化学の公式計算に対応。"],
    en: ["Advanced Calculator", "General expressions, bracket editing, scientific functions, and physics and chemistry formulas."],
    tw: ["進階計算機", "通用算式、括號編輯、科學函數與物理化學公式計算。"]
  },
  {
    id: "com.aryansoft.webwindows.exodus",
    jp: ["出エジプト記", "ナイル川、紅海、荒野を巡る全40章の旅。キーボード操作、ブラウザー内のセーブデータ、旅の地図に対応。"],
    en: ["Exodus", "A forty-chapter journey through the Nile, the Red Sea, and the wilderness. Supports keyboard controls, local browser saves, and a journey map."],
    tw: ["出埃及記", "走進尼羅河、紅海與曠野的四十章旅程。支援鍵盤操作、瀏覽器本機存檔與行旅地圖。"]
  },
  {
    id: "com.aryansoft.webwindows.graphics",
    jp: ["グラフィックス", "クラウド資料内の画像を編集できます。レイヤー、切り抜き、回転、反転、色調補正、画像の書き出しに対応します。"],
    en: ["Graphics", "Edit graphics stored in Cloud Files with layers, crop, rotate, flip, color adjustments, and image export."],
    tw: ["圖形", "雲端資料圖形編輯、圖層、裁切、旋轉、翻轉、色彩調整與圖像匯出。"]
  },
  {
    id: "com.aryansoft.deskshadow",
    jp: ["デスクシャドウ", "3トラック動画編集の初期版です。WebWindows のクラウド資料から音声・動画を読み込み、プロジェクト保存、プレビュー、字幕、フィルター、トランジション、MP4 書き出しに対応します。DeskTalk AI は未接続です。"],
    en: ["DeskShadow", "An early three-track video editor. Import audio and video from WebWindows Cloud Files, save projects, preview, add subtitles, filters and transitions, and export MP4. DeskTalk AI is not connected yet."],
    tw: ["DeskShadow", "三軌影片剪輯初版，支援從 WebWindows 雲端資料匯入影音、儲存專案、預覽、字幕、濾鏡、轉場與 MP4 匯出；桌訊 AI 介面尚未接入。"]
  }
];
for (const fixture of applicationCases) {
  const app = catalog.apps.find(({ id }) => id === fixture.id);
  assert.ok(app, `catalog entry exists: ${fixture.id}`);
  for (const language of ["tw", "en", "jp"]) {
    const actual = [i18n.translate(app.name, language), i18n.translate(app.description, language)];
    assert.deepEqual(actual, fixture[language], `${language} complete application card: ${fixture.id}`);
  }
}

const missingCatalogTranslations = [];
for (const app of catalog.apps) {
  for (const language of ["tw", "en", "jp"]) {
    if (/[\p{Script=Han}]/u.test(app.name || "")) {
      if (!Object.hasOwn(i18n.catalog[language], app.name)) {
        missingCatalogTranslations.push(`${language} app name: ${app.name}`);
      }
    }
    if (/[\p{Script=Han}]/u.test(app.description || "")) {
      if (!Object.hasOwn(i18n.catalog[language], app.description)) {
        missingCatalogTranslations.push(`${language} app description: ${app.id}`);
      }
    }
  }
}
assert.deepEqual(missingCatalogTranslations, [], "all Chinese catalog names and descriptions need complete translations");

// Exercise the name node used inside removal dialogs and status messages. User
// names and unknown application names stay literal while known names localize.
context.document.createElement = () => ({
  attributes: {},
  setAttribute(name, value) { this.attributes[name] = value; }
});
const scriptWithNameHook = script.replace(/\}\)\(\);\s*$/, "window.__isolatedText = isolatedText;\n})();");
assert.notEqual(scriptWithNameHook, script, "test hook attaches inside the Function Center closure");
vm.runInNewContext(scriptWithNameHook, context);
for (const fixture of applicationCases) {
  const app = catalog.apps.find(({ id }) => id === fixture.id);
  const node = context.window.__isolatedText(app.name, true);
  assert.equal(node.textContent, fixture.jp[0], `localized removal/status app name: ${fixture.id}`);
  assert.ok(Object.hasOwn(node.attributes, "data-i18n-ignore"), "localized names remain isolated from partial replacements");
}
assert.equal(context.window.__isolatedText("第三方原名", true).textContent, "第三方原名", "unknown names stay literal");
assert.equal(context.window.__isolatedText("高级计算器").textContent, "高级计算器", "user names are never translated");

assert.equal(i18n.translate("高级计算器", "zh"), "高级计算器", "Chinese stays available after switching language");
assert.equal(i18n.translate("高级计算器", "jp"), "高機能電卓", "Japanese can be selected again");
console.log("Function Center language smoke test passed: full Japanese copy and three application cards in jp/en/tw");
