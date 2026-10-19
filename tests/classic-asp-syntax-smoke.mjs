import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const defaultFiles = [
  "inc/admin-security.asp",
  "cloud/browser/files.asp",
  "cloud/browser/openResource.asp",
  "cloud/browser/private-files.asp",
  "cloud/browser/private-resource.asp",
  "cloud/browser/search.asp",
  "admin_api/developerPlatform.asp",
  "admin_api/functionCatalog.asp",
  "admin_api/visitorAnalytics.asp",
  "admin_api/getUsers.asp",
  "admin_api/getUserById.asp",
  "admin_api/getDatacenters.asp",
  "admin_api/saveUser.asp",
  "admin_api/deleteUser.asp",
  "admin_api/saveDatacenter.asp",
  "admin_api/deleteDatacenter.asp",
  "admin_api/checkDatacenter.asp",
  "admin_api/news.asp",
  "admin_api/feedback.asp",
  "admin_api/dashboardStats.asp",
  "admin_api/settings.asp",
  "admin_api/developerContent.asp",
  "developer_content.asp",
  "admin_api/adminAuth.asp",
  "api/feedback.asp",
  "getNews.asp",
  "getNewsById.asp",
  "getPrevNextNews.asp",
  "api/function-catalog.asp",
  "api/function-package.asp",
  "api/runtime-release.asp",
  "api/railway-proxy.asp",
  "api/visitor-analytics.asp",
  "api/region-geo.asp"
];

const requestedFiles = process.argv.slice(2);
const files = requestedFiles.length ? requestedFiles : defaultFiles;
const tempRoot = fs.mkdtempSync(path.join(root, "tmp", "classic-asp-"));
try {
  for (const relative of files) {
    const target = path.resolve(root, relative);
    assert.ok(target.startsWith(`${root}${path.sep}`), `ASP test path escaped the workspace: ${relative}`);
    const asp = fs.readFileSync(target, "utf8");
    const serverBlocks = [...asp.matchAll(/<%(?![@=])([\s\S]*?)%>/g)]
      .map((match) => match[1])
      .join("\r\n");
    const generated = path.join(tempRoot, `${path.basename(relative).replace(/\W/g, "-")}-${process.pid}.vbs`);
    fs.writeFileSync(generated, serverBlocks, "utf8");
    let output = "";
    try {
      execFileSync("cscript.exe", ["//nologo", generated], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"]
      });
    } catch (error) {
      output = `${error.stdout || ""}\n${error.stderr || ""}`;
    } finally {
      fs.unlinkSync(generated);
    }
    assert.doesNotMatch(output, /800A03[0-9A-F]{2}/i, `${relative} contains a VBScript compilation error:\n${output}`);
  }
} finally {
  fs.rmdirSync(tempRoot);
}

console.log("classic ASP syntax smoke test passed");
