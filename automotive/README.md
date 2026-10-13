# WebWindows Automotive · 首个开发版本

独立入口 `/automotive/` 承载 WebWindows 的车载交互模式。首页、问道导航和驾驶限制使用专门的车载布局；驻车工作空间复用当前 WebWindows 桌面、应用注册表、任务栏、窗口及虚拟桌面。

## 本地运行

在规范工作区 `E:\Work\aryansoft-ai\YayuanWebsite_Win11` 执行：

```powershell
node tools/static-server.mjs 4180
```

浏览器打开 [http://127.0.0.1:4180/automotive/](http://127.0.0.1:4180/automotive/)。需通过 HTTP 同源服务运行；直接双击 HTML 的 `file:` 协议不支持此 ES module 入口及其桌面适配器。

当前实现的车辆信号全部来自本地模拟器。浏览器、URL 参数、网页消息及保存的演示状态均不构成真实车辆授权或可信车辆信号。没有连接真车、控制车辆、授予硬件能力或部署生产环境。

## 模拟器操作

1. 打开入口后默认显示行驶首页：问道车载演示地图、车辆卡、模拟媒体卡和动态信息卡。
2. 点击右上角「车辆模拟器」→「安全驻车」，进入真实 WebWindows 驻车桌面。可打开多个窗口或切换虚拟桌面。
3. 再选「模拟行驶」「等待红灯」或「倒车」，立即返回驾驶界面；再次安全驻车，原窗口仍在。
4. 选择「接口失联」「状态过期」「数据异常」，验证受限状态；选「恢复连接」恢复有效演示信号。
5. 可独立调节挡位、速度、驻车制动、电量、点火和连接状态；也可模拟定位/路线不可用。
6. 底部六个入口均有实际演示响应：导航选择三个模拟目的地；音乐播放/切歌；电话模拟来电；语音触发三条演示指令；空调调整模拟温度、风量和 A/C；设置调整显示偏好。没有真实麦克风、电话或车辆命令。

中文、英文、日文，km/mile，左舵/右舵和深/浅主题可在模拟器中测试；普通设置中的语言、单位和驾驶位置仅驻车可改。模拟器和调试句柄仅在 loopback HTTP(S) 主机启用；非本机来源默认失联受限，不凭持久化状态开放桌面。

## 状态和交互边界

| 状态 | 条件 | 可用交互 |
| --- | --- | --- |
| 驻车 PARKING | 本地可信模拟适配器、有效且新鲜的连接信号、P 挡、速度 0、驻车制动开启 | 车载导航与媒体会话、真实 WebWindows 工作空间、完整问道应用入口 |
| 行驶 DRIVING | 信号有效但未同时满足上述驻车条件；包括 D 挡速度 0 | 简洁导航、基本媒体操作；复杂设置及桌面操作受限 |
| 受限 RESTRICTED | 未信任、断开、过期、格式异常、未知挡位或 P 挡非零速度等矛盾状态 | 保留必要提示和驾驶 Shell，阻止驻车工作空间 |

限制须同时由状态服务和动作调度执行，不能仅以隐藏按钮代替。切换到行驶或受限状态时，先关闭驻车交互边界，再采集桌面元数据。模拟器只用于验证这些状态转换；真实信号来源、有效期和原生宿主认证留待 Native Bridge 阶段实现。

## 架构

入口和 `app.mjs` 负责页面组合与动作调度；组件绘制图标及问道演示地图；服务管理模拟车辆状态、驾驶限制、导航和媒体状态。适配器隔离实际 WebWindows 桌面与未来宿主能力。界面依赖经过服务校验的状态，不直接把任意网页消息当作车辆信号。

`MockVehicleAdapter → VehicleStatusProvider → AutomotiveModeManager → Shell` 是唯一模式决策链。Provider 拒绝不完整、非有限数值、过期和矛盾状态；Mode Manager 不将「速度为 0」等同于安全驻车。驾驶界面不属于现有虚拟桌面之一，而位于整个桌面环境之外。

问道车载 UI 使用 `NavigationAdapter` 统一状态；已调查现有 `WebWindowsNavigation` 的 search/nearby/route 公共接口，保留可选 provider 接入点，默认不联网。本阶段以模拟坐标、路线、转向及定位故障完成闭环。地图相机按屏幕与覆盖面板计算视区，缩放保持车位可见。现有 APlay 没有可靠的公共播放控制接口，因此 `MockMediaAdapter` 明确模拟状态、不伪称实际播放。驾驶导航/媒体会话不因桌面切换而重建。

`ParkingDesktopAdapter` 将 `/index.html?automotive=1` 加载到单个持久同源 iframe。驻车时展示它，离开驻车时立即设为 hidden/inert，保留 iframe 及应用实例。父级样式保留隐藏 iframe 的布局尺寸，避免桌面因零尺寸重排。车载 CSS 使用 `html.ww-automotive-parking` 选择器，按需注入驻车文档。

恢复、新窗口及尺寸变化时，适配器将所有工作区的窗口几何约束到当前视口，并通过原有 `persistWindow()` 保存；不改变最小化、最大化或活动桌面状态，零尺寸时不写入。浏览器 BFCache 返回会刷新车辆信号并恢复唯一计时器，不重复推进导航/媒体。

实际桌面仍使用其既有 `webwindows.workspaces.v1` 存储和恢复流程。`AutomotiveSessionManager` 只在 `webwindows.automotive.session.v1` 保存白名单元数据：桌面、窗口、应用 ID，窗口位置和尺寸、层级及最小化/最大化状态。它不复制页面内容、URL、用户身份或凭据，不手工改写共享工作空间存储。

桌面适配器接口：

```js
new ParkingDesktopAdapter({ frame, storage, namespace, onReady, onError });
adapter.ensureLoaded();        // Promise
adapter.show();                // 立即显示并解除 inert，返回加载 Promise
adapter.hide();                // 立即隐藏并设 inert，返回采集 Promise
adapter.capture();
adapter.launch(appId);
adapter.retry();               // 仅重载桌面 iframe，保留车载 shell 与导航状态
adapter.getSessionSummary();   // ready/counts/active IDs/capturedAt/saved
adapter.dispose();
```

## 复用接口的源码证据

以下路径均相对仓库根目录；现有生产文件仅被读取和复用，本阶段不修改或上传它们。

| 源文件 | 现有接口与用途 |
| --- | --- |
| `index.html` | WebWindows 桌面、开始菜单、任务栏，载入正式桌面运行时 |
| `webwindows-vue/src/entry-window-manager.js` | 挂载 `#window-root`，暴露 `openWindow` 等旧 API，发送 `ww-wm-ready`，自动执行 `restoreOpenWindows()` |
| `webwindows-vue/src/stores/workspaceManager.js` | `WebWindows.workspaces`；`getSnapshot()`、`getWorkspaces()`、`getActiveWorkspace()`、`getWorkspaceWindows()`、`switchWorkspace()`、`captureWorkspaceScene()`、`persistWindow()`、`restoreOpenWindows()` |
| `assets/js/app-registry.js` | `WebWindows.apps.ready()` 和 `launch(appId)`；复用应用安装与启动规则 |
| `assets/js/main.js` | 桌面启动完成后发送 `webwindows:session-ready` |
| `assets/js/taskbar-experience.js` | `WebWindows.taskView.open()`，现有任务视图 |
| `assets/js/auth-session.js` | `WebWindowsAuth.getState()`、`getUser()`、`refresh()`，现有会话状态 |
| `assets/js/keyboard-core.js` | `WebWindows.keyboard.setVisible(false)`，离开驻车时可收起键盘 |
| `assets/js/device-api.js`、`assets/js/system-session.js` | 原生桥访问限于可信顶层页面；驻车 iframe 使用 Browser Runtime |
| `data/apps/system-apps.json` | 问道 `webwindows.system.navigation`；设置 `webwindows.system.settings`；Write `com.aryansoft.webwindows.write`；APlay `com.aryansoft.webwindows.aplay` |
| `ai/knowledge/mobile-android.md` | Android Host 承载同一 Web 界面；能力必须读取 Device API capabilities |

`getSnapshot()` 采集内存状态但本身不落盘。适配器在检查点调用 `captureWorkspaceScene()` 和每个窗口的 `persistWindow()`，随后取得快照。窗口恢复由现有入口自动执行一次，适配器不重复调用恢复方法。离开驻车时收起 WebWindows 键盘，并暂停同源应用文档中的音视频；同源文档的晚播放和晚加载 iframe 也受暂停守卫约束，不关闭应用窗口。跨源媒体不能由 Web 适配器强制停止，仍需未来可信宿主的媒体/网络策略。当前规范工作区只有 `android-keyboard` 模块，未包含 Android Host 主应用源码。

## 本阶段文件范围

新增文件：

- `automotive/index.html`
- `automotive/app.mjs`
- `automotive/i18n.mjs`
- `automotive/styles/automotive.css`
- `automotive/styles/parking.css`
- `automotive/components/icons.mjs`
- `automotive/components/map.mjs`
- `automotive/adapters/desktop.mjs`
- `automotive/adapters/navigation.mjs`
- `automotive/adapters/media.mjs`
- `automotive/services/vehicle.mjs`
- `automotive/tests/vehicle.test.mjs`
- `automotive/tests/navigation-media.test.mjs`
- `automotive/tests/browser-smoke.mjs`
- `automotive/tests/compatibility-smoke.mjs`
- `automotive/tests/desktop-boundary.test.mjs`
- `automotive/tests/map-camera.test.mjs`
- `automotive/README.md`

修改此前本任务的 `webwindows-car-preview.html`：作为兼容快捷入口跳转到 `/automotive/`，不再承载旧模拟页面。其它现有生产文件未修改。本阶段无 FTP 上传、无生产发布、无现有生产入口变更。Native Bridge 的可信握手、车辆状态接口和能力授权契约在后续阶段实现，当前模拟能力不得被描述为原生能力。

## 演示范围与已知限制

- 本地静态服务不执行 ASP。云资料、账号及其它依赖服务端的应用可能不可用，桌面和应用窗口本身仍由真实 WebWindows 运行时提供。
- 同一页面内切换车载首页与驻车桌面时保留现有 iframe，因此保留当前窗口及其内存内容。刷新或重启后仅按已有应用/工作空间能力恢复，不保证恢复未保存编辑内容。
- 问道本阶段使用虚构的演示地图、地点、路线和车辆位置；不调用真实地图、交通、费用或导航服务，不作为真实行车指引。
- 完整问道桌面应用可从驻车导航入口启动；其现有地图供应商和本阶段车载模拟路线不会自动双向同步，真实供应商接入及导航会话桥接属于下一阶段。
- 媒体为模拟播放器状态，当前没有实际音频输出。
- 浏览器内无法证明真实车速、挡位、驻车条件或车辆身份。真实接入必须通过未来受控宿主桥取得经过验证的信号。
- 本阶段是非安全关键研发原型，不替代原车仪表/安全系统；前端限制不是安全认证。没有验证 Android 实机、设备重启、跨源播放控制或应用崩溃后的内容恢复。

## 阶段记录与验收

| 阶段 | 实现及已获得证据 |
| --- | --- |
| A 架构调查 | 确认实际桌面、App Registry、窗口/虚拟桌面恢复、问道公共接口及原生桥的顶层访问边界；不复制桌面核心 |
| B 独立入口 | `/automotive/`、专用 Driving Shell、品牌标识、地图主区、信息卡、六入口 Dock；浏览器入口加载通过 |
| C 模拟数据 | 规范化车辆 Provider、开发模拟器、导航/媒体适配器；服务层 16/16 测试通过 |
| D 模式切换 | PARKING/DRIVING/RESTRICTED 门控；D 挡零速、制动解除、失联/过期/异常等浏览器检查通过 |
| E 停车桌面 | 单个持久同源 iframe 复用现有桌面和应用；启动/媒体边界 6/6、窗口几何新增 2/2 内存测试通过 |
| F 会话恢复 | 两个真实桌面窗口经过 25 次快速模式切换保留原实例；刷新各恢复一次、不重复；导航/媒体会话保留 |
| G 尺寸与回归 | 首轮浏览器 28/28；兼容性首轮 14/15，唯一窄屏窗口问题修复后专项 2/2；地图相机 3/3（420 几何组合）通过 |

首轮覆盖 1920×720、1920×1080、1280×720、1024×768、800×1280，中英日、单位/舵位、六入口、地图缩放、模拟导航/媒体、状态异常及窗口保留/刷新。新增兼容性验证通过普通 PC/平板入口样式隔离、真实触屏 tap、EN/JA 五尺寸控件触达、既有 `jp` 语言兼容、英制短距、跨虚拟桌面保留、缺失应用拒绝、同源嵌套媒体晚播放/键盘暂停、设置动作门控及 BFCache 唯一计时器恢复。发现的窄屏恢复缺陷修复后，仅复验该项及相关竖屏边界，2/2 通过：1024 横屏中窗口完整可操作，800 竖屏不遮挡任务栏。未重复全项目测试。

地图相机的 420 个组合覆盖 3 个目的地、7 个进度、4 个缩放和 5 个尺寸，检查车标不被面板覆盖、默认视图终点可见及宽高比正确；最终 1920×720 画面另经一次视觉核对。Windows Chromium 的平板尺寸/触屏仿真通过，不等同于 Android 实机验收。

可复现的针对性命令（需先启动本地服务）：

```powershell
node --test automotive/tests/vehicle.test.mjs automotive/tests/navigation-media.test.mjs
node --test automotive/tests/desktop-boundary.test.mjs automotive/tests/map-camera.test.mjs
node automotive/tests/browser-smoke.mjs
node automotive/tests/compatibility-smoke.mjs
# 仅在修复相关窗口几何后定点复验，不重复其它项目：
node automotive/tests/compatibility-smoke.mjs --parking-geometry-only
```

测试创建独立浏览器上下文，阻止外部和变更请求；窗口、虚拟桌面及存储随上下文关闭清理。内存测试不写文件，临时视觉核对截图在查看后删除。没有修改用户现有窗口、数据库、生产状态或已验证备份。

## 下一阶段

优先确定并单独审核可信 Native Vehicle Bridge 的权限、信号新鲜度、生命周期和媒体强制限制契约；随后接入问道可配置地图供应商与真实导航会话、可靠媒体公共控制接口，以及 Android 实机触控/性能和宿主安全策略验证。未经这些工作，不将本原型用于真实道路驾驶。
