(function () {
  'use strict';

  var catalogs = {
    zh: {
      planner: '计划', allPlans: '全部计划', newPlan: '新建计划', editPlan: '编辑计划',
      title: '计划名称', date: '日期', startDate: '开始日期', endDate: '结束日期',
      startTime: '开始时间', endTime: '结束时间', duration: '时长', reminder: '提醒',
      note: '备注', optional: '可选', save: '保存计划', cancel: '取消', delete: '删除计划',
      close: '关闭', hideWidget: '隐藏计划组件', showWidget: '显示计划组件', settings: '计划设置',
      settingsHeading: '计划组件', showWidgetHelp: '控制当前工作空间的计划卡片，关闭后可在这里重新开启。',
      remindersEnabled: '计划提醒', remindersHelp: '隐藏桌面组件后仍可提醒；仅在 WebWindows 页面运行时检查。',
      sound: '提醒声音', soundHelp: '播放轻柔提示音，默认关闭；浏览器可能要求先操作页面。',
      localOnly: '计划保存在此浏览器', noEvents: '当天暂无安排', addPlan: '添加计划',
      nextEvent: '下一项', upcoming: '即将开始', inProgress: '进行中', ended: '已结束',
      inMinutes: '{minutes} 分钟后', atTime: '准时', minutesBefore: '提前 {minutes} 分钟',
      noReminder: '不提醒', timeZone: '时区', today: '今天', previous: '上一页', next: '下一页',
      chooseDate: '选择日期', chooseMonthYear: '选择年月', selectedDate: '已选 {date}', dragHandle: '拖动计划组件',
      deleteConfirm: '确定删除“{title}”及其尚未触发的提醒？', deleteTitle: '删除计划',
      invalidTitle: '请填写计划名称。', invalidRange: '结束时间必须晚于开始时间。',
      invalidTime: '这个当地时间不存在，请选择有效的日期与时间。',
      ambiguousTime: '这个当地时间会出现两次，请选择较早或较晚的一次。',
      earlierTime: '较早的一次', laterTime: '较晚的一次', savingFailed: '计划未能保存，请重试。',
      storageUnavailable: '无法读取或保存此浏览器中的计划数据，原有内容未被覆盖。',
      eventSaved: '计划已保存', eventDeleted: '计划已删除', reminderHeading: '计划提醒',
      snooze: '10 分钟后提醒', reminderDismissed: '已关闭本次提醒', reminderSnoozed: '将在 10 分钟后再次提醒',
      alreadyStarted: '已开始', moreEvents: '还有 {count} 项安排', off: '已关闭',
      settingsUnavailable: '计划服务尚未就绪，请稍后重试。',
      standaloneSettingsHelp: '请从 WebWindows 桌面打开设置，以控制计划组件。',
      originalTime: '原始时间：{time}', dayCount: '{count} 项安排',
      noticeLimits: '网页关闭后无法保证准时提醒；再次打开时会检查错过的安排。',
      enableSystemNotifications: '允许系统通知', notificationsDenied: '系统通知未获允许，可继续使用桌面内提醒。'
    },
    tw: {
      planner: '計畫', allPlans: '全部計畫', newPlan: '新增計畫', editPlan: '編輯計畫',
      title: '計畫名稱', date: '日期', startDate: '開始日期', endDate: '結束日期',
      startTime: '開始時間', endTime: '結束時間', duration: '時長', reminder: '提醒',
      note: '備註', optional: '選填', save: '儲存計畫', cancel: '取消', delete: '刪除計畫',
      close: '關閉', hideWidget: '隱藏計畫元件', showWidget: '顯示計畫元件', settings: '計畫設定',
      settingsHeading: '計畫元件', showWidgetHelp: '控制目前工作空間的計畫卡片，關閉後可在這裡重新開啟。',
      remindersEnabled: '計畫提醒', remindersHelp: '隱藏桌面元件後仍可提醒；僅在 WebWindows 頁面執行時檢查。',
      sound: '提醒音效', soundHelp: '播放輕柔提示音，預設關閉；瀏覽器可能要求先操作頁面。',
      localOnly: '計畫儲存在此瀏覽器', noEvents: '當天暫無安排', addPlan: '新增計畫',
      nextEvent: '下一項', upcoming: '即將開始', inProgress: '進行中', ended: '已結束',
      inMinutes: '{minutes} 分鐘後', atTime: '準時', minutesBefore: '提前 {minutes} 分鐘',
      noReminder: '不提醒', timeZone: '時區', today: '今天', previous: '上一頁', next: '下一頁',
      chooseDate: '選擇日期', chooseMonthYear: '選擇年月', selectedDate: '已選 {date}', dragHandle: '拖曳計畫元件',
      deleteConfirm: '確定刪除「{title}」及其尚未觸發的提醒？', deleteTitle: '刪除計畫',
      invalidTitle: '請填寫計畫名稱。', invalidRange: '結束時間必須晚於開始時間。',
      invalidTime: '這個當地時間不存在，請選擇有效的日期與時間。',
      ambiguousTime: '這個當地時間會出現兩次，請選擇較早或較晚的一次。',
      earlierTime: '較早的一次', laterTime: '較晚的一次', savingFailed: '無法儲存計畫，請重試。',
      storageUnavailable: '無法讀取或儲存此瀏覽器中的計畫資料，原有內容未被覆寫。',
      eventSaved: '計畫已儲存', eventDeleted: '計畫已刪除', reminderHeading: '計畫提醒',
      snooze: '10 分鐘後提醒', reminderDismissed: '已關閉本次提醒', reminderSnoozed: '將在 10 分鐘後再次提醒',
      alreadyStarted: '已開始', moreEvents: '還有 {count} 項安排', off: '已關閉',
      settingsUnavailable: '計畫服務尚未就緒，請稍後重試。',
      standaloneSettingsHelp: '請從 WebWindows 桌面開啟設定，以控制計畫元件。',
      originalTime: '原始時間：{time}', dayCount: '{count} 項安排',
      noticeLimits: '網頁關閉後無法保證準時提醒；再次開啟時會檢查錯過的安排。',
      enableSystemNotifications: '允許系統通知', notificationsDenied: '系統通知未獲允許，仍可使用桌面內提醒。'
    },
    en: {
      planner: 'Planner', allPlans: 'All events', newPlan: 'New event', editPlan: 'Edit event',
      title: 'Event name', date: 'Date', startDate: 'Start date', endDate: 'End date',
      startTime: 'Start time', endTime: 'End time', duration: 'Duration', reminder: 'Reminder',
      note: 'Notes', optional: 'Optional', save: 'Save event', cancel: 'Cancel', delete: 'Delete event',
      close: 'Close', hideWidget: 'Hide planner widget', showWidget: 'Show planner widget', settings: 'Planner settings',
      settingsHeading: 'Planner widget', showWidgetHelp: 'Show or hide the planner in this workspace. You can turn it back on here.',
      remindersEnabled: 'Event reminders', remindersHelp: 'Reminders can appear while the widget is hidden. Checks run while WebWindows is open.',
      sound: 'Reminder sound', soundHelp: 'Play a gentle tone. Off by default; your browser may require you to interact with the page first.',
      localOnly: 'Events are saved in this browser', noEvents: 'No events for this day', addPlan: 'Add event',
      nextEvent: 'Up next', upcoming: 'Upcoming', inProgress: 'In progress', ended: 'Ended',
      inMinutes: 'In {minutes} min', atTime: 'At the start time', minutesBefore: '{minutes} min before',
      noReminder: 'No reminder', timeZone: 'Time zone', today: 'Today', previous: 'Previous', next: 'Next',
      chooseDate: 'Choose date', chooseMonthYear: 'Choose month and year', selectedDate: 'Selected: {date}', dragHandle: 'Move planner widget',
      deleteConfirm: 'Delete “{title}” and its pending reminders?', deleteTitle: 'Delete event',
      invalidTitle: 'Enter an event name.', invalidRange: 'The end must be later than the start.',
      invalidTime: 'This local time does not exist. Choose a valid date and time.',
      ambiguousTime: 'This local time occurs twice. Choose the earlier or later occurrence.',
      earlierTime: 'Earlier occurrence', laterTime: 'Later occurrence', savingFailed: 'The event could not be saved. Please try again.',
      storageUnavailable: 'Events could not be read or saved in this browser. Existing data has not been overwritten.',
      eventSaved: 'Event saved', eventDeleted: 'Event deleted', reminderHeading: 'Event reminder',
      snooze: 'Remind in 10 min', reminderDismissed: 'This reminder has been dismissed', reminderSnoozed: 'You will be reminded again in 10 minutes',
      alreadyStarted: 'Already started', moreEvents: '{count} more events', off: 'Off',
      settingsUnavailable: 'The planner is not ready yet. Please try again shortly.',
      standaloneSettingsHelp: 'Open Settings from the WebWindows desktop to control the planner widget.',
      originalTime: 'Original time: {time}', dayCount: '{count} events',
      noticeLimits: 'On-time reminders are not guaranteed while the page is closed. Missed events are checked when you return.',
      enableSystemNotifications: 'Allow system notifications', notificationsDenied: 'System notifications are not allowed. In-desktop reminders are still available.'
    },
    jp: {
      planner: '予定', allPlans: 'すべての予定', newPlan: '予定を作成', editPlan: '予定を編集',
      title: '予定の名前', date: '日付', startDate: '開始日', endDate: '終了日',
      startTime: '開始時刻', endTime: '終了時刻', duration: '所要時間', reminder: '通知',
      note: 'メモ', optional: '任意', save: '予定を保存', cancel: 'キャンセル', delete: '予定を削除',
      close: '閉じる', hideWidget: '予定ウィジェットを非表示', showWidget: '予定ウィジェットを表示', settings: '予定の設定',
      settingsHeading: '予定ウィジェット', showWidgetHelp: '現在のワークスペースの予定カードを表示・非表示にします。ここから再表示できます。',
      remindersEnabled: '予定の通知', remindersHelp: 'ウィジェットを非表示にしても通知できます。WebWindows を開いている間に確認します。',
      sound: '通知音', soundHelp: '穏やかな通知音を再生します。初期設定はオフです。ブラウザーで事前の操作が必要な場合があります。',
      localOnly: '予定はこのブラウザーに保存されます', noEvents: 'この日の予定はありません', addPlan: '予定を追加',
      nextEvent: '次の予定', upcoming: 'まもなく開始', inProgress: '進行中', ended: '終了',
      inMinutes: '{minutes} 分後', atTime: '開始時刻', minutesBefore: '{minutes} 分前',
      noReminder: '通知なし', timeZone: 'タイムゾーン', today: '今日', previous: '前へ', next: '次へ',
      chooseDate: '日付を選択', chooseMonthYear: '年月を選択', selectedDate: '選択中：{date}', dragHandle: '予定ウィジェットを移動',
      deleteConfirm: '「{title}」と未配信の通知を削除しますか？', deleteTitle: '予定を削除',
      invalidTitle: '予定の名前を入力してください。', invalidRange: '終了は開始より後に設定してください。',
      invalidTime: 'この現地時刻は存在しません。有効な日付と時刻を選択してください。',
      ambiguousTime: 'この現地時刻は 2 回現れます。早い方か遅い方を選択してください。',
      earlierTime: '早い方の時刻', laterTime: '遅い方の時刻', savingFailed: '予定を保存できませんでした。もう一度お試しください。',
      storageUnavailable: 'このブラウザーの予定を読み込み・保存できません。既存のデータは上書きしていません。',
      eventSaved: '予定を保存しました', eventDeleted: '予定を削除しました', reminderHeading: '予定の通知',
      snooze: '10 分後に再通知', reminderDismissed: 'この通知を閉じました', reminderSnoozed: '10 分後にもう一度通知します',
      alreadyStarted: '開始済み', moreEvents: 'ほかに {count} 件の予定', off: 'オフ',
      settingsUnavailable: '予定機能の準備ができていません。しばらくしてからお試しください。',
      standaloneSettingsHelp: '予定ウィジェットを操作するには、WebWindows デスクトップから設定を開いてください。',
      originalTime: '元の時刻：{time}', dayCount: '{count} 件の予定',
      noticeLimits: 'ページを閉じている間の定刻通知は保証されません。再度開くと、見逃した予定を確認します。',
      enableSystemNotifications: 'システム通知を許可', notificationsDenied: 'システム通知は許可されていません。デスクトップ内の通知は引き続き利用できます。'
    }
  };
  var locales = { zh: 'zh-CN', tw: 'zh-TW', en: 'en-US', jp: 'ja-JP' };

  function desktop() {
    try { if (window.parent !== window && window.parent.location.origin === window.location.origin) return window.parent; } catch (_) {}
    return window;
  }
  function language() {
    var value;
    try { value = desktop().WebWindowsI18n && desktop().WebWindowsI18n.getLanguage(); } catch (_) {}
    try { if (!value && window.WebWindowsI18n) value = window.WebWindowsI18n.getLanguage(); } catch (_) {}
    try { if (!value) value = window.localStorage.getItem('lang'); } catch (_) {}
    return Object.prototype.hasOwnProperty.call(locales, value) ? value : 'zh';
  }
  function locale() { return locales[language()]; }
  function t(key, values) {
    var lang = language();
    var template = catalogs[lang][key];
    if (typeof template !== 'string') template = catalogs.en[key] || String(key);
    if (lang === 'en' && values && Number(values.count) === 1) {
      if (key === 'dayCount') template = '{count} event';
      if (key === 'moreEvents') template = '{count} more event';
    }
    return template.replace(/\{([a-zA-Z0-9_]+)\}/g, function (match, name) {
      if (!values || !Object.prototype.hasOwnProperty.call(values, name)) return match;
      var value = values[name];
      return typeof value === 'number' ? new Intl.NumberFormat(locale()).format(value) : String(value);
    });
  }
  function dateValue(key) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key));
    if (!match) return null;
    var date = new Date(0);
    date.setUTCFullYear(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    date.setUTCHours(12, 0, 0, 0);
    return date;
  }
  function formatDate(key, options) {
    var date = dateValue(key);
    if (!date) return String(key || '');
    var settings = { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' };
    if (!options || options.weekday !== false) settings.weekday = 'short';
    return new Intl.DateTimeFormat(locale(), settings).format(date);
  }
  function formatTime(iso, timeZone) {
    var date = iso instanceof Date ? iso : new Date(iso);
    if (!Number.isFinite(date.getTime())) return '';
    var hour12 = false;
    try { hour12 = desktop().localStorage.getItem('webwindows.taskbar.clock12') === '1'; } catch (_) {}
    var options = { hour: '2-digit', minute: '2-digit', hour12: hour12 };
    if (timeZone) options.timeZone = timeZone;
    return new Intl.DateTimeFormat(locale(), options).format(date);
  }
  function duration(value) {
    var minutes = Math.max(0, Math.round(Number(value) || 0));
    var days = Math.floor(minutes / 1440), hours = Math.floor((minutes % 1440) / 60), rest = minutes % 60;
    var lang = language(), units = lang === 'zh' ? ['天', '小时', '分钟'] : lang === 'tw' ? ['天', '小時', '分鐘'] : lang === 'jp' ? ['日', '時間', '分'] : ['d', 'hr', 'min'];
    var values = [days, hours, rest], parts = [];
    values.forEach(function (number, index) {
      if (number || (index === 2 && !parts.length)) parts.push(new Intl.NumberFormat(locale()).format(number) + (lang === 'en' ? ' ' : '') + units[index]);
    });
    return parts.join(' ');
  }
  function monthLabel(year, monthIndex) {
    var date = new Date(0);
    date.setUTCFullYear(Number(year), Number(monthIndex), 1);
    date.setUTCHours(12, 0, 0, 0);
    return new Intl.DateTimeFormat(locale(), { timeZone: 'UTC', year: 'numeric', month: 'long' }).format(date);
  }
  function weekdayLabels() {
    return Array.from({ length: 7 }, function (_, index) {
      return new Intl.DateTimeFormat(locale(), { timeZone: 'UTC', weekday: 'short' }).format(new Date(Date.UTC(2023, 0, 1 + index, 12)));
    });
  }

  window.WebWindows = window.WebWindows || {};
  window.WebWindows.PlannerI18n = Object.freeze({
    language: language, locale: locale, t: t, formatDate: formatDate, formatTime: formatTime,
    duration: duration, monthLabel: monthLabel, weekdayLabels: weekdayLabels,
    keys: Object.freeze(Object.keys(catalogs.zh))
  });
})();
