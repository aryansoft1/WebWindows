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

assert.match(page, /assets\/js\/tw\.js\?v=20261022-function-center-language-1/,
  "Function Center must request the corrected language bundle");
assert.match(page, /assets\/js\/function-center\.js\?v=20261022-function-center-language-1/,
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
  ["支持下方列出的文件格式。", "以下のファイル形式に対応しています。"],
  ["游戏", "ゲーム"],
  ["添加和管理游戏，开始新的旅程。", "ゲームを追加・管理し、新しい旅を始めましょう。"],
  ["删除数据并移除", "データを削除して利用登録を解除"],
  ["移除并保留数据", "データを保持して利用登録を解除"],
  ["默认保留本浏览器的游戏进度，重新添加后可以继续。勾选下方选项才会清理游戏数据。", "このブラウザーのゲーム進行状況は既定で保持され、再追加後に続きから遊べます。ゲームデータを削除する場合は、以下の項目を選択してください。"],
  ["同时删除此浏览器中的游戏存档、截图和设置", "このブラウザーのセーブデータ、スクリーンショット、設定も削除する"],
  ["将清除本浏览器内所有“出埃及记”游戏数据，无法撤销。请先关闭游戏窗口。其他应用、Windows 版和其他设备的数据不受影响。", "このブラウザー内の「出エジプト記」の全ゲームデータを削除します。元には戻せません。先にゲームウィンドウを閉じてください。他のアプリ、Windows 版、他のデバイスのデータには影響しません。"],
  ["游戏数据清理服务未加载，请刷新后重试。", "ゲームデータの削除サービスが読み込まれていません。ページを更新して再試行してください。"],
  [" 已移除，本浏览器中的游戏存档、截图和设置已清理。", " の利用登録を解除し、このブラウザーのセーブデータ、スクリーンショット、設定を削除しました。"],
  ["本浏览器的游戏数据已清理，但移除关联失败：", "このブラウザーのゲームデータは削除されましたが、利用登録を解除できませんでした："],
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
    jp: ["WebWindows Graphics／グラフィックデザイン", "オフライン描画、レイヤー、テキスト、各種画像形式への書き出しに対応。"],
    en: ["WebWindows Graphics / Graphic Design", "Offline drawing, layers, text, and export to common image formats."],
    tw: ["WebWindows Graphics／圖形設計", "離線繪圖、圖層、文字與常見圖像匯出。"]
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
