import { listDeveloperTemplates } from "./api-templates.js";
import { deskshadowTemplateDefinition } from "./deskshadow-template.js";

export const TEMPLATE_CATEGORIES = Object.freeze([
  { id: "basics", name: "基础入门", description: "从最小项目和普通应用起点开始" },
  { id: "system", name: "设备与系统", description: "系统对话框与设备能力检查" },
  { id: "data", name: "文件与数据", description: "云文件、笔记和应用专用数据" },
  { id: "collaboration", name: "应用协作", description: "通过公开动作接口连接应用" },
  { id: "media", name: "媒体与完整应用", description: "音频播放与完整编辑器源码" }
]);

export const PREVIEW_STATUS_LABELS = Object.freeze({
  ready: "可直接预览",
  "host-required": "需主机支持",
  partial: "部分能力可预览",
  reference: "源码参考"
});

export function listStudioTemplates() {
  return [...listDeveloperTemplates(), structuredClone(deskshadowTemplateDefinition)];
}

export function filterStudioTemplates(templates, { category = "all", query = "" } = {}) {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return templates.filter((item) => (category === "all" || item.category === category)
    && words.every((word) => [item.name, item.description, ...item.apis, ...(item.permissionIds || [])].join(" ").toLocaleLowerCase().includes(word)));
}
