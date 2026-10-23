const labels = {
  zh: {
    closeSaved: "保存并关闭标签",
    closeOthers: "关闭其他标签",
    closeAll: "关闭全部标签",
    undo: "撤销",
    redo: "重做",
    find: "查找",
    replace: "替换",
    suggest: "智能提示",
    parameterHints: "参数提示",
    formatDocument: "格式化文档",
    formatSelection: "格式化选区",
    trimWhitespace: "清理行尾空白",
    toggleComment: "切换行注释",
    unsaved: "未保存",
    autosave: "自动保存",
    format: "格式化",
    emptyHint: "从左侧选择文件；可同时打开多个编辑标签。",
    unsupportedAction: "当前文件不支持此操作，或编辑器仍在载入。"
  },
  tw: {
    closeSaved: "儲存並關閉分頁",
    closeOthers: "關閉其他分頁",
    closeAll: "關閉全部分頁",
    undo: "復原",
    redo: "重做",
    find: "尋找",
    replace: "取代",
    suggest: "智慧提示",
    parameterHints: "參數提示",
    formatDocument: "格式化文件",
    formatSelection: "格式化選取範圍",
    trimWhitespace: "清理行尾空白",
    toggleComment: "切換行註解",
    unsaved: "未儲存",
    autosave: "自動儲存",
    format: "格式化",
    emptyHint: "從左側選擇檔案；可同時開啟多個編輯分頁。",
    unsupportedAction: "目前檔案不支援此操作，或編輯器仍在載入。"
  },
  en: {
    closeSaved: "Save and Close Tab",
    closeOthers: "Close Other Tabs",
    closeAll: "Close All Tabs",
    undo: "Undo",
    redo: "Redo",
    find: "Find",
    replace: "Replace",
    suggest: "Suggestions",
    parameterHints: "Parameter Hints",
    formatDocument: "Format Document",
    formatSelection: "Format Selection",
    trimWhitespace: "Trim Trailing Whitespace",
    toggleComment: "Toggle Line Comment",
    unsaved: "Unsaved",
    autosave: "Autosave",
    format: "Format",
    emptyHint: "Select a file on the left. You can open multiple editor tabs.",
    unsupportedAction: "This file does not support this action, or the editor is still loading."
  },
  jp: {
    closeSaved: "保存してタブを閉じる",
    closeOthers: "他のタブを閉じる",
    closeAll: "すべてのタブを閉じる",
    undo: "元に戻す",
    redo: "やり直す",
    find: "検索",
    replace: "置換",
    suggest: "入力候補",
    parameterHints: "パラメーターヒント",
    formatDocument: "ドキュメントの整形",
    formatSelection: "選択範囲の整形",
    trimWhitespace: "行末の空白を削除",
    toggleComment: "行コメントの切り替え",
    unsaved: "未保存",
    autosave: "自動保存",
    format: "整形",
    emptyHint: "左側からファイルを選択してください。複数の編集タブを開けます。",
    unsupportedAction: "このファイルでは操作できないか、エディターを読み込み中です。"
  }
};

export function workbenchText(language, key) {
  const locale = String(language || "zh").trim().toLowerCase().replaceAll("_", "-");
  let selected = "zh";
  if (locale === "tw" || /^zh-(?:tw|hk|mo|hant)(?:-|$)/.test(locale)) selected = "tw";
  else if (locale === "jp" || /^ja(?:-|$)/.test(locale)) selected = "jp";
  else if (/^en(?:-|$)/.test(locale)) selected = "en";
  return labels[selected][key] ?? labels.zh[key] ?? key;
}
