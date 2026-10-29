export const DESKSHADOW_TEMPLATE_ID = "deskshadow-editor";

export const deskshadowTemplateDefinition = {
  id: DESKSHADOW_TEMPLATE_ID,
  category: "media",
  previewStatus: "reference",
  permissionIds: ["cloud.files.open", "cloud.files.read-selected", "cloud.files.save", "cloud.files.write-selected"],
  name: "桌影媒体编辑器",
  description: "将在线试用版完整复制为 Studio 项目，包含剪辑模板库、程序生成样例、素材替换、时间线与 MP4 导出源码。",
  apis: ["WebCodecs", "fileDialog.open", "fileDialog.saveBlob", "ai.desktalk-assist"],
  preview: "完整源码参考。云文件服务已接入预览；WebCodecs、模块和 AI Host 仍受当前 Runtime 限制。"
};

const SAMPLE_ROOT = "/developer-samples/zhuoying-deskshadow/";
const SAMPLE_FILES = [
  "icon.svg",
  "index.html",
  "manifest.json",
  "TEMPLATES.md",
  "js/ai.js",
  "js/app.js",
  "js/clips.js",
  "js/export.js",
  "js/i18n.js",
  "js/media-pipeline.js",
  "js/player.js",
  "js/template-catalog.js",
  "js/sample-media.js",
  "js/templates.js",
  "js/SOURCE-mp4box.txt",
  "js/timeline.js",
  "js/vendor/LICENSE-mp4box.txt",
  "js/vendor/mp4box.all.min.js",
  "styles/app.css",
  "styles/templates.css"
];

export async function createDeskShadowStudioTemplate() {
  const files = await Promise.all(SAMPLE_FILES.map(async (path) => {
    const response = await fetch(`${SAMPLE_ROOT}${path}`, {
      credentials: "same-origin",
      cache: "no-store"
    });
    if (!response.ok) {
      throw new Error(`桌影样例加载失败：${path}（HTTP ${response.status}）。`);
    }
    return { path, kind: "file", content: await response.text() };
  }));

  const manifestFile = files.find((file) => file.path === "manifest.json");
  let manifest;
  try {
    manifest = JSON.parse(manifestFile.content);
  } catch (error) {
    throw new Error(`桌影样例 Manifest 无法解析：${error.message}`);
  }
  manifest.id = "com.example.deskshadow";
  manifest.name = "桌影媒体编辑器样例";
  manifest.version = "0.1.0";
  manifest.manifestVersion = 2;
  manifest.sdk = { apiVersion: "1" };
  manifest.permissions = [...deskshadowTemplateDefinition.permissionIds];
  delete manifest["com.aryansoft.deskshadow"];
  manifestFile.content = `${JSON.stringify(manifest, null, 2)}\n`;

  return {
    displayName: deskshadowTemplateDefinition.name,
    files: [
      { path: "js", kind: "directory" },
      { path: "js/vendor", kind: "directory" },
      { path: "styles", kind: "directory" },
      ...files
    ],
    editorState: {
      openFiles: ["index.html", "js/app.js", "manifest.json"],
      activeFile: "js/app.js",
      recentFiles: ["js/app.js", "index.html", "manifest.json"]
    }
  };
}
