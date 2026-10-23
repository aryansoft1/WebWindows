import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sampleRoot = path.join(repoRoot, "developer-samples/zhuoying-deskshadow");
const outputArgument = process.argv[2];

if (!outputArgument) {
  throw new Error("Usage: node tools/build-deskshadow-developer-package.mjs <output.zip>");
}

const outputPath = path.resolve(repoRoot, outputArgument);
const relativeOutput = path.relative(repoRoot, outputPath);
if (relativeOutput === ".." || relativeOutput.startsWith(`..${path.sep}`) || path.isAbsolute(relativeOutput)) {
  throw new Error("Output ZIP must stay inside the WebWindows workspace.");
}

async function listFiles(directory, prefix = "") {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await listFiles(fullPath, relative));
    else if (entry.isFile()) result.push(relative);
    else throw new Error(`Unsupported package entry: ${relative}`);
  }
  return result;
}

function replaceRequired(text, search, replacement, expectedCount, file) {
  const actualCount = text.split(search).length - 1;
  if (actualCount !== expectedCount) {
    throw new Error(`${file}: expected ${expectedCount} safe source rewrite(s), found ${actualCount}.`);
  }
  return text.replaceAll(search, replacement);
}

const files = (await listFiles(sampleRoot)).sort((a, b) => a.localeCompare(b, "en"));
const zip = new JSZip();
for (const relativePath of files) {
  const fullPath = path.join(sampleRoot, relativePath);
  const stats = await fs.stat(fullPath);
  let bytes = await fs.readFile(fullPath);

  if (relativePath === "js/i18n.js") {
    let text = bytes.toString("utf8");
    text = replaceRequired(
      text,
      "No clips: place clips on the timeline or import media",
      "No clips: place clips on the timeline or add media",
      1,
      relativePath
    );
    text = replaceRequired(text, '"Import Media"', '"Add Media"', 1, relativePath);
    bytes = Buffer.from(text, "utf8");
  } else if (relativePath === "js/ai.js") {
    bytes = Buffer.from(replaceRequired(bytes.toString("utf8"), "ZY.export", 'ZY["export"]', 3, relativePath), "utf8");
  } else if (relativePath === "js/export.js") {
    bytes = Buffer.from(replaceRequired(bytes.toString("utf8"), "ZY.export", 'ZY["export"]', 9, relativePath), "utf8");
  }

  zip.file(relativePath, bytes, { date: stats.mtime });
}

const manifestText = await fs.readFile(path.join(sampleRoot, "manifest.json"), "utf8");
const manifest = JSON.parse(manifestText);
if (!Array.isArray(manifest.permissions) || manifest.permissions.length !== 0) {
  throw new Error("DeskShadow must request no Host permissions until its required capabilities are source-declarable.");
}
zip.file("manifest.json", `${JSON.stringify(manifest, null, 2)}\n`, {
  date: (await fs.stat(path.join(sampleRoot, "manifest.json"))).mtime
});

const zipBytes = await zip.generateAsync({
  type: "nodebuffer",
  compression: "DEFLATE",
  compressionOptions: { level: 9 },
  platform: "DOS"
});
await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, zipBytes);

const sha256 = crypto.createHash("sha256").update(zipBytes).digest("hex");
process.stdout.write(JSON.stringify({
  output: relativeOutput.replace(/\\/g, "/"),
  files: files.length,
  packageSize: zipBytes.byteLength,
  sha256
}, null, 2) + "\n");
