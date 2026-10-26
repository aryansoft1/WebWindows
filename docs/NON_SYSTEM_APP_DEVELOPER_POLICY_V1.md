# WebWindows 非系统应用开发模式规则 v1

## 目的与适用范围

本规则要求所有 type=application 功能，不论作者、发布者或是否由管理员创建，都经过与普通开发者相同的 WebWindows Developer Studio、SDK、验证、审核和 PublishedRelease 链路。只有明确标记为 type=system 且由平台登记为 sourceType=system 的第一方系统功能可走系统应用流程。管理员权限本身不是设备、Shell 或 Native API 权限。

机器可读来源为 data/sdk/non-system-app-developer-policy-v1.json。Manifest 结构、公共 API、运行时兼容、权限和包限制继续分别以 manifest-v2.schema.json、webwindows-public-api-v1.d.ts、runtime-compatibility-v1.json、permissions-v1.json、package-runtime-policy-v1.json 为准；本文件不复制这些规范。

## 新应用强制条件

1. Source Manifest 必须是 Manifest v2，type 必须为 application，sdk.apiVersion 必须为 "1"；安装来源只能是 repository，窗口模式只能是 iframe。
2. 项目只能通过 WebWindows Developer Studio 的 Snapshot → Validate → Build 输入模型生成；ZIP 根目录的 manifest.json 是唯一权威来源。
3. 代码只能使用 webwindows-public-api-v1.d.ts 中的稳定公共 API 及明确登记的正式扩展。当前新增扩展是 webwindows-function-services-v1.d.ts，其实现范围仍由 Function Services 契约限定为 Studio Preview。WebWindowsNative、NativeAdapter、parent.WebWindows、Shell 私有对象、系统功能特权标记和超权限均禁止。
4. 无权限声明等同拒绝。声明权限不等于授权；只有权限、Runtime capability、Broker 方法和已验证包会话同时满足时，能力才可用。
5. 新应用必须成为 sourceType=developer-release 且 releaseBinding=verified 的 PublishedRelease。管理员目录编辑不能替代开发者提交与审核。
6. 浏览器原生 API 只有在 Package Runtime Policy 和兼容性基线明确支持、且无需越过隔离边界时才可用。静态扫描是辅助检查，不是完整安全分析。

## 生产目录现状审计（2026-10-24）

当时从生产功能目录读取到 21 个条目：13 个 system、8 个 application。八个普通应用均无 package、sourceType、release binding 或目录权限声明；其 entry 是直接网页入口。生产 HTML 和同源脚本合计检查 16 个文件。此段保留历史审计事实，最新可用性基线以下文 2026-10-27 核对为准。

扫描未发现这八个应用引用 WebWindowsNative、NativeAdapter、parent.WebWindows 或 Shell 私有对象。因此没有证据表明它们直接调用了 Native 私有 ABI；但它们不是 Developer Release，也不运行在当前 ZIP Package Runtime 的同一约束下，不能据此认定 Developer Mode 合规。

| 应用 | 已观察到的 API / 浏览器能力 | Developer Mode 缺口及迁移方向 |
| --- | --- | --- |
| APlay | WebWindows.fileDialog.open；localStorage、fetch；页面加载 Tailwind/jsDelivr CDN | 公共 fileDialog 尚未由生产 Package Runtime Broker 向隔离包提供；CDN 与网络不符合当前离线包策略；持久偏好需要受支持的应用存储方式。 |
| Dreama | 未检测到 WebWindows API、浏览器存储或网络引用 | 最接近纯 Web 可移植项目；仍需建立 v2 Source Manifest、离线包及审核后的 Release，不能继续以新直接网页入口发布。 |
| Sheet Editor | WebWindows.fileDialog 的 open/read/save/write/saveBlob；CDN/unpkg；fetch；区域/语言脚本使用 localStorage | 依赖文件 Broker、离线 vendoring 与有明确隔离语义的偏好/文档存储。 |
| Write Editor | WebWindows.fileDialog 的 open/read/save/write/saveBlob；CDN；fetch；区域/语言脚本使用 localStorage | 与 Sheet Editor 相同；不能只加 Manifest 就迁移。 |
| Slide Editor | WebWindows.fileDialog 的 open/read/save/write/saveBlob；CDN；fetch、localStorage | 需要文件 Broker、依赖本地化和存储隔离。 |
| 高级计算器 | 无 WebWindows API；localStorage | 不需要设备权限；需先确认隔离包中的数据持久化方案，再转为 v2 Developer Release。 |
| 出埃及记 | 无 WebWindows API；IndexedDB、fetch、XHR、WebSocket；资源含约 54 MB .pck、约 9 MB .gz 及 AudioWorklet | 明确超出当前 30 MiB、扩展名、网络和 Worklet Package Runtime Policy；需先决定正式 Runtime 扩展/离线资源格式，不能放宽检查绕过。 |
| Graphics | WebWindows.fileDialog；IndexedDB、localStorage、fetch；另有受限 Graphics Application Actions 桥 | 文件 Broker、持久化和 Application Actions 都需要与生产 Broker 同形的授权会话；当前不可用的 Broker 不应由普通同源入口代替。 |

扫描对压缩 bundle、动态属性访问、计算 URL 的覆盖有限；fetch/XHR/WebSocket 命中只表示存在调用，不能单凭静态扫描判定具体 URL 或数据流。每个迁移仍需逐项审查源代码和功能回归。

## 生产基线对齐（2026-10-27）

按用户要求以线上为准，通过 FTP 读取 data/apps/system-apps.json，并与线上 api/function-catalog.asp 的应用 ID、版本和 entry 交叉核对。两者一致：22 个条目、13 个系统应用、9 个普通应用；Catalog 版本为 2026.10.24.3。静态源文件 SHA-256 为 d3bfc9ee4e86a272bead99d12d2112da2c86c857a440ea2221fe3f715299b2a1。

与旧清单相比，Graphics 已在线运行 2.2.0，entry 为 apps/graphics/dist/index.html?v=2.2.0；桌影 com.aryansoft.deskshadow 0.1.0 的 entry 为 developer-samples/zhuoying-deskshadow/index.html。机器清单已记录这些真实在线条目，不将线上已有行为回退到旧分支。九个条目仍没有 Package/Release 绑定，全部只属于 legacy-unverified 迁移范围；记录存在不等于通过审核或获得 Runtime 权限。

本轮比对确认：Studio 全局样式、App Registry、权限和 Validator 规则的本地差异均对应本任务的最新修改；公共类型、Manifest v2 schema、包策略、兼容基线、Preview Host 和 Cloud FileDialog 的线上内容与本地一致。三个新增 Function Services/开发模式规范文件尚未在 FTP 上出现。本地已有的多语言入口缓存更新保留，不由本轮覆盖。未上传任何生产文件。

线上 data/config/runtime-features-v1.json 的 FTP 读取返回目录拒绝，未重试、未修改该配置，也不把本地 false 推定成此次已确认的远端配置值。

## 旧版条目与管理后台边界

当前九个已观察到的生产条目作为 legacy-unverified 迁移基线保留，不授予新的信任或权限。这次按线上事实调整基线不构成未来新增直连应用的许可。基线外新增 type=application、改变旧条目 entry/version、或通过管理员目录写入新普通应用，都必须转入 Developer Release；不能创建新的 legacy 例外。系统应用登记只用于 type=system。

用户侧 App Registry 只是展示来源状态，不能建立包信任。服务端 ZIP Validator、管理员目录写接口、公开 Catalog 和 Runtime 都必须共同拒绝不符合上述契约的新普通应用。Production Broker feature gate 不因本规则启用。

**管理员写入口的强制执行仍需部署侧验证。** 2026-10-24 审计时，`admin_api/functionCatalog.asp` 通过字符串检查阻挡 `sourceType=developer-release`、PublishedRelease/Package 信任字段，但没有结构化验证 `apps[]`，也没有强制新 `type=application` 必须具有已验证 Release，存在绕过 Studio/Developer Center 写入直接网页应用的路径。本轮静态基线对齐未重新审计或改动该 ASP，不能据此宣称现生产状态已关闭此问题。Studio 和客户端 App Registry 的校验不能替代服务器授权；需以服务端结构化目录解析、exact legacy baseline/PublishedRelease 绑定及对抗测试验证执行效果。

## 平台能力缺口与实施顺序

- 生产 Package Runtime 当前没有向隔离包提供完整稳定 Public API Broker；已有同源 WebWindows.fileDialog 不能自动等同于沙箱内可调用。
- permissions-v1.json 明确只有有限的 source-declarable 权限；文件访问、应用存储、网络均不能通过添加未登记权限字符串绕过。
- 当前生产目录有九个未绑定 Release 的直接网页普通应用。必须有逐个迁移、回归和审核计划；迁移完成后才能移除旧版基线例外。
- 2026-10-24 获取的生产 FTP 基线中，Developer API 源与工作区源码不同，且预期路径未找到 WebWindows.DeveloperPackageValidator.exe。本轮未重查服务器执行文件，因此本地规则/测试不能宣称已经在生产提交端强制执行；部署前仍需核实服务器配置与实际执行链路。

## 后续开发支持与目录漂移

Function Services v1 已在本地 Studio Preview 接入系统对话框、会话资源句柄云文件读写和按可信项目 UUID 隔离的 appData。详见 WEBWINDOWS_FUNCTION_SERVICES_V1.md。生产 Package Runtime 尚未接入此扩展，不能因此把现有网页入口认定为已完成迁移。

原八应用基线回归曾因桌影和 Graphics 更新而拒绝通过。2026-10-27 已根据真实线上目录完成显式对齐，测试接受当前观察到的九应用清单，并继续验证：额外新增的直接应用、未登记的 entry/version 改变仍被拒绝。所有旧条目仍需迁移到正式 Developer Release，不能由更新清单获得信任。
