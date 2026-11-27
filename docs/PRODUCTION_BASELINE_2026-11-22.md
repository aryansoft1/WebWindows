# 生产环境与 Git 基线比对（2026-11-22）

> 历史比对快照；不是当前版本判定入口。后续对齐结果见 [2026-11-26 生产对齐记录](PRODUCTION_ALIGNMENT_2026-11-26.md)。339 个清单路径只代表当时受管发布范围，并非全站；后续入口和依赖可能不在该清单内。

## 范围与保护

- 生产 FTP 清单标记版本：`2026.10.09.1`，列出 339 个受管文件，含 338 条完整性记录。
- 通过只读 FTP 获取 336 个清单文件的内容，另保存线上 FTP 清单；`data/apps/system-apps.json` 只取 SHA-256，不保存内容。
- 未读取 `mail-center/web.config`，因为它可能含服务器配置或密钥；该文件不参与内容比较或 Git 同步。
- 生产快照和逐文件 SHA-256 表位于 E 盘忽略目录：`E:\Work\aryansoft-ai\YayuanWebsite_Win11\.deployment-backups\production-audit-20261122\`。完整逐文件数据见 `production-vs-git.csv`。
- 本记录只描述差异；没有改动应用代码、分支或生产环境，也没有上传。

## 基线结论

生产环境的发布标记并不代表线上所有文件都对应清单哈希：**102 个线上文件的实际字节与线上清单登记的哈希不同**；235 个匹配，线上清单自身没有自校验记录，另有 1 个敏感配置未读取。差异文件集中在 `assets`（37）、`admin_api`（13）、`SystemManager`（11）、`cloud`（10），还涉及天气、窗口、菜单、APlay、登录、设置及多个入口页。代表路径包括：

- `assets/js/main.js`、`assets/js/system-session.js`、`assets/js/taskbar-experience.js`
- `assets/css/main.css`、`assets/css/desktalk.css`、`assets/css/settings.css`
- `cloud/browser/files.asp`、`cloud/browser/private-files.asp`、`cloud/browser/openResource.asp`
- `admin_api/deleteDatacenter.asp`、`admin_api/getDatacenters.asp`、`SystemManager/assets/js/datacenter.js`
- `dist-weather/weather-widget.global.js`、`dist-window/window-manager-widget.js`、`dist-menus/desktop-menus.global.js`
- `index.html`、`settings.html`、`dreama.html`、`aplay.html`

哈希不一致证明“线上实际内容与清单记录不同”，本身不能证明每个文件在时间上都是更新版本；应以本次取得的线上字节为内容基线。

另将相同线上字节与 GitHub `origin/main` 所带清单（`2026.11.01.1`）的 338 条哈希记录比较：**236 匹配、101 不匹配、清单自身 1 条无哈希**，另有敏感配置未读取。因此远端 `main` 的发布清单日期较新，且比线上 FTP 清单多匹配 1 个文件，但不能据此认定线上全部内容等于远端 `main`。

| 对比对象 | 清单/提交基线 | 与线上实际内容的结果 |
|---|---|---|
| E 盘根仓库本地 `main` | `7e2b0bd`；清单 `2026.09.28.12` | 174 相同、163 不同（含可变应用目录）、缺少 `assets/js/sysinfo-i18n.js`；排除可变目录后为 162 个内容差异 |
| E 盘根仓库 `origin/main` | `9737b09`；清单 `2026.11.01.1` | 文件树比较：36 相同、68 不同（含可变应用目录）、234 个可比较线上路径缺失；清单哈希比较：236 匹配、101 不匹配 |
| 当前工作区提交 `HEAD` | `c626fda`；清单 `2026.09.28.12` | 211 相同、118 不同（含可变应用目录）、缺少 9 个线上 Monaco/Developer Studio 资源 |
| 当前工作区文件 | 分支 `codex/webwindows-automotive-mvp` | 260 相同、68 不同、缺少上述 9 个资源；可变应用目录和敏感配置未纳入该项 |

本地 `main` 与远端 `origin/main` 还存在历史分叉：本地相对远端为 343 个独有提交，远端有 2 个本地没有的提交。远端清单标记日期较新，但 Git 树只含 104/339 个线上清单路径；不能据此把远端清单版本当成完整的线上源代码，也不应整条合并或强推。

逐文件 SHA-256 证据表（339 行）保存在忽略的快照目录：`production-vs-git.csv` 比较线上实际字节与本地 `main`、`origin/main`、当前提交及工作区；`production-vs-origin-manifest.csv` 比较线上实际字节与远端 `main` 清单哈希。

当前工作区缺少的 9 个线上资源为：

- `dist-developer-studio/assets/cssMode-CnOg0bur.js`
- `dist-developer-studio/assets/deterministic-builder-D5B_uga0.js`
- `dist-developer-studio/assets/entry-DgBfoI8G.js`
- `dist-developer-studio/assets/htmlMode-BpT7noKD.js`
- `dist-developer-studio/assets/jsonMode-BDdpFM2J.js`
- `dist-developer-studio/assets/lspLanguageFeatures-BaOBOmE6.js`
- `dist-developer-studio/assets/monaco-runtime-D4730T7L.js`
- `dist-developer-studio/assets/tsMode-LWAdGrsf.js`
- `dist-developer-studio/assets/workers-Dure_1W5.js`

以上“不同”是逐文件 SHA-256 内容差异，不等同于整文件可直接覆盖。后续要更新 `main` 时，应先针对具体差异审阅并保留非冲突改动；可变应用目录、敏感配置及未提交的其他任务不应混入。

## 复核范围

本记录完成的是线上字节、发布清单和 Git 文件树的比较；尚未检查具体运行时行为，也没有重新验证云资料登录状态或云文件 API 代理问题。它们不应由本次哈希结果推断。

## 版本标记核对

当前没有一个版本号能够证明与最近会话的完整代码状态一致：

- 线上：`releaseVersion=2026.10.09.1`，`previousReleaseVersion=2026.10.07.2`。
- GitHub `origin/main`：`2026.11.01.1`，上一版标记为 `2026.10.09.1`；其清单哈希与线上实际 236 项匹配、101 项不匹配，且 Git 树缺少大量线上受管文件。
- E 盘本地 `main`：`2026.09.28.12`；其最新提交为 `7e2b0bd`（10 月 4 日）。
- E 盘当前工作树：未提交的 `deploy/ftp-manifest.json` 标记为 `2026.10.05.1`，上一版为 `2026.10.04.1`；该文件本身已有其他任务的 82 行差异，本次没有改它。
- E 盘最新根仓库提交是 `c626fda`（11 月 12 日，“Add localized desktop planner”），但该提交中的清单仍是 `2026.09.28.12`。先前会话记录还提到 11 月 17 日的开发者中心/开发者工具任务；当前可用 Git 状态无法证明这些会话的全部改动对应哪个单一发布号。

生产端 `api/release-version.asp` 与 `api/mobile-version.asp` 都读取 `deploy/ftp-manifest.json`；系统信息页显示该清单的当前版和上一版。因此“上一版本”是有意保留的发布历史，不是应删除的重复标记；`catalogVersion`、向导内容版本和 SDK 版本也各自代表不同子系统，不能统一替换成产品发布号。

**本次没有清除或改写运行时版本字段。** 单独改 `releaseVersion` 会影响系统信息页和移动端版本接口，却不能修复 101 个线上哈希差异；直接改 `previousReleaseVersion` 也会抹掉真实发布历史。安全做法是先选定需要纳入的最新会话改动，以生产字节为基线完成文件合并，再一次性生成校验正确的新清单，并把当前线上版本记为上一版。
