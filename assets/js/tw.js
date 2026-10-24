
// WebWindows language layer.  Pages start in simplified Chinese and translate
// their visible interface at runtime, which keeps existing window markup intact.
const languageCatalog = {
  tw: {
    "设置": "設定", "语言与区域": "語言與地區", "桌面壁纸": "桌面桌布", "显示设置": "顯示設定",
    "网络与连接": "網路與連線", "简体中文": "簡體中文", "繁體中文": "繁體中文", "网站建设": "網站建置",
    "云服务": "雲端服務", "云秘书": "雲端秘書", "软件开发": "軟體開發", "对日外包": "對日委外",
    "新闻中心": "新聞中心", "联系我们": "聯絡我們", "开始": "開始", "刷新": "重新整理",
    "关闭": "關閉", "最大化": "最大化", "最小化": "最小化", "邮件": "郵件", "认识我": "認識我", "问道": "問道",
    "天气组件": "天氣元件", "关闭天气组件": "關閉天氣元件", "控制当前工作空间天气卡片的显示；关闭后仍可在这里重新打开。": "控制目前工作空間天氣卡片的顯示；關閉後仍可在此重新開啟。"
  },
  en: {
    "设置": "Settings", "语言与区域": "Language & Region", "桌面壁纸": "Desktop Wallpaper", "显示设置": "Display",
    "网络与连接": "Network & Connectivity", "简体中文": "Simplified Chinese", "繁體中文": "Traditional Chinese", "网站建设": "Web Development",
    "云服务": "Cloud Services", "云秘书": "Cloud Assistant", "软件开发": "Software Development", "对日外包": "Japan Outsourcing",
    "新闻中心": "News", "联系我们": "Contact Us", "开始": "Start", "刷新": "Refresh", "关闭": "Close",
    "最大化": "Maximize", "最小化": "Minimize", "邮件": "Mail", "认识我": "About WebWindows", "问道": "Wendao",
    "显示语言": "Display Language", "地区设置": "Region", "界面缩放": "Interface Scale", "当前分辨率": "Resolution",
    "网络已连接": "Network connected", "网络已断开": "Network disconnected", "接入类型": "Connection type",
    "网络质量": "Network quality", "往返延迟": "Round-trip latency", "节省流量": "Data saver",
    "天气组件": "Weather widget", "关闭天气组件": "Close weather widget", "控制当前工作空间天气卡片的显示；关闭后仍可在这里重新打开。": "Show or hide the weather card in this workspace. You can turn it back on here."
  },
  jp: {
    "设置": "設定", "语言与区域": "言語と地域", "桌面壁纸": "デスクトップの壁紙", "显示设置": "表示設定",
    "网络与连接": "ネットワークと接続", "简体中文": "簡体中国語", "繁體中文": "繁体中国語", "网站建设": "Web 開発",
    "云服务": "クラウドサービス", "云秘书": "クラウド秘書", "软件开发": "ソフトウェア開発", "对日外包": "日本向けアウトソーシング",
    "新闻中心": "ニュース", "联系我们": "お問い合わせ", "开始": "開始", "刷新": "更新", "关闭": "閉じる",
    "最大化": "最大化", "最小化": "最小化", "邮件": "メール", "认识我": "WebWindows について", "问道": "問道",
    "显示语言": "表示言語", "地区设置": "地域", "界面缩放": "表示倍率", "当前分辨率": "解像度",
    "网络已连接": "ネットワーク接続済み", "网络已断开": "ネットワーク切断",
    "接入类型": "接続種類", "网络质量": "ネットワーク品質", "往返延迟": "往復遅延", "节省流量": "データセーバー",
    "天气组件": "天気ウィジェット", "关闭天气组件": "天気ウィジェットを閉じる", "控制当前工作空间天气卡片的显示；关闭后仍可在这里重新打开。": "このワークスペースの天気カードを表示します。オフにしても、ここから再びオンにできます。"
  }
};

// 共通桌面、设置、云资料与编辑器词汇。动态创建的窗口也通过同一目录翻译，
// 避免各功能分别维护语言状态而出现一半中文、一半目标语言。
Object.assign(languageCatalog.en, {
  "功能管理": "Features", "使用向导": "User Guide", "中国大陆（北京时间）": "Mainland China (Beijing Time)",
  "日本（日本标准时间）": "Japan (Japan Standard Time)", "台湾（台北时间）": "Taiwan (Taipei Time)",
  "地区会同步更新任务栏时钟、日期和日历节假日区域。": "The region controls the taskbar clock, date, calendar, and holidays.",
  "正在检查网络…": "Checking network…", "接入方式": "Access type", "移动网络代际": "Mobile network generation",
  "连接质量": "Connection quality", "正在检测": "Detecting", "未检测到": "Not detected", "未知": "Unknown",
  "设备类型": "Device type", "本机使用者": "Current user", "全部": "All", "我的功能": "My features",
  "可添加功能": "Available features", "系统功能": "System features", "打开使用向导": "Open User Guide",
  "查找使用方法与问题解答": "Find instructions and troubleshooting", "移除功能": "Remove feature",
  "确认移除": "Confirm removal", "取消": "Cancel", "保存": "Save", "登录": "Sign in", "注销": "Sign out",
  "未登录": "Not signed in", "线下用户": "Offline user", "使用者": "User", "锁定": "Lock", "重新启动": "Restart",
  "云资料": "Cloud Files", "功能中心": "Feature Center", "系统信息": "System Information", "讯筒": "DeskTalk",
  "推荐": "Discover", "好友": "Friends", "小讯": "Messages", "讯筒管理": "DeskTalk Center",
  "打开邮筒": "Open mailbox", "邮送记录": "Sent mail", "写信": "Compose", "讯址设置": "Address settings",
  "废纸篓": "Trash", "发送": "Send", "返回列表": "Back to list", "只看在线": "Online only",
  "加好友": "Add friend", "离线": "Offline", "设置你的昵称": "Set your nickname", "换颜色": "Change color",
  "认识我 · WebWindows": "About WebWindows", "我是谁": "Who I am", "我能做什么": "What I can do",
  "云桌面": "Cloud Desktop", "理念": "Vision", "我们公司": "Our company", "继续了解": "Learn more",
  "多窗口系统": "Multi-window system", "云端同步": "Cloud sync", "声音": "Sound",
  "文件": "File", "从云资料打开": "Open from Cloud Files", "另存到云资料": "Save As to Cloud Files",
  "另存 XLSX 到云资料": "Save XLSX to Cloud Files", "另存 DOCX 到云资料": "Save DOCX to Cloud Files",
  "保存副本到云资料": "Save a copy to Cloud Files", "保存原文件副本到云资料": "Save original copy to Cloud Files",
  "撤销": "Undo", "重做": "Redo", "只读": "Read-only", "编辑": "Edit", "阅读": "Read",
  "打印": "Print", "就绪": "Ready", "新建空白文档": "New blank document", "新工作表": "New worksheet",
  "上一页": "Previous", "下一页": "Next", "全屏放映": "Full-screen slideshow", "只读预览": "Read-only preview",
  "正在打开文档…": "Opening document…", "正在解析演示文稿…": "Parsing presentation…", "编辑模式": "Edit mode",
  "兼容预览模式": "Compatibility preview", "缩放": "Restore", "已打开的窗口": "Open windows"
});
Object.assign(languageCatalog.en, {
  "DeskTalk 面板（打开/收起）": "DeskTalk panel (open/collapse)", "声音大小控制": "Volume control",
  "点击修改昵称": "Click to change nickname", "不打扰（仅徽标）": "Do not disturb (badges only)", "不打扰": "Do not disturb",
  "面板导航": "Panel navigation", "收件：": "Inbox:", "已发送：": "Sent:", "废纸篓：": "Trash:", "封": "messages",
  "邮件保存在本机浏览器中。云端邮送会在同步服务接入后启用。": "Mail is stored in this browser. Cloud delivery will be enabled when the sync service is connected.",
  "搜索 WebWindows 用户…": "Search WebWindows users…", "定位中...": "Locating…", "天气图标": "Weather icon", "快晴": "Clear",
  "你好，我是 WebWindows": "Hello, I am WebWindows", "立志成为中国第一个真正的桌面操作系统": "Built to become China's first true desktop operating system",
  "成都亚原软件有限公司 出品": "By Chengdu Aryan Software Co., Ltd.", "这是 WebWindows 的核心能力": "This is a core WebWindows capability",
  "你可以与系统交互、获取信息，甚至作为助手使用": "Interact with the system, get information, and use it as an assistant",
  "你的桌面不会消失": "Your desktop stays with you", "所有状态都会被保存": "Your state is preserved",
  "你可以在任何设备继续使用": "Continue on any device"
});
Object.assign(languageCatalog.en, {
  "DeskTalk 侧面板": "DeskTalk side panel", "访客-": "Guest-", "加载中...": "Loading...", "休眠": "Sleep",
  "全部功能": "All features", "电源": "Power", "自动排列图标": "Auto arrange icons", "个性化": "Personalize",
  "邮筒内容": "Mailbox", "WebWindows 桌讯": "WebWindows DeskTalk", "欢迎使用讯筒": "Welcome to DeskTalk",
  "还没有邮送记录。": "No sent mail yet.", "废纸篓是空的。": "Trash is empty.", "QQ 邮箱": "QQ Mail",
  "添加讯址": "Add address", "讯址中心": "Address Center", "有什么想对我说：": "Message:",
  "关闭推荐列表": "Close recommendations", "不被推荐（隐藏我的账号）": "Do not recommend me (hide my account)",
  "管理用于收发邮件的讯址。连接凭据将由讯址中心安全保存，不会保存在浏览器中。": "Manage addresses used to send and receive mail. Credentials are stored securely by Address Center, not in the browser.",
  "尚未添加讯址。添加后可设为默认发件讯址。": "No address has been added. You can set one as the default sender after adding it.",
  "讯址中心尚未部署或不可访问；请先完成 MailKit 部署。": "Address Center is unavailable. Complete the MailKit deployment first.",
  "可在“设置”里随时修改；是否被推荐由“隐私偏好”决定。": "Change this anytime in Settings; recommendations follow your privacy preference.",
  "像电脑一样打开和管理多个窗口": "Open and manage multiple windows like a computer",
  "自动保存状态，换设备继续使用": "Save state automatically and continue on another device",
  "内置交互与信息辅助能力": "Built-in interaction and information assistance",
  "WebWindows 的出发点，并不是做一个普通的网页应用": "WebWindows was not created as an ordinary web app",
  "在不同设备、不同系统之间，软件始终是割裂的": "Software remains fragmented across devices and operating systems",
  "但 Web，是少数可以跨越一切设备的共同标准": "The Web is one of the few standards shared by every device",
  "无论硬件如何变化": "No matter how hardware changes", "无论系统如何演进": "No matter how systems evolve",
  "浏览器始终存在": "The browser remains", "WebWindows 正是基于这一点诞生的": "WebWindows was born from this idea",
  "它尝试把“桌面”带到 Web 上": "It brings the desktop to the Web",
  "让任何设备，都可以拥有统一的使用环境": "It gives every device a consistent environment",
  "同时，我们也希望在既有标准之外": "We also look beyond existing conventions",
  "探索一种属于自己的系统形态": "to explore a system form of our own",
  "这不是一个工具，而是一种新的操作方式": "This is not merely a tool, but a new way of working",
  "WebWindows 由成都亚原软件有限公司持续开发。": "WebWindows is continuously developed by Chengdu Aryan Software Co., Ltd.",
  "我们关注 Web 应用、云端工作空间与跨设备使用体验。": "We focus on web apps, cloud workspaces, and cross-device experiences."
});
Object.assign(languageCatalog.en, {
  "家庭宽带直连（有线）": "Direct home broadband (Ethernet)", "Wi‑Fi 无线网络": "Wi‑Fi",
  "手机移动网络": "Mobile network", "未连接网络": "No network", "接入方式未识别": "Access type not identified",
  "不可用": "Unavailable", "很慢": "Very slow", "较慢": "Slow", "一般": "Average", "良好": "Good", "约": "about",
  "移动数据（代际未知）": "Mobile data (generation unknown)", "手机或平板": "Phone or tablet", "电脑": "Computer",
  "开启": "On", "请检查设备或浏览器的网络连接。": "Check the device or browser network connection.",
  "已联网，但当前浏览器没有返回直连、Wi‑Fi 或移动网络类型。": "Online, but the browser did not report Ethernet, Wi‑Fi, or mobile network type."
});

Object.assign(languageCatalog.jp, {
  "功能管理": "機能管理", "使用向导": "利用ガイド", "中国大陆（北京时间）": "中国本土（北京時間）",
  "日本（日本标准时间）": "日本（日本標準時）", "台湾（台北时间）": "台湾（台北時間）",
  "地区会同步更新任务栏时钟、日期和日历节假日区域。": "地域はタスクバーの時刻、日付、カレンダー、祝日に反映されます。",
  "正在检查网络…": "ネットワークを確認中…", "接入方式": "接続方式", "移动网络代际": "モバイル通信世代",
  "连接质量": "接続品質", "正在检测": "検出中", "未检测到": "未検出", "未知": "不明",
  "设备类型": "デバイス種類", "本机使用者": "現在のユーザー", "全部": "すべて", "我的功能": "マイ機能",
  "可添加功能": "追加可能な機能", "系统功能": "システム機能", "打开使用向导": "利用ガイドを開く",
  "查找使用方法与问题解答": "使い方とトラブル解決を確認", "移除功能": "機能を削除",
  "确认移除": "削除を確認", "取消": "キャンセル", "保存": "保存する", "登录": "ログイン", "注销": "ログアウト",
  "未登录": "未ログイン", "线下用户": "オフラインユーザー", "使用者": "ユーザー", "锁定": "ロック", "重新启动": "再起動",
  "云资料": "クラウド資料", "功能中心": "機能センター", "系统信息": "システム情報", "讯筒": "DeskTalk",
  "推荐": "おすすめ", "好友": "友達", "小讯": "メッセージ", "讯筒管理": "DeskTalk 管理",
  "打开邮筒": "メールボックスを開く", "邮送记录": "送信履歴", "写信": "メール作成", "讯址设置": "アドレス設定",
  "废纸篓": "ごみ箱", "发送": "送信", "返回列表": "一覧へ戻る", "只看在线": "オンラインのみ",
  "加好友": "友達を追加", "离线": "オフライン", "设置你的昵称": "ニックネームを設定", "换颜色": "色を変更",
  "认识我 · WebWindows": "WebWindows について", "我是谁": "私について", "我能做什么": "できること",
  "云桌面": "クラウドデスクトップ", "理念": "理念", "我们公司": "会社情報", "继续了解": "詳しく見る",
  "多窗口系统": "マルチウィンドウ", "云端同步": "クラウド同期", "声音": "サウンド",
  "文件": "ファイル", "从云资料打开": "クラウド資料から開く", "另存到云资料": "クラウド資料に名前を付けて保存",
  "另存 XLSX 到云资料": "XLSX をクラウド資料に保存", "另存 DOCX 到云资料": "DOCX をクラウド資料に保存",
  "保存副本到云资料": "コピーをクラウド資料に保存", "保存原文件副本到云资料": "元ファイルのコピーをクラウド資料に保存",
  "撤销": "元に戻す", "重做": "やり直す", "只读": "読み取り専用", "编辑": "編集", "阅读": "閲覧",
  "打印": "印刷", "就绪": "準備完了", "新建空白文档": "空白文書を新規作成", "新工作表": "新しいワークシート",
  "上一页": "前へ", "下一页": "次へ", "全屏放映": "全画面スライドショー", "只读预览": "読み取り専用プレビュー",
  "正在打开文档…": "文書を開いています…", "正在解析演示文稿…": "プレゼンテーションを解析中…", "编辑模式": "編集モード",
  "兼容预览模式": "互換プレビューモード", "缩放": "元のサイズ", "已打开的窗口": "開いているウィンドウ"
});
Object.assign(languageCatalog.jp, {
  "DeskTalk 面板（打开/收起）": "DeskTalk パネル（開く／閉じる）", "声音大小控制": "音量調整",
  "点击修改昵称": "クリックしてニックネームを変更", "不打扰（仅徽标）": "通知を抑制（バッジのみ）", "不打扰": "通知を抑制",
  "面板导航": "パネルナビゲーション", "收件：": "受信：", "已发送：": "送信済み：", "废纸篓：": "ごみ箱：", "封": "件",
  "邮件保存在本机浏览器中。云端邮送会在同步服务接入后启用。": "メールはこのブラウザーに保存されます。同期サービス接続後にクラウド送信が有効になります。",
  "搜索 WebWindows 用户…": "WebWindows ユーザーを検索…", "定位中...": "位置情報を取得中...", "天气图标": "天気アイコン", "快晴": "快晴",
  "你好，我是 WebWindows": "こんにちは、WebWindows です", "立志成为中国第一个真正的桌面操作系统": "中国初の真のデスクトップ OS を目指しています",
  "成都亚原软件有限公司 出品": "成都亜原ソフトウェア有限公司", "这是 WebWindows 的核心能力": "WebWindows の中核機能です",
  "你可以与系统交互、获取信息，甚至作为助手使用": "システムと対話し、情報取得やアシスタントとして利用できます",
  "你的桌面不会消失": "デスクトップは失われません", "所有状态都会被保存": "すべての状態が保存されます",
  "你可以在任何设备继续使用": "どのデバイスからでも続けられます"
});
Object.assign(languageCatalog.jp, {
  "DeskTalk 侧面板": "DeskTalk サイドパネル", "访客-": "ゲスト-", "加载中...": "読み込み中...", "休眠": "スリープ",
  "全部功能": "すべての機能", "电源": "電源", "自动排列图标": "アイコンの自動整列", "个性化": "個人設定",
  "邮筒内容": "メールボックス", "WebWindows 桌讯": "WebWindows DeskTalk", "欢迎使用讯筒": "DeskTalk へようこそ",
  "还没有邮送记录。": "送信履歴はありません。", "废纸篓是空的。": "ごみ箱は空です。", "QQ 邮箱": "QQ メール",
  "添加讯址": "アドレスを追加", "讯址中心": "アドレスセンター", "有什么想对我说：": "メッセージ：",
  "关闭推荐列表": "おすすめ一覧を閉じる", "不被推荐（隐藏我的账号）": "おすすめに表示しない（アカウントを非表示）",
  "管理用于收发邮件的讯址。连接凭据将由讯址中心安全保存，不会保存在浏览器中。": "メール送受信用アドレスを管理します。認証情報はブラウザーではなくアドレスセンターに安全に保存されます。",
  "尚未添加讯址。添加后可设为默认发件讯址。": "アドレスは未登録です。追加後、既定の送信元に設定できます。",
  "讯址中心尚未部署或不可访问；请先完成 MailKit 部署。": "アドレスセンターを利用できません。先に MailKit を配置してください。",
  "可在“设置”里随时修改；是否被推荐由“隐私偏好”决定。": "設定からいつでも変更できます。おすすめ表示はプライバシー設定に従います。",
  "像电脑一样打开和管理多个窗口": "パソコンのように複数ウィンドウを開いて管理",
  "自动保存状态，换设备继续使用": "状態を自動保存し、別のデバイスで継続",
  "内置交互与信息辅助能力": "対話と情報支援機能を内蔵",
  "WebWindows 的出发点，并不是做一个普通的网页应用": "WebWindows は一般的な Web アプリを目指したものではありません",
  "在不同设备、不同系统之间，软件始终是割裂的": "ソフトウェアはデバイスや OS ごとに分断されています",
  "但 Web，是少数可以跨越一切设备的共同标准": "Web はあらゆるデバイスを横断できる数少ない共通規格です",
  "无论硬件如何变化": "ハードウェアが変わっても", "无论系统如何演进": "システムが進化しても",
  "浏览器始终存在": "ブラウザーは存在し続けます", "WebWindows 正是基于这一点诞生的": "WebWindows はこの考えから生まれました",
  "它尝试把“桌面”带到 Web 上": "デスクトップを Web に持ち込み",
  "让任何设备，都可以拥有统一的使用环境": "どのデバイスにも統一された利用環境を提供します",
  "同时，我们也希望在既有标准之外": "既存の枠組みを超えて",
  "探索一种属于自己的系统形态": "独自のシステム形態を探求します",
  "这不是一个工具，而是一种新的操作方式": "単なるツールではなく、新しい操作方法です",
  "WebWindows 由成都亚原软件有限公司持续开发。": "WebWindows は成都亜原ソフトウェア有限公司が継続開発しています。",
  "我们关注 Web 应用、云端工作空间与跨设备使用体验。": "Web アプリ、クラウドワークスペース、クロスデバイス体験に取り組んでいます。"
});
Object.assign(languageCatalog.jp, {
  "家庭宽带直连（有线）": "家庭用ブロードバンド直結（有線）", "Wi‑Fi 无线网络": "Wi‑Fi",
  "手机移动网络": "モバイルネットワーク", "未连接网络": "ネットワーク未接続", "接入方式未识别": "接続方式を識別できません",
  "不可用": "利用不可", "很慢": "非常に遅い", "较慢": "遅い", "一般": "標準", "良好": "良好", "约": "約",
  "移动数据（代际未知）": "モバイルデータ（世代不明）", "手机或平板": "スマートフォンまたはタブレット", "电脑": "パソコン",
  "开启": "オン", "请检查设备或浏览器的网络连接。": "デバイスまたはブラウザーのネットワーク接続を確認してください。",
  "已联网，但当前浏览器没有返回直连、Wi‑Fi 或移动网络类型。": "接続済みですが、ブラウザーから有線、Wi‑Fi、モバイルの種類が返されていません。"
});

// 设备操作专题：保持菜单和会话遮罩为完整句翻译，避免长句被旧词条局部替换。
Object.assign(languageCatalog.tw, {
  "WebWindows 会话与设备操作": "WebWindows 工作階段與裝置操作",
  "锁定 WebWindows": "鎖定 WebWindows",
  "休眠 WebWindows 会话": "讓 WebWindows 工作階段休眠",
  "关闭 WebWindows 会话": "關閉 WebWindows 工作階段",
  "重新启动 WebWindows": "重新啟動 WebWindows",
  "WebWindows 会话已关闭": "WebWindows 工作階段已關閉",
  "宿主设备仍在运行。你可以随时返回当前 WebWindows 会话。": "主機裝置仍在運作。你可以隨時返回目前的 WebWindows 工作階段。",
  "返回 WebWindows": "返回 WebWindows",
  "WebWindows 会话已休眠": "WebWindows 工作階段已休眠",
  "这只会遮住当前 WebWindows 会话，不会让宿主设备进入睡眠。": "這只會遮住目前的 WebWindows 工作階段，不會讓主機裝置進入睡眠。",
  "唤醒 WebWindows": "喚醒 WebWindows",
  "WebWindows 已锁定": "WebWindows 已鎖定",
  "这是会话级隐私遮罩，并非宿主设备锁屏；继续时无需设备密码。": "這是工作階段層級的隱私遮罩，並非主機裝置鎖定畫面；繼續時不需要裝置密碼。",
  "继续使用": "繼續使用",
  "关闭设备": "關閉裝置",
  "重新启动设备": "重新啟動裝置",
  "设备休眠": "裝置休眠",
  "锁定设备": "鎖定裝置"
});

Object.assign(languageCatalog.en, {
  "WebWindows 会话与设备操作": "WebWindows session and device operations",
  "锁定 WebWindows": "Lock WebWindows",
  "休眠 WebWindows 会话": "Sleep WebWindows session",
  "关闭 WebWindows 会话": "Close WebWindows session",
  "重新启动 WebWindows": "Restart WebWindows",
  "WebWindows 会话已关闭": "WebWindows session closed",
  "宿主设备仍在运行。你可以随时返回当前 WebWindows 会话。": "The host device is still running. You can return to this WebWindows session at any time.",
  "返回 WebWindows": "Return to WebWindows",
  "WebWindows 会话已休眠": "WebWindows session sleeping",
  "这只会遮住当前 WebWindows 会话，不会让宿主设备进入睡眠。": "This only hides the current WebWindows session. It does not put the host device to sleep.",
  "唤醒 WebWindows": "Wake WebWindows",
  "WebWindows 已锁定": "WebWindows locked",
  "这是会话级隐私遮罩，并非宿主设备锁屏；继续时无需设备密码。": "This is a session privacy cover, not the host device lock screen. No device password is required to continue.",
  "继续使用": "Continue",
  "关闭设备": "Shut down device",
  "重新启动设备": "Restart device",
  "设备休眠": "Sleep device",
  "锁定设备": "Lock device"
});

Object.assign(languageCatalog.jp, {
  "WebWindows 会话与设备操作": "WebWindows セッションとデバイス操作",
  "锁定 WebWindows": "WebWindows をロック",
  "休眠 WebWindows 会话": "WebWindows セッションをスリープ",
  "关闭 WebWindows 会话": "WebWindows セッションを閉じる",
  "重新启动 WebWindows": "WebWindows を再起動",
  "WebWindows 会话已关闭": "WebWindows セッションを閉じました",
  "宿主设备仍在运行。你可以随时返回当前 WebWindows 会话。": "ホストデバイスは動作中です。いつでも現在の WebWindows セッションに戻れます。",
  "返回 WebWindows": "WebWindows に戻る",
  "WebWindows 会话已休眠": "WebWindows セッションはスリープ中です",
  "这只会遮住当前 WebWindows 会话，不会让宿主设备进入睡眠。": "現在の WebWindows セッションを隠すだけで、ホストデバイスはスリープしません。",
  "唤醒 WebWindows": "WebWindows を再開",
  "WebWindows 已锁定": "WebWindows はロックされています",
  "这是会话级隐私遮罩，并非宿主设备锁屏；继续时无需设备密码。": "これはセッション用のプライバシー画面であり、ホストデバイスのロック画面ではありません。続行にデバイスのパスワードは不要です。",
  "继续使用": "使用を続ける",
  "关闭设备": "デバイスをシャットダウン",
  "重新启动设备": "デバイスを再起動",
  "设备休眠": "デバイスをスリープ",
  "锁定设备": "デバイスをロック"
});

// 设备体验专题：状态文本由脚本动态生成，仍统一走同一语言目录。
Object.assign(languageCatalog.tw, {
  "电池状态": "電池狀態", "电池已断开": "電池已斷開", "电量未知": "電量未知",
  "正在充电": "正在充電", "使用电池": "使用電池", "任务视图": "工作檢視", "窗口": "視窗",
  "窗口内容暂不可用。": "暫時無法取得視窗內容。",
  "跨域窗口内容受浏览器保护，无法生成内容缩略。": "跨來源視窗內容受瀏覽器保護，無法產生內容預覽。",
  "窗口已打开，暂无可读取的文字内容。": "視窗已開啟，目前沒有可讀取的文字內容。",
  "窗口已打开，请打开窗口查看内容。": "視窗已開啟，請開啟視窗查看內容。",
  "WebWindows 页面音量": "WebWindows 頁面音量", "亮度": "亮度",
  "调节 WebWindows 页面中的音视频音量，不代表系统硬件音量。": "調整 WebWindows 頁面中的影音音量，不代表系統硬體音量。",
  "调节 WebWindows 页面中的同源音视频音量，不代表系统硬件音量；跨域内容可能不受控制。": "調整 WebWindows 頁面中的同來源影音音量，不代表系統硬體音量；跨來源內容可能無法控制。",
  "由受信任外壳调节设备媒体音量；WebWindows 页面音视频也会同步。": "由受信任外殼調整裝置媒體音量；WebWindows 頁面影音也會同步。",
  "调节 WebWindows 页面视觉亮度，不代表屏幕背光。": "調整 WebWindows 頁面視覺亮度，不代表螢幕背光。",
  "由受信任外壳调节设备屏幕亮度。": "由受信任外殼調整裝置螢幕亮度。",
  "下载速度测试": "下載速度測試", "开始测速": "開始測速", "尚未开始": "尚未開始",
  "仅在你点击开始后下载测试数据，单次最多约 2 MB。移动网络可能产生流量费用。": "只有在你點擊開始後才下載測試資料，每次最多約 2 MB。行動網路可能產生流量費用。",
  "当前离线，无法开始测速。": "目前離線，無法開始測速。",
  "测试中：正在下载最多约 2 MB 测试数据……": "測試中：正在下載最多約 2 MB 的測試資料……",
  "完成：下载": "完成：下載", " MB，用时 ": " MB，用時 ", "用时": "用時", "秒。结果仅代表当前设备到 WebWindows 站点的下载速度。": "秒。結果只代表目前裝置到 WebWindows 網站的下載速度。",
  "测速已取消，已停止继续下载。": "測速已取消，已停止繼續下載。", "测速失败：": "測速失敗：", "网络请求失败": "網路請求失敗"
});

Object.assign(languageCatalog.tw, {
  "功能管理": "功能管理", "使用向导": "使用指南", "中国大陆（北京时间）": "中國大陸（北京時間）",
  "日本（日本标准时间）": "日本（日本標準時間）", "台湾（台北时间）": "台灣（台北時間）",
  "地区会同步更新任务栏时钟、日期和日历节假日区域。": "地區會同步更新工作列時鐘、日期和行事曆節假日區域。",
  "显示语言": "顯示語言", "地区设置": "地區設定", "界面缩放": "介面縮放", "当前分辨率": "目前解析度", "设备像素比": "裝置像素比",
  "用户名": "使用者名稱", "密码": "密碼", "登录": "登入", "注销": "登出", "未登录": "未登入",
  "本机使用者": "本機使用者", "线下用户": "離線使用者", "使用者": "使用者", "取消": "取消操作", "保存": "儲存",
  "云资料": "雲端資料", "功能中心": "功能中心", "开发者中心": "開發者中心", "系统信息": "系統資訊",
  "从云资料打开": "從雲端資料開啟", "另存到云资料": "另存到雲端資料", "正在保存": "正在儲存",
  "保存失败": "儲存失敗", "未保存": "尚未儲存", "关闭": "關閉", "最小化": "最小化", "最大化": "最大化",
  "我的功能": "我的功能", "可添加功能": "可新增功能", "系统功能": "系統功能", "全部功能": "所有功能",
  "添加": "新增", "移除": "移除", "确认移除": "確認移除", "打开": "開啟", "刷新": "重新整理",
  "正在检查网络…": "正在檢查網路…", "接入方式": "連線方式", "移动网络代际": "行動網路世代",
  "连接质量": "連線品質", "正在检测": "正在偵測", "未检测到": "未偵測到", "未知": "未知",
  "设备类型": "裝置類型", "网络已连接": "網路已連線", "网络已断开": "網路已斷線",
  "文件": "檔案", "撤销": "復原", "重做": "重做", "只读": "唯讀", "编辑": "編輯", "阅读": "閱讀",
  "打印": "列印", "就绪": "就緒", "新建空白文档": "新增空白文件", "新工作表": "新增工作表",
  "上一页": "上一頁", "下一页": "下一頁", "全屏放映": "全螢幕放映", "只读预览": "唯讀預覽",
  "正在打开文档…": "正在開啟文件…", "正在解析演示文稿…": "正在解析簡報…", "编辑模式": "編輯模式",
  "兼容预览模式": "相容預覽模式", "已打开的窗口": "已開啟的視窗", "系统组件": "系統元件",
  "同步中": "同步中", "已同步": "已同步", "离线待同步": "離線待同步", "等待重试": "等待重試", "仅本机": "僅本機"
});

Object.assign(languageCatalog.en, {
  "用户名": "Username", "密码": "Password", "开发者中心": "Developer Center", "设备像素比": "device pixel ratio",
  "正在保存": "Saving", "保存失败": "Save failed", "未保存": "Unsaved",
  "电池状态": "Battery status", "电池已断开": "Battery disconnected", "电量未知": "Battery level unknown",
  "正在充电": "Charging", "使用电池": "On battery", "任务视图": "Task view", "窗口": "Window",
  "窗口内容暂不可用。": "Window content is temporarily unavailable.",
  "跨域窗口内容受浏览器保护，无法生成内容缩略。": "Cross-origin window content is protected by the browser, so no content preview is available.",
  "窗口已打开，暂无可读取的文字内容。": "The window is open but has no readable text content.",
  "窗口已打开，请打开窗口查看内容。": "The window is open. Open it to view its content.",
  "WebWindows 页面音量": "WebWindows page volume", "亮度": "Brightness",
  "调节 WebWindows 页面中的音视频音量，不代表系统硬件音量。": "Adjusts audio and video in WebWindows pages, not system hardware volume.",
  "调节 WebWindows 页面中的同源音视频音量，不代表系统硬件音量；跨域内容可能不受控制。": "Adjusts same-origin audio and video in WebWindows pages, not system hardware volume. Cross-origin content may not be controllable.",
  "由受信任外壳调节设备媒体音量；WebWindows 页面音视频也会同步。": "A trusted shell adjusts device media volume; WebWindows page media is synchronized.",
  "调节 WebWindows 页面视觉亮度，不代表屏幕背光。": "Adjusts WebWindows visual brightness, not display backlight.",
  "由受信任外壳调节设备屏幕亮度。": "A trusted shell adjusts device screen brightness.",
  "下载速度测试": "Download speed test", "开始测速": "Start test", "尚未开始": "Not started",
  "仅在你点击开始后下载测试数据，单次最多约 2 MB。移动网络可能产生流量费用。": "Test data is downloaded only after you click Start, up to about 2 MB per test. Mobile data charges may apply.",
  "当前离线，无法开始测速。": "You are offline, so the speed test cannot start.",
  "测试中：正在下载最多约 2 MB 测试数据……": "Testing: downloading up to about 2 MB of test data…",
  "完成：下载": "Complete: downloaded", " MB，用时 ": " MB in ", "用时": "in", "秒。结果仅代表当前设备到 WebWindows 站点的下载速度。": "seconds. The result represents only this device's download speed from the WebWindows site.",
  "测速已取消，已停止继续下载。": "Speed test canceled. The download has stopped.", "测速失败：": "Speed test failed: ", "网络请求失败": "Network request failed"
});

Object.assign(languageCatalog.jp, {
  "用户名": "ユーザー名", "密码": "パスワード", "开发者中心": "開発者センター", "设备像素比": "デバイスピクセル比",
  "正在保存": "保存中", "保存失败": "保存に失敗しました", "未保存": "未保存",
  "电池状态": "バッテリー状態", "电池已断开": "バッテリーが切断されています", "电量未知": "バッテリー残量不明",
  "正在充电": "充電中", "使用电池": "バッテリー使用中", "任务视图": "タスクビュー", "窗口": "ウィンドウ",
  "窗口内容暂不可用。": "ウィンドウの内容は現在利用できません。",
  "跨域窗口内容受浏览器保护，无法生成内容缩略。": "別オリジンのウィンドウ内容はブラウザーで保護されているため、内容プレビューを生成できません。",
  "窗口已打开，暂无可读取的文字内容。": "ウィンドウは開いていますが、読み取れるテキストはありません。",
  "窗口已打开，请打开窗口查看内容。": "ウィンドウは開いています。内容を確認するにはウィンドウを開いてください。",
  "WebWindows 页面音量": "WebWindows ページ音量", "亮度": "明るさ",
  "调节 WebWindows 页面中的音视频音量，不代表系统硬件音量。": "WebWindows ページ内の音声と動画の音量を調整します。システムのハードウェア音量ではありません。",
  "调节 WebWindows 页面中的同源音视频音量，不代表系统硬件音量；跨域内容可能不受控制。": "WebWindows ページ内の同一オリジンの音声と動画を調整します。システム音量ではなく、別オリジンの内容は制御できない場合があります。",
  "由受信任外壳调节设备媒体音量；WebWindows 页面音视频也会同步。": "信頼済みシェルがデバイスのメディア音量を調整し、WebWindows ページ内の音声と動画も同期します。",
  "调节 WebWindows 页面视觉亮度，不代表屏幕背光。": "WebWindows ページの見た目の明るさを調整します。画面バックライトではありません。",
  "由受信任外壳调节设备屏幕亮度。": "信頼済みシェルがデバイス画面の明るさを調整します。",
  "下载速度测试": "ダウンロード速度テスト", "开始测速": "テスト開始", "尚未开始": "未開始",
  "仅在你点击开始后下载测试数据，单次最多约 2 MB。移动网络可能产生流量费用。": "開始をクリックした場合のみ、1 回最大約 2 MB のテストデータをダウンロードします。モバイル通信料が発生する場合があります。",
  "当前离线，无法开始测速。": "オフラインのため速度テストを開始できません。",
  "测试中：正在下载最多约 2 MB 测试数据……": "テスト中：最大約 2 MB のテストデータをダウンロードしています…",
  "完成：下载": "完了：ダウンロード", " MB，用时 ": " MB、所要時間 ", "用时": "所要時間", "秒。结果仅代表当前设备到 WebWindows 站点的下载速度。": "秒。この結果は現在のデバイスから WebWindows サイトまでのダウンロード速度のみを示します。",
  "测速已取消，已停止继续下载。": "速度テストをキャンセルし、ダウンロードを停止しました。", "测速失败：": "速度テスト失敗：", "网络请求失败": "ネットワーク要求に失敗しました"
});

Object.assign(languageCatalog.tw, {
  "电源管理": "電源管理", "当前电源": "目前電源", "交流电连接": "交流電連線", "电池": "電池",
  "电池电量": "電池電量", "充电状态": "充電狀態", "已连接": "已連線", "未连接": "未連線",
  "已安装": "已安裝", "无电池": "無電池", "未充电": "未充電", "交流电": "交流電",
  "电源来源与电池是否存在分别显示；当前数据由宿主或浏览器能力提供。": "電源來源與電池是否存在會分開顯示；目前資料由宿主或瀏覽器能力提供。",
  "当前浏览器或宿主不提供电源结构，相关项目明确显示为“未知”。": "目前瀏覽器或宿主未提供電源結構，相關項目會明確顯示為「未知」。"
});
Object.assign(languageCatalog.en, {
  "电源管理": "Power", "当前电源": "Power source", "交流电连接": "AC connection", "电池": "Battery",
  "电池电量": "Battery level", "充电状态": "Charging status", "已连接": "Connected", "未连接": "Disconnected",
  "已安装": "Present", "无电池": "No battery", "未充电": "Not charging", "交流电": "AC power",
  "电源来源与电池是否存在分别显示；当前数据由宿主或浏览器能力提供。": "Power source and battery presence are shown separately using host or browser data.",
  "当前浏览器或宿主不提供电源结构，相关项目明确显示为“未知”。": "This browser or host does not expose the power structure, so related values are shown as Unknown."
});
Object.assign(languageCatalog.jp, {
  "电源管理": "電源管理", "当前电源": "電源供給元", "交流电连接": "AC 電源接続", "电池": "バッテリー",
  "电池电量": "バッテリー残量", "充电状态": "充電状態", "已连接": "接続済み", "未连接": "未接続",
  "已安装": "搭載", "无电池": "バッテリーなし", "未充电": "充電していません", "交流电": "AC 電源",
  "电源来源与电池是否存在分别显示；当前数据由宿主或浏览器能力提供。": "電源供給元とバッテリーの有無を分けて表示し、ホストまたはブラウザーの情報を使用します。",
  "当前浏览器或宿主不提供电源结构，相关项目明确显示为“未知”。": "このブラウザーまたはホストでは電源構成を取得できないため、関連項目は「不明」と表示します。"
});

// WebWindows Developer Studio workbench. The Studio consumes the same shell
// language preference and translation service instead of maintaining a second
// locale store.
Object.assign(languageCatalog.en, {
  "新建功能": "New Function", "打开项目": "Open Project", "打开项目…": "Open Project…", "重命名": "Rename", "删除": "Delete",
  "验证": "Validate", "构建": "Build", "运行": "Run", "重新运行": "Reload", "停止": "Stop",
  "文件": "File", "编辑": "Edit", "视图": "View", "语言": "Language", "保存": "Save", "新建文件": "New File", "新建目录": "New Folder",
  "重命名所选项": "Rename Selection", "导出到云资料": "Export to Cloud Files", "验证项目": "Validate Project", "构建功能包": "Build Package",
  "运行预览": "Run Preview", "停止预览": "Stop Preview", "浅色主题": "Light Theme", "深色主题": "Dark Theme",
  "隐藏项目资源管理器": "Hide Explorer", "显示项目资源管理器": "Show Explorer", "隐藏底部面板": "Hide Bottom Panel", "显示底部面板": "Show Bottom Panel",
  "隐藏检查器": "Hide Inspector", "显示检查器": "Show Inspector", "WebWindows 专用开发环境": "WebWindows development environment",
  "项目": "Project", "选择文件开始编辑": "Select a file to start editing", "未选择文件": "No file selected", "检查器": "Inspector", "清单": "Manifest",
  "权限": "Permissions", "预览": "Preview", "验证结果": "Validation", "构建结果": "Build Result", "结果": "Result", "通过": "Passed", "阻止": "Blocked",
  "错误": "Errors", "警告": "Warnings", "文件数": "Files", "文件": "Files", "字节": "Bytes", "大小": "Size", "保存 ZIP 到云资料": "Save ZIP to Cloud Files",
  "权限检查器": "Permission Inspector", "开发者预览": "Developer Preview", "无活动会话": "No active session", "问题": "Problems", "控制台": "Console",
  "权限诊断": "Permission Diagnostics", "本地兼容存储": "Local fallback", "全部级别": "All levels", "清除": "Clear", "当前 Snapshot 未发现问题。": "No problems found in the current snapshot.",
  "当前开发者预览尚无控制台输出。": "The current Developer Preview has no console output.", "当前预览尚无 Broker 权限诊断。": "The current preview has no Broker permission diagnostics.",
  "表单": "Form", "名称": "Name", "版本": "Version", "描述": "Description", "分类": "Category", "入口": "Entry", "图标": "Icon", "窗口": "Window",
  "宽度": "Width", "高度": "Height", "单实例": "Singleton", "显示位置": "Placement", "开始菜单": "Start Menu", "全部功能": "All Functions", "桌面": "Desktop", "任务栏": "Taskbar",
  "请求的权限": "Requested Permissions", "风险": "Risk", "同意方式": "Consent", "已声明": "Declared", "策略": "Policy", "授权": "Grant", "运行时能力": "Runtime capability",
  "生效结果": "Effective", "策略版本": "Policy version", "未评估": "Not evaluated", "未指定": "Unspecified", "是": "Yes", "否": "No",
  "面板管理": "Panel management", "显示/隐藏项目资源管理器 (Ctrl+B)": "Show/hide Explorer (Ctrl+B)", "显示/隐藏底部面板 (Ctrl+J)": "Show/hide bottom panel (Ctrl+J)",
  "显示/隐藏检查器 (Ctrl+Alt+I)": "Show/hide Inspector (Ctrl+Alt+I)", "Developer Studio 菜单栏": "Developer Studio menu bar",
  "创建第一个 WebWindows 功能": "Create your first WebWindows Function", "项目保存在独立 IndexedDB 工作区，不会写入正式安装或功能目录。": "Projects are stored in an isolated IndexedDB workspace and never written to installed apps or the production catalog.",
  "新建 Hello WebWindows": "Create Hello WebWindows", "当前 Snapshot 未发现问题。": "No problems found in the current snapshot.", "权限诊断": "Permission Diagnostics",
  "打开的文件": "Open files", "输入值": "Input value", "取消": "Cancel", "确认": "Confirm", "继续": "Continue"
  , "新建 WebWindows 功能": "New WebWindows Function", "项目名称": "Project name", "1（兼容隐式版本）": "1 (legacy implicit)",
  "单实例": "Singleton", "Manifest v1 不承载权限。升级到 v2 必须由开发者显式确认权限，Studio 不会从源码自动推断。": "Manifest v1 does not carry permissions. Migrating to v2 requires explicit developer confirmation; Studio never infers permissions from source code.",
  "catalog、package、runtime 为 published-only 字段，不在 Source Manifest 表单中开放。launch 保持平台保留。": "catalog, package, and runtime are published-only fields and are not editable in the Source Manifest form. launch remains platform-reserved.",
  "个 Manifest 问题": " Manifest problems", "尚未创建 Snapshot 验证。": "No snapshot validation has been created.", "项目 UUID：": "Project UUID: ", "显示位置": "Placement", "单实例": "Singleton"
});
Object.assign(languageCatalog.tw, {
  "新建功能": "新增功能", "打开项目": "開啟專案", "打开项目…": "開啟專案…", "重命名": "重新命名", "删除": "刪除", "验证": "驗證", "构建": "建置", "运行": "執行",
  "文件": "檔案", "编辑": "編輯", "视图": "檢視", "语言": "語言", "保存": "儲存", "新建文件": "新增檔案", "新建目录": "新增資料夾", "导出到云资料": "匯出至雲端資料",
  "浅色主题": "淺色主題", "深色主题": "深色主題", "项目": "專案", "检查器": "檢查器", "清单": "資訊清單", "权限": "權限", "预览": "預覽", "问题": "問題", "控制台": "主控台",
  "构建结果": "建置結果", "验证结果": "驗證結果", "错误": "錯誤", "警告": "警告", "保存 ZIP 到云资料": "將 ZIP 儲存至雲端資料", "开发者预览": "開發者預覽",
  "表单": "表單", "名称": "名稱", "版本": "版本", "描述": "描述", "分类": "分類", "入口": "進入點", "图标": "圖示", "窗口": "視窗", "宽度": "寬度", "高度": "高度",
  "请求的权限": "要求的權限", "风险": "風險", "策略": "原則", "授权": "授權", "运行时能力": "執行階段能力",
  "面板管理": "面板管理", "显示/隐藏项目资源管理器 (Ctrl+B)": "顯示/隱藏專案總管 (Ctrl+B)", "显示/隐藏底部面板 (Ctrl+J)": "顯示/隱藏底部面板 (Ctrl+J)",
  "显示/隐藏检查器 (Ctrl+Alt+I)": "顯示/隱藏檢查器 (Ctrl+Alt+I)", "Developer Studio 菜单栏": "Developer Studio 選單列", "WebWindows 专用开发环境": "WebWindows 專用開發環境",
  "创建第一个 WebWindows 功能": "建立第一個 WebWindows 功能", "项目保存在独立 IndexedDB 工作区，不会写入正式安装或功能目录。": "專案儲存在獨立的 IndexedDB 工作區，不會寫入正式安裝或功能目錄。",
  "新建 Hello WebWindows": "新增 Hello WebWindows", "当前 Snapshot 未发现问题。": "目前 Snapshot 未發現問題。", "权限诊断": "權限診斷"
  , "新建 WebWindows 功能": "新增 WebWindows 功能", "项目名称": "專案名稱", "1（兼容隐式版本）": "1（相容隱含版本）", "单实例": "單一執行個體",
  "显示位置": "顯示位置", "开始菜单": "開始選單", "全部功能": "所有功能", "桌面": "桌面", "任务栏": "工作列", "项目 UUID：": "專案 UUID：",
  "个 Manifest 问题": " 個 Manifest 問題", "尚未创建 Snapshot 验证。": "尚未建立 Snapshot 驗證。"
});
Object.assign(languageCatalog.jp, {
  "新建功能": "新規機能", "打开项目": "プロジェクトを開く", "打开项目…": "プロジェクトを開く…", "重命名": "名前を変更", "删除": "削除", "验证": "検証", "构建": "ビルド", "运行": "実行",
  "文件": "ファイル", "编辑": "編集", "视图": "表示", "语言": "言語", "保存": "保存", "新建文件": "新規ファイル", "新建目录": "新規フォルダー", "导出到云资料": "クラウド資料へ書き出す",
  "浅色主题": "ライトテーマ", "深色主题": "ダークテーマ", "项目": "プロジェクト", "检查器": "インスペクター", "清单": "マニフェスト", "权限": "権限", "预览": "プレビュー", "问题": "問題", "控制台": "コンソール",
  "构建结果": "ビルド結果", "验证结果": "検証結果", "错误": "エラー", "警告": "警告", "保存 ZIP 到云资料": "ZIP をクラウド資料に保存", "开发者预览": "開発者プレビュー",
  "表单": "フォーム", "名称": "名前", "版本": "バージョン", "描述": "説明", "分类": "カテゴリ", "入口": "エントリ", "图标": "アイコン", "窗口": "ウィンドウ", "宽度": "幅", "高度": "高さ",
  "请求的权限": "要求する権限", "风险": "リスク", "策略": "ポリシー", "授权": "許可", "运行时能力": "ランタイム能力",
  "面板管理": "パネル管理", "显示/隐藏项目资源管理器 (Ctrl+B)": "エクスプローラーを表示/非表示 (Ctrl+B)", "显示/隐藏底部面板 (Ctrl+J)": "下部パネルを表示/非表示 (Ctrl+J)",
  "显示/隐藏检查器 (Ctrl+Alt+I)": "インスペクターを表示/非表示 (Ctrl+Alt+I)", "Developer Studio 菜单栏": "Developer Studio メニューバー", "WebWindows 专用开发环境": "WebWindows 専用開発環境",
  "创建第一个 WebWindows 功能": "最初の WebWindows 機能を作成", "项目保存在独立 IndexedDB 工作区，不会写入正式安装或功能目录。": "プロジェクトは独立した IndexedDB ワークスペースに保存され、正式なインストール先や機能カタログには書き込まれません。",
  "新建 Hello WebWindows": "Hello WebWindows を作成", "当前 Snapshot 未发现问题。": "現在の Snapshot に問題はありません。", "权限诊断": "権限診断"
  , "新建 WebWindows 功能": "WebWindows 機能を新規作成", "项目名称": "プロジェクト名", "输入值": "入力値", "取消": "キャンセル", "确认": "確認", "继续": "続行",
  "1（兼容隐式版本）": "1（互換の暗黙バージョン）", "单实例": "シングルトン", "显示位置": "配置", "开始菜单": "スタートメニュー", "全部功能": "すべての機能", "桌面": "デスクトップ", "任务栏": "タスクバー",
  "项目 UUID：": "プロジェクト UUID：", "打开的文件": "開いているファイル", "个 Manifest 问题": " 件の Manifest 問題", "尚未创建 Snapshot 验证。": "Snapshot 検証はまだ作成されていません。",
  "Manifest v1 不承载权限。升级到 v2 必须由开发者显式确认权限，Studio 不会从源码自动推断。": "Manifest v1 は権限を保持しません。v2 への移行では開発者による明示的な確認が必要で、Studio がソースから権限を推測することはありません。",
  "catalog、package、runtime 为 published-only 字段，不在 Source Manifest 表单中开放。launch 保持平台保留。": "catalog、package、runtime は公開時のみのフィールドで、Source Manifest フォームでは編集できません。launch はプラットフォーム予約のままです。"
});

// 设置 → 应用（启动项）选项卡：静态文案与 settings.js 动态状态/控件文案。
// 缺键会导致其它语言下中英混排（半截替换），三语必须齐全。
Object.assign(languageCatalog.en, {
  "应用": "Apps",
  "管理 WebWindows 应用的桌面行为。启动项只保存当前使用者的配置，应用自身不能绕过启动管理修改该列表。": "Manage the desktop behavior of WebWindows apps. Startup entries only save the current user's configuration; apps cannot bypass startup management to modify this list.",
  "启动项": "Startup",
  "桌面会话就绪（session-ready）后，已启用的启动项会按设定延迟依次自动启动。关闭开关即停止该应用的自动启动。": "Once the desktop session is ready (session-ready), enabled startup items start automatically in sequence after their configured delay. Turn off the switch to stop that app from starting automatically.",
  "启动项服务尚未就绪，请重新打开设置。": "The startup service is not ready. Please reopen Settings.",
  "正在读取启动项……": "Loading startup items…",
  "启动项读取失败。": "Failed to load startup items.",
  "当前没有可配置的应用。": "There are no configurable apps right now.",
  "后台启动": "Start in background",
  "最小化启动": "Start minimized",
  "正常窗口": "Normal window",
  "启用": "Enabled",
  "毫秒": "ms",
  " 的启动项已保存。": " was saved as a startup item.",
  " 的启动项保存失败。": " could not be saved as a startup item.",
  " 启动模式": " startup mode",
  " 启动延迟（毫秒）": " startup delay (ms)"
});
Object.assign(languageCatalog.jp, {
  "应用": "アプリ",
  "管理 WebWindows 应用的桌面行为。启动项只保存当前使用者的配置，应用自身不能绕过启动管理修改该列表。": "WebWindows アプリのデスクトップ動作を管理します。起動項目は現在の利用者の設定のみを保存し、アプリ自体が起動管理を回避してこの一覧を変更することはできません。",
  "启动项": "起動項目",
  "桌面会话就绪（session-ready）后，已启用的启动项会按设定延迟依次自动启动。关闭开关即停止该应用的自动启动。": "デスクトップセッションの準備完了（session-ready）後、有効にした起動項目が設定された遅延に従って順次自動起動します。スイッチをオフにすると、そのアプリの自動起動は停止します。",
  "启动项服务尚未就绪，请重新打开设置。": "起動項目サービスの準備ができていません。設定をもう一度開いてください。",
  "正在读取启动项……": "起動項目を読み込み中……",
  "启动项读取失败。": "起動項目の読み込みに失敗しました。",
  "当前没有可配置的应用。": "構成可能なアプリがありません。",
  "后台启动": "バックグラウンド起動",
  "最小化启动": "最小化起動",
  "正常窗口": "通常ウィンドウ",
  "启用": "有効",
  "毫秒": "ミリ秒",
  " 的启动项已保存。": " の起動項目を保存しました。",
  " 的启动项保存失败。": " の起動項目の保存に失敗しました。",
  " 启动模式": " 起動モード",
  " 启动延迟（毫秒）": " 起動遅延（ミリ秒）"
});
Object.assign(languageCatalog.tw, {
  "应用": "應用程式",
  "管理 WebWindows 应用的桌面行为。启动项只保存当前使用者的配置，应用自身不能绕过启动管理修改该列表。": "管理 WebWindows 應用程式的桌面行為。啟動項目只儲存目前使用者的設定，應用程式本身無法繞過啟動管理修改此清單。",
  "启动项": "啟動項目",
  "桌面会话就绪（session-ready）后，已启用的启动项会按设定延迟依次自动启动。关闭开关即停止该应用的自动启动。": "桌面工作階段就緒（session-ready）後，已啟用的啟動項目會依設定延遲依次自動啟動。關閉開關即停止該應用程式的自動啟動。",
  "启动项服务尚未就绪，请重新打开设置。": "啟動項目服務尚未就緒，請重新開啟設定。",
  "正在读取启动项……": "正在讀取啟動項目……",
  "启动项读取失败。": "讀取啟動項目失敗。",
  "当前没有可配置的应用。": "目前沒有可設定的應用程式。",
  "后台启动": "背景啟動",
  "最小化启动": "最小化啟動",
  "正常窗口": "一般視窗",
  "启用": "啟用",
  "毫秒": "毫秒",
  " 的启动项已保存。": " 的啟動項目已儲存。",
  " 的启动项保存失败。": " 的啟動項目儲存失敗。",
  " 启动模式": " 啟動模式",
  " 启动延迟（毫秒）": " 啟動延遲（毫秒）"
});

// 设置 → 鼠标指针：标题、说明与图片标签使用同一语言目录。
Object.assign(languageCatalog.tw, {
  "鼠标指针": "滑鼠指標", "指针主题": "指標主題", "指针预览": "指標預覽",
  "选择主题后，可在下方查看指针外观。更改会自动保存，仅作用于 WebWindows 页面。": "選擇主題後，可在下方查看指標外觀。變更會自動儲存，僅作用於 WebWindows 頁面。",
  "默认": "預設", "链接与按钮": "連結與按鈕", "文本输入": "文字輸入", "等待": "等待", "处理中": "處理中",
  "移动": "移動", "不可用": "不可用", "精确选择": "精確選取", "帮助": "說明", "水平调整": "水平調整",
  "垂直调整": "垂直調整", "左上 / 右下": "左上 / 右下", "右上 / 左下": "右上 / 左下"
});
Object.assign(languageCatalog.en, {
  "鼠标指针": "Mouse Pointer", "指针主题": "Pointer Theme", "指针预览": "Pointer Preview",
  "选择主题后，可在下方查看指针外观。更改会自动保存，仅作用于 WebWindows 页面。": "Choose a theme to preview its pointers below. Changes save automatically and apply only within WebWindows.",
  "默认": "Default", "链接与按钮": "Links & Buttons", "文本输入": "Text Input", "等待": "Wait", "处理中": "In Progress",
  "移动": "Move", "不可用": "Unavailable", "精确选择": "Crosshair", "帮助": "Help", "水平调整": "Horizontal Resize",
  "垂直调整": "Vertical Resize", "左上 / 右下": "Top Left / Bottom Right", "右上 / 左下": "Top Right / Bottom Left"
});
Object.assign(languageCatalog.jp, {
  "鼠标指针": "マウスポインター", "指针主题": "ポインターのテーマ", "指针预览": "ポインターのプレビュー",
  "选择主题后，可在下方查看指针外观。更改会自动保存，仅作用于 WebWindows 页面。": "テーマを選ぶと、下にポインターの画像が表示されます。変更は自動保存され、WebWindows 内だけに適用されます。",
  "默认": "標準", "链接与按钮": "リンクとボタン", "文本输入": "文字入力", "等待": "待機", "处理中": "処理中",
  "移动": "移動", "不可用": "使用不可", "精确选择": "精密選択", "帮助": "ヘルプ", "水平调整": "横方向のサイズ変更",
  "垂直调整": "縦方向のサイズ変更", "左上 / 右下": "左上 / 右下", "右上 / 左下": "右上 / 左下"
});

// 功能中心会从服务器目录动态生成卡片；这些词条覆盖页面文案、目录状态与产品目录描述。
Object.assign(languageCatalog.tw, {
  "功能分类": "功能分類", "WebWindows 功能仓库": "WebWindows 功能倉庫", "功能仓库": "功能倉庫",
  "办公与文件": "辦公與檔案", "目录功能 ": "目錄功能 ", "我的功能 ": "我的功能 ",
  "可添加 ": "可新增 ", "系统功能 ": "系統功能 ", "搜索名称、功能 ID 或文件格式": "搜尋名稱、功能 ID 或檔案格式",
  "搜索功能": "搜尋功能", "浏览 WebWindows 当前提供的全部功能。": "瀏覽 WebWindows 目前提供的所有功能。",
  "这里显示当前使用者已经添加的功能。": "這裡會顯示目前使用者已新增的功能。",
  "从服务器功能仓库添加新的使用关联。": "從伺服器功能倉庫新增使用關聯。",
  "由管理员配置并随 WebWindows 提供的受保护功能。": "由管理員設定並隨 WebWindows 提供的受保護功能。",
  "支持云资料中文档、表格、演示文稿和其他文件的功能。": "支援雲端資料中的文件、試算表、簡報及其他檔案。",
  "WebWindows 内置系统功能。": "WebWindows 內建的系統功能。",
  "可关联到当前使用者的 WebWindows 功能。": "可與目前使用者的 WebWindows 帳戶建立關聯。",
  "支持 ": "支援 ", " 文件。": " 檔案。",
  "发现、添加、打开和管理 WebWindows 功能。": "探索、新增、開啟和管理 WebWindows 功能。",
  "创建和编辑 WebWindows 功能项目。": "建立及編輯 WebWindows 功能專案。",
  "查找 WebWindows 的使用方法、功能边界和故障处理说明。": "查詢 WebWindows 的使用方式、功能範圍及故障排除說明。",
  "支持当前位置、附近地点、连续导航、路线费用与桌讯出行建议的跨设备地图。": "支援目前位置、附近地點、連續導航、路線費用及桌訊出行建議的跨裝置地圖。",
  "没有符合当前条件的功能。": "沒有符合目前條件的功能。", "目录已就绪。": "目錄已就緒。",
  "正在连接……": "正在連線……", "正在读取功能仓库……": "正在讀取功能倉庫……",
  "正在刷新服务器功能仓库……": "正在重新整理伺服器功能倉庫……", "正在连接功能仓库。": "正在連線功能倉庫。",
  "正在刷新功能仓库。": "正在重新整理功能倉庫。", "已连接服务器功能仓库。": "已連線伺服器功能倉庫。",
  "已连接服务器功能仓库，并补齐内置核心功能。": "已連線伺服器功能倉庫，並補齊內建核心功能。",
  "服务器目录暂不可用，正在使用内置容灾目录。": "伺服器目錄暫時無法使用，正在使用內建備援目錄。",
  "当前离线，正在使用上次同步的功能目录。": "目前離線，正在使用上次同步的功能目錄。",
  "本机使用者": "本機使用者", "仅本机": "僅本機", "同步中": "同步中", "已同步": "已同步",
  "离线待同步": "離線待同步", "等待重试": "等待重試", "准备同步": "準備同步", "登录账户": "登入帳戶",
  "已添加": "已新增", "可添加": "可新增", "添加": "新增", "移除": "移除", "打开": "開啟", "版本": "版本",
  "这只会解除当前使用者的功能关联。服务器程序文件、云资料和个人数据都会保留。": "這只會解除目前使用者的功能關聯。伺服器程式檔案、雲端資料和個人資料都會保留。",
  "确定从当前使用者移除“": "確定要從目前使用者移除「", "”吗？": "」嗎？", "正在移除 ": "正在移除 ",
  " 的使用关联……": " 的使用關聯……", " 已移除；服务器程序文件、云资料和个人数据均已保留。": " 已移除；伺服器程式檔案、雲端資料和個人資料均已保留。",
  "正在添加 ": "正在新增 ", "……": "……", " 已关联到当前使用者。": " 已與目前使用者建立關聯。",
  "移除失败。": "移除失敗。", "添加失败。": "新增失敗。", "功能启动失败。": "功能啟動失敗。",
  "功能注册服务不可用。请从 WebWindows 桌面打开功能中心。": "功能註冊服務無法使用。請從 WebWindows 桌面開啟功能中心。"
});
Object.assign(languageCatalog.en, {
  "功能分类": "Feature categories", "WebWindows 功能仓库": "WebWindows Feature Repository", "功能仓库": "Feature repository",
  "办公与文件": "Office & Files", "目录功能 ": "Catalog features ", "我的功能 ": "My features ",
  "可添加 ": "Available ", "系统功能 ": "System features ", "搜索名称、功能 ID 或文件格式": "Search by name, feature ID, or file format",
  "搜索功能": "Search features", "浏览 WebWindows 当前提供的全部功能。": "Browse all features currently offered by WebWindows.",
  "这里显示当前使用者已经添加的功能。": "Features added by the current user appear here.",
  "从服务器功能仓库添加新的使用关联。": "Add a new feature association from the server repository.",
  "由管理员配置并随 WebWindows 提供的受保护功能。": "Protected features configured by administrators and included with WebWindows.",
  "支持云资料中文档、表格、演示文稿和其他文件的功能。": "Features for documents, spreadsheets, presentations, and other files in Cloud Files.",
  "WebWindows 内置系统功能。": "Built-in WebWindows system feature.",
  "可关联到当前使用者的 WebWindows 功能。": "A WebWindows feature that can be linked to the current user.",
  "支持 ": "Supports ", " 文件。": " files.",
  "发现、添加、打开和管理 WebWindows 功能。": "Discover, add, open, and manage WebWindows features.",
  "创建和编辑 WebWindows 功能项目。": "Create and edit WebWindows feature projects.",
  "查找 WebWindows 的使用方法、功能边界和故障处理说明。": "Find WebWindows usage instructions, feature boundaries, and troubleshooting guidance.",
  "支持当前位置、附近地点、连续导航、路线费用与桌讯出行建议的跨设备地图。": "A cross-device map with current location, nearby places, turn-by-turn navigation, route costs, and DeskTalk travel suggestions.",
  "没有符合当前条件的功能。": "No features match the current filter.", "目录已就绪。": "Catalog ready.",
  "正在连接……": "Connecting…", "正在读取功能仓库……": "Loading the feature repository…",
  "正在刷新服务器功能仓库……": "Refreshing the server feature repository…", "正在连接功能仓库。": "Connecting to the feature repository.",
  "正在刷新功能仓库。": "Refreshing the feature repository.", "已连接服务器功能仓库。": "Connected to the server feature repository.",
  "已连接服务器功能仓库，并补齐内置核心功能。": "Connected to the server repository and restored missing built-in features.",
  "服务器目录暂不可用，正在使用内置容灾目录。": "The server catalog is unavailable; using the built-in fallback catalog.",
  "当前离线，正在使用上次同步的功能目录。": "Offline; using the last synchronized feature catalog.",
  "本机使用者": "Current user", "仅本机": "This device only", "同步中": "Syncing", "已同步": "Synced",
  "离线待同步": "Offline; pending sync", "等待重试": "Waiting to retry", "准备同步": "Ready to sync", "登录账户": "Signed-in account",
  "已添加": "Added", "可添加": "Available", "添加": "Add", "移除": "Remove", "打开": "Open", "版本": "Version",
  "这只会解除当前使用者的功能关联。服务器程序文件、云资料和个人数据都会保留。": "This only removes the current user's feature association. Server files, Cloud Files, and personal data are retained.",
  "确定从当前使用者移除“": "Remove “", "”吗？": "” from the current user?", "正在移除 ": "Removing ",
  " 的使用关联……": " association…", " 已移除；服务器程序文件、云资料和个人数据均已保留。": " was removed. Server files, Cloud Files, and personal data were retained.",
  "正在添加 ": "Adding ", "……": "…", " 已关联到当前使用者。": " is now linked to the current user.",
  "移除失败。": "Failed to remove the feature.", "添加失败。": "Failed to add the feature.", "功能启动失败。": "Failed to launch the feature.",
  "功能注册服务不可用。请从 WebWindows 桌面打开功能中心。": "The feature registry is unavailable. Open Feature Center from the WebWindows desktop."
});
Object.assign(languageCatalog.jp, {
  "功能分类": "機能カテゴリ", "WebWindows 功能仓库": "WebWindows 機能リポジトリ", "功能仓库": "機能リポジトリ",
  "办公与文件": "オフィスとファイル", "目录功能 ": "カタログ機能 ", "我的功能 ": "マイ機能 ",
  "可添加 ": "追加可能 ", "系统功能 ": "システム機能 ", "搜索名称、功能 ID 或文件格式": "名前、機能 ID、ファイル形式で検索",
  "搜索功能": "機能を検索", "浏览 WebWindows 当前提供的全部功能。": "WebWindows が現在提供している機能を一覧表示します。",
  "这里显示当前使用者已经添加的功能。": "追加済みの機能がここに表示されます。",
  "从服务器功能仓库添加新的使用关联。": "サーバーの機能リポジトリから利用登録を追加します。",
  "由管理员配置并随 WebWindows 提供的受保护功能。": "管理者が設定し、WebWindows に含まれる保護された機能です。",
  "支持云资料中文档、表格、演示文稿和其他文件的功能。": "クラウド資料内の文書、表計算、プレゼンテーションなどを扱う機能です。",
  "WebWindows 内置系统功能。": "WebWindows の組み込みシステム機能です。",
  "可关联到当前使用者的 WebWindows 功能。": "現在のユーザーに関連付けできる WebWindows 機能です。",
  "支持 ": "対応形式: ", " 文件。": " ファイルです。",
  "发现、添加、打开和管理 WebWindows 功能。": "WebWindows の機能を見つけ、追加、起動、管理できます。",
  "创建和编辑 WebWindows 功能项目。": "WebWindows 機能プロジェクトを作成・編集します。",
  "查找 WebWindows 的使用方法、功能边界和故障处理说明。": "WebWindows の使い方、機能の範囲、トラブルシューティングを確認できます。",
  "支持当前位置、附近地点、连续导航、路线费用与桌讯出行建议的跨设备地图。": "現在地、周辺の場所、ターンバイターン案内、経路料金、DeskTalk の移動提案に対応するクロスデバイス地図です。",
  "没有符合当前条件的功能。": "条件に一致する機能はありません。", "目录已就绪。": "カタログを利用できます。",
  "正在连接……": "接続中…", "正在读取功能仓库……": "機能リポジトリを読み込み中…",
  "正在刷新服务器功能仓库……": "サーバーの機能リポジトリを更新中…", "正在连接功能仓库。": "機能リポジトリに接続中です。",
  "正在刷新功能仓库。": "機能リポジトリを更新中です。", "已连接服务器功能仓库。": "サーバーの機能リポジトリに接続しました。",
  "已连接服务器功能仓库，并补齐内置核心功能。": "サーバーに接続し、不足していた組み込み機能を補完しました。",
  "服务器目录暂不可用，正在使用内置容灾目录。": "サーバーカタログを利用できないため、組み込みの代替カタログを使用しています。",
  "当前离线，正在使用上次同步的功能目录。": "オフラインのため、前回同期した機能カタログを使用しています。",
  "本机使用者": "このデバイスのユーザー", "仅本机": "ローカルのみ", "同步中": "同期中", "已同步": "同期済み",
  "离线待同步": "オフライン・同期待ち", "等待重试": "再試行待ち", "准备同步": "同期準備中", "登录账户": "ログインアカウント",
  "已添加": "追加済み", "可添加": "追加可能", "添加": "追加", "移除": "削除", "打开": "開く", "版本": "バージョン",
  "这只会解除当前使用者的功能关联。服务器程序文件、云资料和个人数据都会保留。": "現在のユーザーの機能連携のみを解除します。サーバー上のプログラム、クラウド資料、個人データは保持されます。",
  "确定从当前使用者移除“": "現在のユーザーから「", "”吗？": "」を削除しますか？", "正在移除 ": "削除中: ",
  " 的使用关联……": " の利用登録を解除中…", " 已移除；服务器程序文件、云资料和个人数据均已保留。": " を削除しました。サーバー上のプログラム、クラウド資料、個人データは保持されています。",
  "正在添加 ": "追加中: ", "……": "…", " 已关联到当前使用者。": " を現在のユーザーに関連付けました。",
  "移除失败。": "機能を削除できませんでした。", "添加失败。": "機能を追加できませんでした。", "功能启动失败。": "機能を起動できませんでした。",
  "功能注册服务不可用。请从 WebWindows 桌面打开功能中心。": "機能登録サービスを利用できません。WebWindows デスクトップから機能センターを開いてください。"
});
// 功能中心新增的游戏管理文案和应用卡片需要整句翻译，避免日语界面夹杂中文。
Object.assign(languageCatalog.tw, {
  "Graphics": "圖形", "桌影": "DeskShadow", "傲映(APlay)": "傲映（APlay）", "文件预览": "檔案預覽", "讯筒": "訊筒",
  "云资料图形编辑、图层、裁切、旋转、翻转、色彩调整与图像导出。": "雲端資料圖形編輯、圖層、裁切、旋轉、翻轉、色彩調整與圖像匯出。",
  "三轨视频剪辑初版，支持从 WebWindows 云资料导入音视频、保存工程、预览、字幕、滤镜、转场与 MP4 导出；桌讯 AI 接口尚未接入。": "三軌影片剪輯初版，支援從 WebWindows 雲端資料匯入影音、儲存專案、預覽、字幕、濾鏡、轉場與 MP4 匯出；桌訊 AI 介面尚未接入。",
  "卸载": "解除安裝", "卸载功能": "解除安裝功能", "确认卸载": "確認解除安裝",
  "删除数据并卸载": "刪除資料並解除安裝", "正在卸载 ": "正在解除安裝 ", "卸载失败。": "解除安裝失敗。",
  "卸载后会从“我的功能”、开始菜单和桌面移除。默认保留本浏览器的游戏进度；勾选下方选项才会清理游戏数据。": "解除安裝後會從「我的功能」、開始功能表和桌面移除。預設會保留此瀏覽器的遊戲進度；勾選下方選項才會清除遊戲資料。",
  "卸载后会从“我的功能”、开始菜单和桌面移除；可以稍后从“可添加”重新安装。云资料和个人数据保留。": "解除安裝後會從「我的功能」、開始功能表和桌面移除；之後可從「可新增」重新安裝。雲端資料和個人資料會保留。",
  " 已卸载，本浏览器中的游戏存档、截图和设置已清理。": " 已解除安裝，此瀏覽器中的遊戲存檔、螢幕截圖和設定已清除。",
  " 已卸载；已从我的功能、开始菜单和桌面移除，云资料和个人数据已保留。": " 已解除安裝；已從我的功能、開始功能表和桌面移除，雲端資料和個人資料均已保留。",
  "本浏览器的游戏数据已清理，但卸载失败：": "此瀏覽器的遊戲資料已清除，但解除安裝失敗：",
  "支持下方列出的文件格式。": "支援下方列出的檔案格式。",
  "确定移除该功能的桌面关联吗？程序文件和个人数据会保留。": "確定移除此功能的桌面關聯嗎？程式檔案和個人資料會保留。",
  "游戏": "遊戲",
  "添加和管理游戏，开始新的旅程。": "新增及管理遊戲，開始新的旅程。",
  "删除数据并移除": "刪除資料並移除",
  "移除并保留数据": "移除並保留資料",
  "默认保留本浏览器的游戏进度，重新添加后可以继续。勾选下方选项才会清理游戏数据。": "預設保留此瀏覽器的遊戲進度，重新新增後即可繼續。只有勾選下方選項才會清除遊戲資料。",
  "同时删除此浏览器中的游戏存档、截图和设置": "同時刪除此瀏覽器中的遊戲存檔、螢幕截圖和設定",
  "将清除本浏览器内所有“出埃及记”游戏数据，无法撤销。请先关闭游戏窗口。其他应用、Windows 版和其他设备的数据不受影响。": "將清除此瀏覽器內所有《出埃及記》遊戲資料，且無法復原。請先關閉遊戲視窗。其他應用程式、Windows 版和其他裝置的資料不受影響。",
  "游戏数据清理服务未加载，请刷新后重试。": "遊戲資料清理服務尚未載入，請重新整理後再試。",
  " 已移除，本浏览器中的游戏存档、截图和设置已清理。": " 已移除，此瀏覽器中的遊戲存檔、螢幕截圖和設定已清除。",
  "本浏览器的游戏数据已清理，但移除关联失败：": "此瀏覽器的遊戲資料已清除，但解除關聯失敗：",
  "功能仓库刷新失败。": "功能倉庫重新整理失敗。",
  "功能中心初始化失败。": "功能中心初始化失敗。",
  "高级计算器": "進階計算機",
  "通用算式、括号编辑、科学函数与物理化学公式计算。": "通用算式、括號編輯、科學函數與物理化學公式計算。",
  "出埃及记": "出埃及記",
  "走进尼罗河、红海与旷野的四十章旅程。支持键盘操作、浏览器本地存档与行旅地图。": "走進尼羅河、紅海與曠野的四十章旅程。支援鍵盤操作、瀏覽器本機存檔與行旅地圖。",
  "WebWindows Graphics／图形设计": "WebWindows Graphics／圖形設計",
  "离线绘图、图层、文字与常见图像导出。": "離線繪圖、圖層、文字與常見圖像匯出。",
  "云资料图形编辑、图层、文字与常见图像导出。": "雲端資料圖形編輯、圖層、文字與常見圖像匯出。",
  "精选推荐": "精選推薦", "官方": "官方", "应用": "應用",
  "面向日常使用的用户功能。": "面向日常使用的使用者功能。",
  "处理云资料中的文档、表格与演示文稿。": "處理雲端資料中的文件、表格與簡報。",
  "添加与管理游戏，开始新的旅程。": "新增與管理遊戲，開始新的旅程。",
  "随 WebWindows 提供的内置功能。": "隨 WebWindows 提供的內建功能。",
  "查看详情": "查看詳情", "分类": "分類", "状态": "狀態",
  "权限": "權限", "位置信息": "位置資訊", "关闭": "關閉"
});
Object.assign(languageCatalog.en, {
  "Graphics": "Graphics", "桌影": "DeskShadow", "傲映(APlay)": "APlay", "文件预览": "File Preview",
  "云资料图形编辑、图层、裁切、旋转、翻转、色彩调整与图像导出。": "Edit graphics stored in Cloud Files with layers, crop, rotate, flip, color adjustments, and image export.",
  "三轨视频剪辑初版，支持从 WebWindows 云资料导入音视频、保存工程、预览、字幕、滤镜、转场与 MP4 导出；桌讯 AI 接口尚未接入。": "An early three-track video editor. Import audio and video from WebWindows Cloud Files, save projects, preview, add subtitles, filters and transitions, and export MP4. DeskTalk AI is not connected yet.",
  "卸载": "Uninstall", "卸载功能": "Uninstall feature", "确认卸载": "Confirm uninstall",
  "删除数据并卸载": "Delete data and uninstall", "正在卸载 ": "Uninstalling ", "卸载失败。": "Uninstall failed.",
  "卸载后会从“我的功能”、开始菜单和桌面移除。默认保留本浏览器的游戏进度；勾选下方选项才会清理游戏数据。": "Uninstalling removes the feature from My Features, Start menu, and desktop. Game progress in this browser is kept by default; select the option below to delete game data.",
  "卸载后会从“我的功能”、开始菜单和桌面移除；可以稍后从“可添加”重新安装。云资料和个人数据保留。": "Uninstalling removes the feature from My Features, Start menu, and desktop. You can reinstall it later from Available. Cloud Files and personal data are kept.",
  " 已卸载，本浏览器中的游戏存档、截图和设置已清理。": " was uninstalled; game saves, screenshots, and settings in this browser were deleted.",
  " 已卸载；已从我的功能、开始菜单和桌面移除，云资料和个人数据已保留。": " was uninstalled and removed from My Features, Start menu, and desktop. Cloud Files and personal data were kept.",
  "本浏览器的游戏数据已清理，但卸载失败：": "Game data in this browser was deleted, but uninstall failed: ",
  "支持下方列出的文件格式。": "Supports the file formats listed below.",
  "确定移除该功能的桌面关联吗？程序文件和个人数据会保留。": "Remove this feature's desktop association? Program files and personal data will be kept.",
  "游戏": "Games",
  "添加和管理游戏，开始新的旅程。": "Add and manage games, and start a new journey.",
  "删除数据并移除": "Delete data and remove",
  "移除并保留数据": "Remove and keep data",
  "默认保留本浏览器的游戏进度，重新添加后可以继续。勾选下方选项才会清理游戏数据。": "Game progress in this browser is kept by default, so you can continue after adding the game again. Select the option below to delete game data.",
  "同时删除此浏览器中的游戏存档、截图和设置": "Also delete game saves, screenshots, and settings in this browser",
  "将清除本浏览器内所有“出埃及记”游戏数据，无法撤销。请先关闭游戏窗口。其他应用、Windows 版和其他设备的数据不受影响。": "All Exodus game data in this browser will be permanently deleted. Close the game window first. Other apps, the Windows version, and other devices are unaffected.",
  "游戏数据清理服务未加载，请刷新后重试。": "The game data cleanup service has not loaded. Refresh and try again.",
  " 已移除，本浏览器中的游戏存档、截图和设置已清理。": " was removed. Game saves, screenshots, and settings in this browser were deleted.",
  "本浏览器的游戏数据已清理，但移除关联失败：": "Game data in this browser was deleted, but removing the association failed: ",
  "功能仓库刷新失败。": "Failed to refresh the feature repository.",
  "功能中心初始化失败。": "Failed to initialize Feature Center.",
  "高级计算器": "Advanced Calculator",
  "通用算式、括号编辑、科学函数与物理化学公式计算。": "General expressions, bracket editing, scientific functions, and physics and chemistry formulas.",
  "出埃及记": "Exodus",
  "走进尼罗河、红海与旷野的四十章旅程。支持键盘操作、浏览器本地存档与行旅地图。": "A forty-chapter journey through the Nile, the Red Sea, and the wilderness. Supports keyboard controls, local browser saves, and a journey map.",
  "WebWindows Graphics／图形设计": "WebWindows Graphics / Graphic Design",
  "离线绘图、图层、文字与常见图像导出。": "Offline drawing, layers, text, and export to common image formats.",
  "云资料图形编辑、图层、文字与常见图像导出。": "Cloud graphics editing, layers, text, and export to common image formats.",
  "精选推荐": "Featured", "官方": "Official", "应用": "Apps",
  "面向日常使用的用户功能。": "User features for everyday use.",
  "处理云资料中的文档、表格与演示文稿。": "Work with documents, spreadsheets, and presentations in Cloud Files.",
  "添加与管理游戏，开始新的旅程。": "Add and manage games, and start a new journey.",
  "随 WebWindows 提供的内置功能。": "Built-in features included with WebWindows.",
  "查看详情": "View details", "分类": "Category", "状态": "Status",
  "权限": "Permissions", "位置信息": "Location", "关闭": "Close"
});
Object.assign(languageCatalog.jp, {
  "Graphics": "グラフィックス", "桌影": "デスクシャドウ", "傲映(APlay)": "APlay", "文件预览": "ファイルプレビュー",
  "云资料图形编辑、图层、裁切、旋转、翻转、色彩调整与图像导出。": "クラウド資料内の画像を編集できます。レイヤー、切り抜き、回転、反転、色調補正、画像の書き出しに対応します。",
  "三轨视频剪辑初版，支持从 WebWindows 云资料导入音视频、保存工程、预览、字幕、滤镜、转场与 MP4 导出；桌讯 AI 接口尚未接入。": "3トラック動画編集の初期版です。WebWindows のクラウド資料から音声・動画を読み込み、プロジェクト保存、プレビュー、字幕、フィルター、トランジション、MP4 書き出しに対応します。DeskTalk AI は未接続です。",
  "卸载": "アンインストール", "卸载功能": "機能をアンインストール", "确认卸载": "アンインストールを確認",
  "删除数据并卸载": "データを削除してアンインストール", "正在卸载 ": "アンインストール中: ", "卸载失败。": "アンインストールに失敗しました。",
  "卸载后会从“我的功能”、开始菜单和桌面移除。默认保留本浏览器的游戏进度；勾选下方选项才会清理游戏数据。": "アンインストールすると「マイ機能」、スタートメニュー、デスクトップから削除されます。このブラウザーのゲーム進行状況は既定で保持され、ゲームデータを削除するには下の項目を選択してください。",
  "卸载后会从“我的功能”、开始菜单和桌面移除；可以稍后从“可添加”重新安装。云资料和个人数据保留。": "アンインストールすると「マイ機能」、スタートメニュー、デスクトップから削除されます。「追加可能」から再インストールできます。クラウド資料と個人データは保持されます。",
  " 已卸载，本浏览器中的游戏存档、截图和设置已清理。": " はアンインストールされ、このブラウザー内のセーブデータ、スクリーンショット、設定は削除されました。",
  " 已卸载；已从我的功能、开始菜单和桌面移除，云资料和个人数据已保留。": " はアンインストールされ、「マイ機能」、スタートメニュー、デスクトップから削除されました。クラウド資料と個人データは保持されています。",
  "本浏览器的游戏数据已清理，但卸载失败：": "このブラウザーのゲームデータは削除されましたが、アンインストールに失敗しました：",
  "支持下方列出的文件格式。": "以下のファイル形式に対応しています。",
  "确定移除该功能的桌面关联吗？程序文件和个人数据会保留。": "この機能のデスクトップ関連付けを削除しますか？プログラムと個人データは保持されます。",
  "游戏": "ゲーム",
  "添加和管理游戏，开始新的旅程。": "ゲームを追加・管理し、新しい旅を始めましょう。",
  "删除数据并移除": "データを削除して利用登録を解除",
  "移除并保留数据": "データを保持して利用登録を解除",
  "默认保留本浏览器的游戏进度，重新添加后可以继续。勾选下方选项才会清理游戏数据。": "このブラウザーのゲーム進行状況は既定で保持され、再追加後に続きから遊べます。ゲームデータを削除する場合は、以下の項目を選択してください。",
  "同时删除此浏览器中的游戏存档、截图和设置": "このブラウザーのセーブデータ、スクリーンショット、設定も削除する",
  "将清除本浏览器内所有“出埃及记”游戏数据，无法撤销。请先关闭游戏窗口。其他应用、Windows 版和其他设备的数据不受影响。": "このブラウザー内の「出エジプト記」の全ゲームデータを削除します。元には戻せません。先にゲームウィンドウを閉じてください。他のアプリ、Windows 版、他のデバイスのデータには影響しません。",
  "游戏数据清理服务未加载，请刷新后重试。": "ゲームデータの削除サービスが読み込まれていません。ページを更新して再試行してください。",
  " 已移除，本浏览器中的游戏存档、截图和设置已清理。": " の利用登録を解除し、このブラウザーのセーブデータ、スクリーンショット、設定を削除しました。",
  "本浏览器的游戏数据已清理，但移除关联失败：": "このブラウザーのゲームデータは削除されましたが、利用登録を解除できませんでした：",
  "功能仓库刷新失败。": "機能リポジトリを更新できませんでした。",
  "功能中心初始化失败。": "機能センターを初期化できませんでした。",
  "高级计算器": "高機能電卓",
  "通用算式、括号编辑、科学函数与物理化学公式计算。": "数式計算、括弧の編集、科学関数、物理・化学の公式計算に対応。",
  "出埃及记": "出エジプト記",
  "走进尼罗河、红海与旷野的四十章旅程。支持键盘操作、浏览器本地存档与行旅地图。": "ナイル川、紅海、荒野を巡る全40章の旅。キーボード操作、ブラウザー内のセーブデータ、旅の地図に対応。",
  "WebWindows Graphics／图形设计": "WebWindows Graphics／グラフィックデザイン",
  "离线绘图、图层、文字与常见图像导出。": "オフライン描画、レイヤー、テキスト、各種画像形式への書き出しに対応。",
  "云资料图形编辑、图层、文字与常见图像导出。": "クラウド資料でのグラフィック編集、レイヤー、テキスト、各種画像形式への書き出しに対応。",
  "精选推荐": "おすすめ", "官方": "公式", "应用": "アプリ",
  "面向日常使用的用户功能。": "日常の利用に役立つユーザー機能です。",
  "处理云资料中的文档、表格与演示文稿。": "クラウド資料内の文書、表計算、プレゼンテーションを扱います。",
  "添加与管理游戏，开始新的旅程。": "ゲームを追加・管理し、新しい旅を始めましょう。",
  "随 WebWindows 提供的内置功能。": "WebWindows に含まれる組み込み機能です。",
  "查看详情": "詳細を見る", "分类": "カテゴリ", "状态": "状態",
  "权限": "権限", "位置信息": "位置情報", "关闭": "閉じる"
});
Object.assign(languageCatalog.en, {
  "照相机与扫描": "Camera & Scanner",
  "相机": "Camera",
  "拍摄照片、扫描文档、识别二维码和翻译图片文字。": "Take photos, scan documents, recognize QR codes, and translate text in images.",
  "图像默认只在此设备处理；保存到云资料或使用远程提供方前会明确提示。": "Images stay on this device by default. We will ask before saving to Cloud Files or using an online service.",
  "本地处理": "On-device",
  "功能模式": "Modes",
  "文档扫描": "Document scan",
  "二维码": "QR code",
  "拍照翻译": "Photo translation",
  "扫码登录": "QR sign-in",
  "场景翻译": "Live translation",
  "点击“启用相机”后才会请求权限。也可以从云资料选择图片。": "Camera access is requested only when you select Enable camera. You can also choose an image from Cloud Files.",
  "启用相机": "Enable camera",
  "摄像头": "Camera",
  "授权后显示真实设备名": "Camera names appear after permission is granted",
  "切换前后镜头": "Switch camera",
  "从云资料选择图片": "Choose from Cloud Files",
  "拍摄": "Take photo",
  "停止": "Stop",
  "退出取景": "Exit camera",
  "尚未访问摄像头。": "Camera has not been accessed.",
  "检测边缘并校正": "Detect and correct edges",
  "旋转 90°": "Rotate 90°",
  "效果": "Filter",
  "彩色": "Color",
  "灰度": "Grayscale",
  "黑白": "Black and white",
  "增强": "Enhance",
  "加入多页文档": "Add page",
  "图片另存到云资料": "Save image to Cloud Files",
  "PDF 另存到云资料": "Save PDF to Cloud Files",
  "自动边缘为本地启发式估计；复杂背景可能需要重新取景。第一期校正为四角映射，不上传原图。": "Edge detection is an on-device estimate and may need a clearer shot. Correction maps four corners; the original image is not uploaded.",
  "识别当前画面": "Scan current image",
  "开始实时识别": "Start live scanning",
  "尚未识别": "Nothing scanned yet",
  "支持浏览器 BarcodeDetector 时可扫描 QR；任何结果都不会自动跳转。": "QR scanning requires browser BarcodeDetector support. Results never open automatically.",
  "OCR 当前图片": "Recognize text",
  "源语言": "Source language",
  "自动识别": "Auto-detect",
  "目标语言": "Target language",
  "原文": "Source text",
  "译文": "Translation",
  "翻译": "Translate",
  "OCR 结果会出现在这里；也可手工校正或输入。": "Recognized text appears here. You can also edit or enter text.",
  "优先使用设备上的 TextDetector 和 Translator；首次翻译可能需要下载设备语言模型，不会把图片发送到网络。": "Uses on-device text recognition and translation when available. A language model may download the first time; images are not sent online.",
  "在这台设备发起登录": "Start sign-in on this device",
  "生成一次性二维码": "Create one-time QR code",
  "扫码登录后端未启用：数据库迁移尚未通过受控流程执行。本次发布不会发送登录请求。": "QR sign-in is unavailable until its database migration is approved. No sign-in request will be sent.",
  "确认已确认并登录": "Confirm and sign in",
  "撤销": "Revoke",
  "在已登录设备确认": "Confirm on a signed-in device",
  "挑战码": "Challenge code",
  "查看并确认发起设备": "Review and approve device",
  "安全后端就绪后，票据将按 2 分钟失效、一次性消费和发起会话绑定规则启用。": "When the secure service is ready, codes will expire after two minutes, work once, and be bound to the initiating session.",
  "开始场景翻译": "Start live translation",
  "一期是定时取帧、OCR、翻译和屏幕 2D 叠加，不是 WebXR，也没有空间锚定；移动镜头后文字位置可能漂移。": "This preview periodically captures frames for text recognition, translation, and a 2D overlay. Text may drift as the camera moves.",
  "相机已停止。": "Camera stopped.",
  "已拍摄；画面仍只在本地内存中。": "Photo captured. The image remains in local memory.",
  "已从云资料载入图片；尚未上传。": "Image loaded from Cloud Files. It has not been uploaded.",
  "图片已保存到云资料。": "Image saved to Cloud Files.",
  "PDF 已保存到云资料。": "PDF saved to Cloud Files."
});
Object.assign(languageCatalog.jp, {
  "照相机与扫描": "カメラとスキャナー",
  "相机": "カメラ",
  "拍摄照片、扫描文档、识别二维码和翻译图片文字。": "写真撮影、書類スキャン、QRコード認識、画像内テキストの翻訳に対応します。",
  "图像默认只在此设备处理；保存到云资料或使用远程提供方前会明确提示。": "画像は既定でこの端末内で処理します。クラウド資料への保存やオンラインサービスの利用前に確認します。",
  "本地处理": "端末内で処理",
  "功能模式": "モード",
  "文档扫描": "書類スキャン",
  "二维码": "QRコード",
  "拍照翻译": "写真翻訳",
  "扫码登录": "QRログイン",
  "场景翻译": "ライブ翻訳",
  "点击“启用相机”后才会请求权限。也可以从云资料选择图片。": "「カメラを有効化」を選択したときだけ許可を要求します。クラウド資料から画像を選ぶこともできます。",
  "启用相机": "カメラを有効化",
  "摄像头": "カメラ",
  "授权后显示真实设备名": "許可後にカメラ名を表示",
  "切换前后镜头": "カメラを切り替え",
  "从云资料选择图片": "クラウド資料から画像を選択",
  "拍摄": "撮影",
  "停止": "停止",
  "退出取景": "カメラを終了",
  "尚未访问摄像头。": "カメラにはまだアクセスしていません。",
  "检测边缘并校正": "輪郭を検出して補正",
  "旋转 90°": "90°回転",
  "效果": "フィルター",
  "彩色": "カラー",
  "灰度": "グレースケール",
  "黑白": "白黒",
  "增强": "強調",
  "加入多页文档": "ページを追加",
  "图片另存到云资料": "画像をクラウド資料に保存",
  "PDF 另存到云资料": "PDFをクラウド資料に保存",
  "自动边缘为本地启发式估计；复杂背景可能需要重新取景。第一期校正为四角映射，不上传原图。": "輪郭検出は端末内の推定処理です。複雑な背景では撮り直しが必要な場合があります。四隅を補正し、元画像はアップロードしません。",
  "识别当前画面": "画像を読み取る",
  "开始实时识别": "リアルタイム認識を開始",
  "尚未识别": "まだ認識していません",
  "支持浏览器 BarcodeDetector 时可扫描 QR；任何结果都不会自动跳转。": "QR読み取りにはブラウザーのBarcodeDetectorが必要です。認識したリンクは自動で開きません。",
  "OCR 当前图片": "画像から文字を認識",
  "源语言": "翻訳元",
  "自动识别": "自動検出",
  "目标语言": "翻訳先",
  "原文": "原文",
  "译文": "翻訳",
  "翻译": "翻訳",
  "OCR 结果会出现在这里；也可手工校正或输入。": "認識した文字がここに表示されます。編集や直接入力もできます。",
  "优先使用设备上的 TextDetector 和 Translator；首次翻译可能需要下载设备语言模型，不会把图片发送到网络。": "端末の文字認識と翻訳を優先します。初回は言語モデルをダウンロードする場合があります。画像は外部へ送信しません。",
  "在这台设备发起登录": "この端末でログインを開始",
  "生成一次性二维码": "一度だけ使えるQRコードを作成",
  "扫码登录后端未启用：数据库迁移尚未通过受控流程执行。本次发布不会发送登录请求。": "QRログインはデータベース移行が承認されるまで利用できません。ログイン要求は送信されません。",
  "确认已确认并登录": "確認してログイン",
  "撤销": "取り消す",
  "在已登录设备确认": "ログイン済み端末で確認",
  "挑战码": "確認コード",
  "查看并确认发起设备": "端末を確認して承認",
  "安全后端就绪后，票据将按 2 分钟失效、一次性消费和发起会话绑定规则启用。": "安全なサービスの準備後、コードは2分で期限切れになり、一度だけ使用でき、開始時のセッションに紐付きます。",
  "开始场景翻译": "ライブ翻訳を開始",
  "一期是定时取帧、OCR、翻译和屏幕 2D 叠加，不是 WebXR，也没有空间锚定；移动镜头后文字位置可能漂移。": "プレビュー版では定期的に画像を読み取り、翻訳を2D表示します。カメラを動かすと文字の位置がずれる場合があります。",
  "相机已停止。": "カメラを停止しました。",
  "已拍摄；画面仍只在本地内存中。": "撮影しました。画像は端末のメモリ内にのみ保存されています。",
  "已从云资料载入图片；尚未上传。": "クラウド資料から画像を読み込みました。アップロードはしていません。",
  "图片已保存到云资料。": "画像をクラウド資料に保存しました。",
  "PDF 已保存到云资料。": "PDFをクラウド資料に保存しました。"
});
Object.assign(languageCatalog.tw, {
  "照相机与扫描": "相機與掃描器",
  "相机": "相機",
  "拍摄照片、扫描文档、识别二维码和翻译图片文字。": "拍攝相片、掃描紙本、辨識 QR Code，並翻譯圖片文字。",
  "图像默认只在此设备处理；保存到云资料或使用远程提供方前会明确提示。": "影像預設只在此裝置處理；儲存到雲資料或使用遠端服務前會明確提示。",
  "本地处理": "本機處理",
  "功能模式": "功能模式",
  "文档扫描": "文件掃描",
  "二维码": "二維碼",
  "拍照翻译": "拍照翻譯",
  "扫码登录": "掃碼登入",
  "场景翻译": "即時翻譯",
  "点击“启用相机”后才会请求权限。也可以从云资料选择图片。": "只有點選「啟用相機」後才會要求權限。也可以從雲資料選擇圖片。",
  "启用相机": "啟用相機",
  "摄像头": "攝影機",
  "授权后显示真实设备名": "授權後顯示攝影機名稱",
  "切换前后镜头": "切換攝影機",
  "从云资料选择图片": "從雲資料選擇圖片",
  "拍摄": "拍攝",
  "停止": "停止",
  "退出取景": "結束相機",
  "尚未访问摄像头。": "尚未存取攝影機。",
  "检测边缘并校正": "偵測邊緣並校正",
  "旋转 90°": "旋轉 90°",
  "效果": "效果",
  "彩色": "彩色",
  "灰度": "灰階",
  "黑白": "黑白",
  "增强": "增強",
  "加入多页文档": "加入頁面",
  "图片另存到云资料": "將圖片另存到雲資料",
  "PDF 另存到云资料": "將 PDF 另存到雲資料",
  "自动边缘为本地启发式估计；复杂背景可能需要重新取景。第一期校正为四角映射，不上传原图。": "邊緣偵測是本機估算；複雜背景可能需要重新取景。初版校正四個角落，不會上傳原始影像。",
  "识别当前画面": "辨識目前畫面",
  "开始实时识别": "開始即時辨識",
  "尚未识别": "尚未辨識",
  "支持浏览器 BarcodeDetector 时可扫描 QR；任何结果都不会自动跳转。": "瀏覽器支援 BarcodeDetector 時即可掃描 QR；辨識結果不會自動開啟。",
  "OCR 当前图片": "辨識圖片文字",
  "源语言": "來源語言",
  "自动识别": "自動辨識",
  "目标语言": "目標語言",
  "原文": "原文",
  "译文": "譯文",
  "翻译": "翻譯",
  "OCR 结果会出现在这里；也可手工校正或输入。": "辨識結果會顯示在這裡，也可以手動修改或輸入。",
  "优先使用设备上的 TextDetector 和 Translator；首次翻译可能需要下载设备语言模型，不会把图片发送到网络。": "優先使用裝置上的文字辨識與翻譯。首次使用可能需要下載語言模型；不會將影像傳送到網路。",
  "在这台设备发起登录": "在此裝置發起登入",
  "生成一次性二维码": "產生一次性 QR 碼",
  "扫码登录后端未启用：数据库迁移尚未通过受控流程执行。本次发布不会发送登录请求。": "掃碼登入尚不可用，資料庫遷移需先經核准。本次不會送出登入要求。",
  "确认已确认并登录": "確認並登入",
  "撤销": "撤銷",
  "在已登录设备确认": "在已登入裝置確認",
  "挑战码": "驗證碼",
  "查看并确认发起设备": "檢視並核准裝置",
  "安全后端就绪后，票据将按 2 分钟失效、一次性消费和发起会话绑定规则启用。": "安全服務就緒後，驗證碼將於 2 分鐘後失效、僅能使用一次，並綁定發起工作階段。",
  "开始场景翻译": "開始即時翻譯",
  "一期是定时取帧、OCR、翻译和屏幕 2D 叠加，不是 WebXR，也没有空间锚定；移动镜头后文字位置可能漂移。": "預覽版會定時擷取畫面、辨識及翻譯文字，並以 2D 疊加顯示；移動攝影機時文字位置可能偏移。",
  "相机已停止。": "攝影機已停止。",
  "已拍摄；画面仍只在本地内存中。": "已拍攝；影像仍只保留在本機記憶體。",
  "已从云资料载入图片；尚未上传。": "已從雲資料載入圖片；尚未上傳。",
  "图片已保存到云资料。": "圖片已儲存到雲資料。",
  "PDF 已保存到云资料。": "PDF 已儲存到雲資料。"
});

// Complete the shared UI catalogs. These entries previously existed in only
// one or two locales, leaving mixed-language labels in dynamically loaded apps.
Object.assign(languageCatalog.tw, {
  "接入类型": "連線類型", "网络质量": "網路品質", "往返延迟": "往返延遲", "全部": "全部",
  "打开使用向导": "開啟使用指南", "查找使用方法与问题解答": "查找使用方法與疑難排解", "移除功能": "移除功能",
  "锁定": "鎖定", "重新启动": "重新啟動", "好友": "好友", "返回列表": "返回清單",
  "认识我 · WebWindows": "關於 WebWindows", "理念": "理念", "继续了解": "繼續了解", "多窗口系统": "多視窗系統",
  "另存 XLSX 到云资料": "另存 XLSX 到雲端資料", "另存 DOCX 到云资料": "另存 DOCX 到雲端資料",
  "保存副本到云资料": "儲存副本到雲端資料", "保存原文件副本到云资料": "儲存原始檔副本到雲端資料",
  "DeskTalk 面板（打开/收起）": "DeskTalk 面板（開啟／收合）", "收件：": "收件匣：", "已发送：": "已傳送：",
  "废纸篓：": "垃圾桶：", "封": "封", "邮件保存在本机浏览器中。云端邮送会在同步服务接入后启用。": "郵件會儲存在本機瀏覽器中；同步服務接通後即可使用雲端寄送。",
  "定位中...": "定位中...", "天气图标": "天氣圖示", "快晴": "晴朗", "你好，我是 WebWindows": "你好，我是 WebWindows",
  "所有状态都会被保存": "所有狀態都會保留", "你可以在任何设备继续使用": "你可以在任何裝置上繼續使用",
  "访客-": "訪客-", "加载中...": "載入中...", "休眠": "休眠", "自动排列图标": "自動排列圖示",
  "个性化": "個人化", "WebWindows 桌讯": "WebWindows 桌訊", "欢迎使用讯筒": "歡迎使用 DeskTalk",
  "还没有邮送记录。": "尚無寄送紀錄。", "废纸篓是空的。": "垃圾桶是空的。", "不被推荐（隐藏我的账号）": "不列入推薦（隱藏我的帳號）",
  "管理用于收发邮件的讯址。连接凭据将由讯址中心安全保存，不会保存在浏览器中。": "管理用於收發郵件的訊址。連線憑證會由訊址中心安全保存，不會儲存在瀏覽器中。",
  "尚未添加讯址。添加后可设为默认发件讯址。": "尚未新增訊址。新增後可設為預設寄件訊址。",
  "讯址中心尚未部署或不可访问；请先完成 MailKit 部署。": "訊址中心尚未部署或無法存取；請先完成 MailKit 部署。",
  "像电脑一样打开和管理多个窗口": "像電腦一樣開啟及管理多個視窗", "自动保存状态，换设备继续使用": "自動儲存狀態，換裝置後可繼續使用",
  "WebWindows 的出发点，并不是做一个普通的网页应用": "WebWindows 的出發點，並不是打造一般的網頁應用程式",
  "但 Web，是少数可以跨越一切设备的共同标准": "但 Web 是少數能跨越各種裝置的共同標準之一",
  "浏览器始终存在": "瀏覽器始終存在", "同时，我们也希望在既有标准之外": "同時，我們也希望在既有標準之外",
  "我们关注 Web 应用、云端工作空间与跨设备使用体验。": "我們專注於 Web 應用、雲端工作空間與跨裝置使用體驗。",
  "家庭宽带直连（有线）": "家用寬頻直連（有線）", "Wi‑Fi 无线网络": "Wi‑Fi 無線網路", "手机移动网络": "手機行動網路",
  "未连接网络": "未連線", "接入方式未识别": "無法辨識連線方式", "很慢": "非常慢", "较慢": "較慢", "一般": "普通", "良好": "良好", "约": "約",
  "移动数据（代际未知）": "行動數據（世代未知）", "手机或平板": "手機或平板電腦", "电脑": "電腦", "开启": "開啟",
  "请检查设备或浏览器的网络连接。": "請檢查裝置或瀏覽器的網路連線。",
  "已联网，但当前浏览器没有返回直连、Wi‑Fi 或移动网络类型。": "已連線，但目前瀏覽器未回報有線、Wi-Fi 或行動網路類型。",
  "重新运行": "重新執行", "重命名所选项": "重新命名所選項目", "验证项目": "驗證專案", "构建功能包": "建置功能套件",
  "运行预览": "執行預覽", "停止预览": "停止預覽", "隐藏项目资源管理器": "隱藏專案檔案總管", "显示项目资源管理器": "顯示專案檔案總管",
  "隐藏底部面板": "隱藏底部面板", "显示底部面板": "顯示底部面板", "隐藏检查器": "隱藏檢查器", "显示检查器": "顯示檢查器",
  "选择文件开始编辑": "選擇檔案以開始編輯", "未选择文件": "未選擇檔案", "结果": "結果", "通过": "通過", "阻止": "封鎖",
  "文件数": "檔案數", "字节": "位元組", "大小": "大小", "权限检查器": "權限檢查器", "无活动会话": "沒有作用中的工作階段",
  "本地兼容存储": "本機相容性儲存空間", "全部级别": "所有層級", "清除": "清除",
  "当前开发者预览尚无控制台输出。": "目前的開發者預覽尚無主控台輸出。", "当前预览尚无 Broker 权限诊断。": "目前預覽尚無 Broker 權限診斷資訊。",
  "同意方式": "同意方式", "已声明": "已宣告", "生效结果": "生效結果", "策略版本": "原則版本", "未评估": "尚未評估", "未指定": "未指定",
  "是": "是", "否": "否", "打开的文件": "開啟的檔案", "输入值": "輸入值", "确认": "確認", "继续": "繼續",
  "Manifest v1 不承载权限。升级到 v2 必须由开发者显式确认权限，Studio 不会从源码自动推断。": "Manifest v1 不包含權限。升級至 v2 必須由開發者明確確認權限，Studio 不會從原始碼自動推斷。",
  "catalog、package、runtime 为 published-only 字段，不在 Source Manifest 表单中开放。launch 保持平台保留。": "catalog、package、runtime 僅供發布版本使用，不會在 Source Manifest 表單中開放。launch 保留為平台欄位。"
});

Object.assign(languageCatalog.en, {
  "系统组件": "System components", "继续了解 →": "Learn more →"
});

Object.assign(languageCatalog.jp, {
  "系统组件": "システムコンポーネント", "继续了解 →": "詳しく見る →",
  "重新运行": "再読み込み", "重命名所选项": "選択項目の名前を変更", "验证项目": "プロジェクトを検証",
  "构建功能包": "パッケージをビルド", "运行预览": "プレビューを実行", "停止预览": "プレビューを停止",
  "隐藏项目资源管理器": "プロジェクトエクスプローラーを非表示", "显示项目资源管理器": "プロジェクトエクスプローラーを表示",
  "隐藏底部面板": "下部パネルを非表示", "显示底部面板": "下部パネルを表示", "隐藏检查器": "インスペクターを非表示",
  "显示检查器": "インスペクターを表示", "选择文件开始编辑": "ファイルを選択して編集を開始", "未选择文件": "ファイルが選択されていません",
  "结果": "結果", "通过": "合格", "阻止": "ブロック", "文件数": "ファイル数", "字节": "バイト", "大小": "サイズ",
  "权限检查器": "権限インスペクター", "无活动会话": "アクティブなセッションはありません", "本地兼容存储": "ローカル互換ストレージ",
  "全部级别": "すべてのレベル", "清除": "クリア", "当前开发者预览尚无控制台输出。": "現在の開発者プレビューにはコンソール出力がありません。",
  "当前预览尚无 Broker 权限诊断。": "現在のプレビューには Broker 権限の診断情報がありません。", "同意方式": "同意方法",
  "已声明": "宣言済み", "生效结果": "有効な結果", "策略版本": "ポリシーバージョン", "未评估": "未評価", "未指定": "未指定",
  "是": "はい", "否": "いいえ"
});

// Shared catalogs remain mutable: shell/app modules and the parent frame add
// entries after this file loads. Track those edits rather than serving stale
// translations from a cache when an app extends or corrects its dictionary.
const translationStates = new WeakMap();
const translationCacheLimit = 512;
const translationCacheTextLimit = 2048;
Object.keys(languageCatalog).forEach((language) => {
  const dictionary = languageCatalog[language];
  const state = { keys: null, results: new Map() };
  const invalidate = () => { state.keys = null; state.results.clear(); };
  const tracked = new Proxy(dictionary, {
    set(target, key, value) {
      const changed = !Object.prototype.hasOwnProperty.call(target, key) || target[key] !== value;
      const success = Reflect.set(target, key, value);
      if (success && changed) invalidate();
      return success;
    },
    deleteProperty(target, key) {
      const existed = Object.prototype.hasOwnProperty.call(target, key);
      const success = Reflect.deleteProperty(target, key);
      if (success && existed) invalidate();
      return success;
    },
    defineProperty(target, key, descriptor) {
      const success = Reflect.defineProperty(target, key, descriptor);
      if (success) invalidate();
      return success;
    }
  });
  translationStates.set(tracked, state);
  languageCatalog[language] = tracked;
});

function translateText(text, language) {
  // Missing input values or removed attributes can be null; keep translation passes non-throwing.
  text = typeof text === "string" ? text : text == null ? "" : String(text);
  const dictionary = languageCatalog[language];
  if (!dictionary) return text;
  const state = translationStates.get(dictionary);
  if (state?.results.has(text)) return state.results.get(text);
  const keys = state ? (state.keys ||= Object.keys(dictionary).sort((a, b) => b.length - a.length))
    : Object.keys(dictionary).sort((a, b) => b.length - a.length);
  // Preserve the existing ordered replacement semantics, but avoid allocating
  // an array for every dictionary entry that is absent from this text node.
  let translated = text;
  keys.forEach((source) => {
    if (translated.includes(source)) translated = translated.split(source).join(dictionary[source]);
  });
  // 未覆盖的长句不做半句替换，避免出现“已Send”“MailSave”一类混合语言。
  const result = language === "en" && /[\u3400-\u9fff]/.test(translated) ? text : translated;
  if (state && text.length <= translationCacheTextLimit) {
    if (state.results.size >= translationCacheLimit) state.results.delete(state.results.keys().next().value);
    state.results.set(text, result);
  }
  return result;
}

const translatedAttributes = ["title", "placeholder", "aria-label", "alt"];
const originalText = new WeakMap();
const originalAttributes = new WeakMap();
const observedDocuments = new WeakMap();
const wiredIframes = new WeakSet();

function sourceText(node) {
  if (!originalText.has(node)) originalText.set(node, node.nodeValue || "");
  return originalText.get(node);
}

function sourceAttribute(element, attribute) {
  let attributes = originalAttributes.get(element);
  if (!attributes) { attributes = new Map(); originalAttributes.set(element, attributes); }
  if (!attributes.has(attribute)) attributes.set(attribute, element.getAttribute(attribute));
  return attributes.get(attribute);
}

function applyLanguage(language, container = document.body) {
  if (!container) return;
  const ownerDocument = container.ownerDocument || document;
  const walker = ownerDocument.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const blockedTags = new Set(["SCRIPT", "STYLE", "CODE", "PRE"]);
  const isTranslationBlocked = (element) => blockedTags.has(element?.tagName)
    || Boolean(element?.closest?.(".monaco-editor, [data-i18n-ignore]"));
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!isTranslationBlocked(node.parentElement)) {
      const source = sourceText(node);
      const translated = language === "zh" ? source : translateText(source, language);
      if (node.nodeValue !== translated) node.nodeValue = translated;
    }
  }

  const elements = container.nodeType === Node.ELEMENT_NODE
    ? [container, ...container.querySelectorAll("*")]
    : [...container.querySelectorAll("*")];
  elements.forEach((element) => {
    if (isTranslationBlocked(element)) return;
    translatedAttributes.forEach((attribute) => {
      if (element.hasAttribute(attribute)) {
        const source = sourceAttribute(element, attribute);
        const translated = language === "zh" ? source : translateText(source, language);
        if (element.getAttribute(attribute) !== translated) element.setAttribute(attribute, translated);
      }
    });
    if (element instanceof ownerDocument.defaultView.HTMLInputElement &&
        ["button", "submit", "reset"].includes(element.type)) {
      const source = sourceAttribute(element, "value");
      const translated = language === "zh" ? source : translateText(source, language);
      if (element.value !== translated) element.value = translated;
    }
  });
  const titleElement = ownerDocument.querySelector("title");
  if (titleElement) {
    if (!originalText.has(titleElement)) originalText.set(titleElement, titleElement.textContent || "");
    const source = originalText.get(titleElement);
    const translated = language === "zh" ? source : translateText(source, language);
    if (titleElement.textContent !== translated) titleElement.textContent = translated;
  }
}

function stopObservingDocument(targetDocument) {
  const observer = observedDocuments.get(targetDocument);
  if (observer) observer.disconnect();
  observedDocuments.delete(targetDocument);
}

function observeDocument(targetDocument, language) {
  if (!targetDocument?.body) return;
  applyLanguage(language, targetDocument.body);
  if (observedDocuments.has(targetDocument)) return;

  const observer = new MutationObserver((mutations) => {
    const addedElements = new Set();
    mutations.forEach((mutation) => {
      if (mutation.type === "childList") mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) addedElements.add(node);
      });
    });
    const coveredByAddedAncestor = (node) => {
      for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) {
        if (addedElements.has(ancestor)) return true;
      }
      return false;
    };
    mutations.forEach((mutation) => {
      if (mutation.type === "characterData") {
        const node = mutation.target;
        if (node.parentElement?.closest?.(".monaco-editor, [data-i18n-ignore]") || ["CODE", "PRE"].includes(node.parentElement?.tagName)) return;
        const remembered = originalText.get(node);
        const expected = remembered == null ? null : (language === "zh" ? remembered : translateText(remembered, language));
        if (remembered == null || node.nodeValue !== expected) originalText.set(node, node.nodeValue || "");
        const source = sourceText(node);
        const translated = language === "zh" ? source : translateText(source, language);
        if (node.nodeValue !== translated) node.nodeValue = translated;
        return;
      }
      if (mutation.type === "attributes") {
        const element = mutation.target;
        if (element.closest?.(".monaco-editor, [data-i18n-ignore]")) return;
        const attribute = mutation.attributeName;
        if (!translatedAttributes.includes(attribute)) return;
        const remembered = originalAttributes.get(element)?.get(attribute);
        const expected = remembered == null ? null : (language === "zh" ? remembered : translateText(remembered, language));
        if (remembered == null || element.getAttribute(attribute) !== expected) {
          let attributes = originalAttributes.get(element);
          if (!attributes) { attributes = new Map(); originalAttributes.set(element, attributes); }
          attributes.set(attribute, element.getAttribute(attribute));
        }
        const source = sourceAttribute(element, attribute);
        const translated = language === "zh" ? source : translateText(source, language);
        if (element.getAttribute(attribute) !== translated) element.setAttribute(attribute, translated);
        return;
      }
      mutation.addedNodes.forEach((node) => {
        if (coveredByAddedAncestor(node)) return;
        if (node.nodeType === Node.TEXT_NODE) {
          if (node.parentElement?.closest?.(".monaco-editor, [data-i18n-ignore]") || ["CODE", "PRE"].includes(node.parentElement?.tagName)) return;
          const source = sourceText(node);
          const translated = language === "zh" ? source : translateText(source, language);
          if (node.nodeValue !== translated) node.nodeValue = translated;
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.matches?.(".monaco-editor, [data-i18n-ignore]") || node.closest?.(".monaco-editor, [data-i18n-ignore]")) return;
          applyLanguage(language, node);
          if (node.tagName === "IFRAME") syncIframeLanguage(node, language);
          node.querySelectorAll?.("iframe").forEach((iframe) => syncIframeLanguage(iframe, language));
        }
      });
    });
  });
  observer.observe(targetDocument.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: translatedAttributes,
  });
  observedDocuments.set(targetDocument, observer);
  return observer;
}

function syncIframeLanguage(iframe, language) {
  const translateFrame = () => {
    try {
      // 已接入共通语言层的子应用自己维护原文缓存。父子同时改同一 DOM 会把
      // 上一种译文误记为原文，造成 English -> 日本語 时 iframe 仍停在英文。
      if (typeof iframe.contentWindow?.setLanguage === "function") {
        const parentCatalog = window.WebWindowsI18n?.catalog;
        const childCatalog = iframe.contentWindow.WebWindowsI18n?.catalog;
        if (parentCatalog && childCatalog) {
          ["tw", "en", "jp"].forEach((locale) => {
            if (!parentCatalog[locale] || !childCatalog[locale]) return;
            Object.keys(parentCatalog[locale]).forEach((key) => {
              if (!(key in childCatalog[locale])) childCatalog[locale][key] = parentCatalog[locale][key];
            });
          });
        }
        iframe.contentWindow.setLanguage(language);
        return;
      }
      const frameDocument = iframe.contentDocument;
      if (!frameDocument?.body) return;
      frameDocument.documentElement.lang = ({ zh: "zh-CN", tw: "zh-TW", en: "en-US", jp: "ja-JP" }[language] || language);
      stopObservingDocument(frameDocument);
      observeDocument(frameDocument, language);
    } catch (_) {
      // Cross-origin applications own their language handling.
      iframe.contentWindow?.postMessage({ type: "change-language", lang: language }, "*");
    }
  };
  if (!wiredIframes.has(iframe)) {
    wiredIframes.add(iframe);
    iframe.addEventListener("load", translateFrame);
  }
  try {
    if (iframe.contentDocument?.readyState === "complete") translateFrame();
  } catch (_) {
    iframe.contentWindow?.postMessage({ type: "change-language", lang: language }, "*");
  }
}

function setLanguage(language) {
  if (!languageCatalog[language] && language !== "zh") return;
  localStorage.setItem("lang", language);
  applyLanguageToDocument(document, language);
  window.dispatchEvent(new CustomEvent("webwindows:language-changed", { detail: { language } }));
}

function applyLanguageToDocument(targetDocument, language) {
  if (!targetDocument?.body) return;
  targetDocument.documentElement.lang = ({ zh: "zh-CN", tw: "zh-TW", en: "en-US", jp: "ja-JP" }[language] || language);
  stopObservingDocument(targetDocument);
  observeDocument(targetDocument, language);
  targetDocument.querySelectorAll("iframe").forEach((iframe) => syncIframeLanguage(iframe, language));
}

function setupLanguageControl() {
  if (!localStorage.getItem("lang")) {
    const locale = (navigator.languages?.[0] || navigator.language || "en-US").toLowerCase();
    const initialLanguage = locale.startsWith("ja") ? "jp"
      : (/^zh-(tw|hk|mo)/.test(locale) || locale.includes("hant")) ? "tw"
      : locale.startsWith("zh") ? "zh" : "en";
    localStorage.setItem("lang", initialLanguage);
  }
  const language = localStorage.getItem("lang");
  applyLanguageToDocument(document, language);
  window.setLanguage = setLanguage;
  window.addEventListener("message", (event) => {
    if (event.data?.type === "change-language") setLanguage(event.data.lang);
  });
}

window.WebWindowsI18n = Object.freeze({
  languages: Object.freeze(["zh", "tw", "en", "jp"]),
  getLanguage: () => localStorage.getItem("lang") || "zh",
  getLocale: () => ({ zh: "zh-CN", tw: "zh-TW", en: "en-US", jp: "ja-JP" }[localStorage.getItem("lang") || "zh"]),
  translate: (text, language = localStorage.getItem("lang") || "zh") => language === "zh" ? String(text) : translateText(String(text), language),
  setLanguage,
  apply: applyLanguageToDocument,
  catalog: languageCatalog
});

document.addEventListener("DOMContentLoaded", setupLanguageControl);
