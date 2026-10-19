# 出埃及记网页版测试包 0.1.0

包含当前游戏的四十章内容与已有素材。操作为方向键移动、空格互动、Esc 暂停、M 地图、I 任务物品。当前测试版以电脑键盘操作为主，不等同于手机触屏版本。

## 运行与安装

不能双击 HTML 运行。将本目录放到 HTTP/HTTPS 静态服务器上，打开 `index.html`。首次点击“进入游戏”加载资源并启用声音；点击游戏画面恢复键盘焦点。

本机工程可双击 `Play-Web-F.cmd` 启动预览服务器，再访问 `http://127.0.0.1:4189/`。关闭该终端即可停止本地预览。

WebWindows 接入目录为 `apps/exodus/`，应用 ID 为 `com.aryansoft.webwindows.exodus`。生产应用目录已登记后，在功能中心的“游戏”分类查找“出埃及记”，点击“添加”，随后从桌面、开始菜单或功能中心打开。

移除时默认保留浏览器存档。勾选“同时删除此浏览器中的游戏存档、截图和设置”后，再点击“删除数据并移除”才会清理本浏览器内该游戏的全部数据；该操作无法撤销。请先关闭此浏览器中所有游戏窗口。清理使用独占锁，不会在游戏正在写入数据时执行，也不会删除同一数据库内其他游戏的数据。Windows 版与其他设备的数据不受影响。

这是平台自有的静态托管应用。不要把本 ZIP 作为 Developer Center 第三方沙箱包提交：该通用沙箱的体积限制及 WebAssembly 策略不适用于 Godot 完整游戏。

## 存档、声音与画面

存档和设置保存在当前浏览器、当前站点的 IndexedDB 中，包含三个存档槽与存档截图。与 Windows 版独立，暂不提供云同步或自动迁移。清理站点数据或使用无痕模式会影响保存。执行保存后稍候再关闭窗口，让浏览器完成写入。

网页版使用 WebGL 2 兼容渲染、单线程导出，不需要在整个 WebWindows 网站启用跨源隔离。使用最新版 Edge、Chrome 或 Firefox。全屏受浏览器权限控制；如果嵌入窗口不允许全屏，请最大化 WebWindows 游戏窗口。

`web.config` 只配置本目录的 IIS MIME 类型、引擎压缩响应和缓存策略，不改变站点根配置。引擎为无损预压缩的 `index.engine.gz`，须以 `Content-Type: application/wasm` 和 `Content-Encoding: gzip` 提供；PCK 文件以 `application/octet-stream` 提供。压缩解码后的引擎与原始导出逐字节一致。IIS 使用随包的 `web.config`；其他服务器也须设置相同响应头，不能将压缩文件作为未编码的普通二进制发送。正式托管建议 HTTPS。

中文字体为 Noto Sans CJK SC，来自 notofonts/noto-cjk，按 SIL Open Font License 1.1 分发，授权全文见 `FONT-LICENSE.txt`。

## 重建

在工程目录执行 `node tools/prepare_web_runtime.cjs`，然后 `node tools/build_web.cjs --integrate`。构建、下载、临时目录、Godot 数据与日志均限制在工程的 F 盘目录。`--integrate` 将最终运行文件复制到 E 盘的 WebWindows 标准工作区，不执行上线。

本包的启动、输入、字体和浏览器存档验证不代表四十章均已完成手工剧情、视觉及可玩性验收。
