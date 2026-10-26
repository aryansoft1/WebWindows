# WebWindows Function Services v1

本扩展为普通功能项目补齐云文件、系统对话框和应用专用数据服务。机器契约是 data/sdk/function-services-v1.json，新增类型来自 data/sdk/webwindows-function-services-v1.d.ts；原 Public API v1 类型和 Native Bridge v1 保持原样。

## 当前支持

Studio Preview 使用现有 Capability Broker v1 envelope、会话绑定和 MessagePort 路径。Battery 的旧注册表与生产实现不变。新增服务没有接入 Production Package Runtime；本地生产开关保持 false，发布端不能把这些声明等同于已授权能力。2026-10-27 线上基线核对时，该开关配置的 FTP 路径被拒绝读取，未重试或覆盖，不能将本地值当作此次已确认的远端值。

| API | 声明权限 | 实际支持条件 |
| --- | --- | --- |
| WebWindows.dialog.alert / confirm / prompt | ui.dialogs | 主机提供正式 dialog 公共 API；标题固定带项目名 |
| WebWindows.appData.get / keys | app.data.read | 浏览器 IndexedDB 可用 |
| WebWindows.appData.set / remove / clear | app.data.write | 同上；仅自己的可信项目 UUID 分区 |
| WebWindows.fileDialog.open | cloud.files.open | 主机确认后调用正式云文件选择器 |
| WebWindows.fileDialog.save / saveBlob | cloud.files.save；写入另需 cloud.files.write-selected | 主机确认后选择保存位置 |
| WebWindows.fileDialog.read / readWithRevision | cloud.files.read-selected | 仅当前会话选择器返回的资源句柄 |
| WebWindows.fileDialog.write | cloud.files.write-selected | 当前会话可写私有资源；已知 revision 必须匹配 |

appData 值是 JSON；单值最多 8 KiB、最多 256 个 key、分区配额 1 MiB。project UUID 由可信控制器指定，manifest.id 相同不会共用数据。停止 Preview 保留数据，删除项目会清理自己的数据；浏览器存储损坏时会告知清理失败。IndexedDB 不可用时返回 storage-unavailable，不切换到不受控的全局存储。

云文件单个最多 16 MiB、会话缓存/上传合计最多 32 MiB、句柄最多 32 个。文件以 8 KiB 分块发送，每条请求继续受现有 16 KiB envelope 限制。开发代码只收到安全的文件名、scope、大小、revision 和 opaque nodeId；真实 path、读写 URL、provider identity、cookie 均留在可信服务端。filedialog.* / appdata.* 是协议 method id，应用仍调用驼峰形式的公开 API。

未声明权限、未知方法、伪造资源、修改 scope、跨会话请求、重复 requestId、超额请求都拒绝。停止/重载/过期撤销句柄、上传缓冲和未完成请求；撤销后延迟到达的同意不能触发新主机操作。已经发送给主机的操作无法保证撤回，其迟到结果会丢弃。诊断只记录方法、权限、决策及标识，不记录文件内容、输入值或 URL。

dialog.close 暂不转发，避免一个项目关闭其他主机对话框。网络代理、设备目录存储、AI Host、任意终端和大游戏资源 Runtime 不在此扩展中。

## 模板与应用迁移

全部 9 个模板统一在 template-catalog.js 分类和筛选，选择器展示权限与预览状态：

| 分类 | 模板 |
| --- | --- |
| 基础入门 | Hello WebWindows、计算器应用起点 |
| 设备与系统 | 设备能力面板、系统对话框表单 |
| 文件与数据 | 云文件导入与编辑、应用数据与偏好 |
| 应用协作 | Graphics 应用动作 |
| 媒体与完整应用 | 云文件音频播放器、桌影媒体编辑器 |

APlay 类应用可复用云文件音频模板；办公编辑器可复用 revision-aware 云文件流程；计算器可用 appData 替换共享 localStorage。它们仍需分别完成依赖本地化、接口迁移和回归，不能仅凭模板生成就宣称生产迁移完成。Graphics 动作仍需已授权应用会话；桌影标为源码参考，WebCodecs、模块和 AI Host 有额外条件。Exodus 的大资源/Worklet/网络限制没有通过扩大此接口绕过。
