import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { createHelloWebWindowsTemplate } from "../webwindows-vue/src/developer-studio/project/hello-template.js";
import { validateProjectSnapshot } from "../webwindows-vue/src/developer-studio/validation/project-validator.js";
import { loadStudioContracts } from "./helpers/load-studio-contracts.mjs";

const readJson = async (path) => JSON.parse(await fs.readFile(new URL("../" + path, import.meta.url), "utf8"));
const [policy, catalog, schema, permissions, runtime, packagePolicy, publicApi, registry, studioRules, serverValidator] = await Promise.all([
  readJson("data/sdk/non-system-app-developer-policy-v1.json"),
  readJson("data/apps/system-apps.json"),
  readJson("data/sdk/manifest-v2.schema.json"),
  readJson("data/sdk/permissions-v1.json"),
  readJson("data/sdk/runtime-compatibility-v1.json"),
  readJson("data/sdk/package-runtime-policy-v1.json"),
  fs.readFile(new URL("../data/sdk/webwindows-public-api-v1.d.ts", import.meta.url), "utf8"),
  fs.readFile(new URL("../assets/js/app-registry.js", import.meta.url), "utf8"),
  readJson("data/sdk/studio-validator-rules-v1.json"),
  fs.readFile(new URL("../server-tools/developer-package-validator/Program.cs", import.meta.url), "utf8")
]);

assert.equal(policy.contract, "webwindows-non-system-app-developer-policy-v1");
assert.equal(policy.scope.manifestType, "application");
assert.equal(policy.scope.publisherIndependent, true);
assert.deepEqual(policy.newApplications.rules, {
  manifestVersionRequired: "WWM011",
  platformValuesForbidden: "WWM012"
});
assert.equal(policy.newApplications.requiredManifestVersion, 2);
assert.equal(policy.newApplications.requiredSdkApiVersion, "1");
assert.equal(policy.newApplications.requiredCatalogSourceType, "developer-release");
assert.equal(policy.newApplications.requiredReleaseBinding, "verified");
assert.equal(policy.security.permissionDefault, "deny");
assert.equal(policy.newApplications.sourceManifestSchema, "data/sdk/manifest-v2.schema.json");
assert.equal(policy.newApplications.publicApiTypes, "data/sdk/webwindows-public-api-v1.d.ts");
assert.deepEqual(policy.newApplications.publicApiExtensions, ["data/sdk/webwindows-function-services-v1.d.ts"]);
assert.equal(policy.newApplications.runtimeCompatibility, "data/sdk/runtime-compatibility-v1.json");
assert.equal(policy.newApplications.permissionPolicy, "data/sdk/permissions-v1.json");
assert.equal(policy.newApplications.packagePolicy, "data/sdk/package-runtime-policy-v1.json");
assert.equal(runtime.publicApiVersion, 1);
assert.equal(packagePolicy.runtimeModel, runtime.packageRuntime.model);
assert.equal(permissions.defaultDecision, "deny");
assert.deepEqual(schema.$defs.sourceManifest.required.includes("manifestVersion"), true);
assert.equal(studioRules.rules.find((rule) => rule.ruleId === "WWM011").defaultSeverity, "error");
assert.equal(studioRules.rules.find((rule) => rule.ruleId === "WWM012").defaultSeverity, "error");
assert.match(registry, /const isSystemApp = app\.type === "system"/);
assert.match(registry, /app\.sourceType = "legacy-third-party"/);
assert.doesNotMatch(registry, /app\.package \? "legacy-third-party" : "system"/);
assert.match(serverValidator, /non-system-app-developer-policy-v1\.json/);
assert.match(serverValidator, /manifestVersionRequired/);
assert.match(serverValidator, /platformValuesForbidden/);
for (const privateSurface of ["WebWindowsNative", "NativeAdapter", "parent.WebWindows", "WebWindows.apps"]) {
  assert.equal(publicApi.includes(privateSurface), false, privateSurface);
}

const registeredApplications = catalog.apps.filter((app) => app.type === "application");
const legacy = new Map(policy.legacyBaseline.map((app) => [app.id, app]));
assert.equal(policy.baselineObservation.source, "production-ftp-and-catalog-api");
assert.equal(policy.baselineObservation.catalogPath, "data/apps/system-apps.json");
assert.match(policy.baselineObservation.catalogSha256, /^[a-f0-9]{64}$/);
assert.equal(policy.baselineObservation.catalogApiAgrees, true);
assert.equal(policy.baselineObservation.applicationCount, legacy.size);
assert.equal(policy.baselineObservation.trustClassification, "legacy-unverified");
assert.equal(policy.baselineObservation.grantsRuntimeAuthority, false);
assert.equal(policy.legacyPolicy.allowNewEntries, false);
assert.equal(policy.legacyPolicy.allowEntryOrVersionChangesWithoutDeveloperRelease, false);
function assertMatchesObservedBaseline(applications) {
  assert.equal(applications.length, legacy.size, "Only the exact observed production baseline may remain as direct application entries.");
  assert.deepEqual(
    applications.map((app) => app.id).sort(),
    [...legacy.keys()].sort(),
    "A new direct application must be published through Developer Center, not added as another legacy entry."
  );
  for (const app of applications) {
    assert.equal(legacy.get(app.id).entry, app.entry, "Legacy entry changed without a Developer Release: " + app.id);
    assert.equal(legacy.get(app.id).catalogVersion, app.version ?? null, "Legacy version changed without a Developer Release: " + app.id);
    assert.equal(app.package, undefined, app.id + " is recorded as a direct legacy entry, not a package.");
    assert.equal(app.releaseBinding, undefined, app.id + " is not a verified PublishedRelease.");
  }
}
assertMatchesObservedBaseline(registeredApplications);
assert.throws(() => assertMatchesObservedBaseline([...registeredApplications, {
  id: "com.example.new-direct-app", type: "application", entry: "new/index.html", version: "1.0.0"
}]), /exact observed production baseline/);
const firstLegacyId = registeredApplications[0].id;
assert.throws(() => assertMatchesObservedBaseline(registeredApplications.map((app) => app.id === firstLegacyId
  ? { ...app, entry: "unreviewed/index.html" } : app)), /Legacy entry changed/);
assert.throws(() => assertMatchesObservedBaseline(registeredApplications.map((app) => app.id === firstLegacyId
  ? { ...app, version: "999.0.0" } : app)), /Legacy version changed/);

const contracts = await loadStudioContracts();
const template = createHelloWebWindowsTemplate();
const files = template.files
  .filter((file) => file.kind === "file")
  .map((file) => ({ path: file.path, content: file.content }));
const snapshot = (fileList) => ({
  snapshotId: "policy-fixture",
  projectUuid: "project-policy-fixture",
  files: fileList,
  fileCount: fileList.length,
  totalBytes: fileList.reduce((total, file) => total + Buffer.byteLength(file.content), 0)
});
const report = await validateProjectSnapshot(snapshot(files), { contracts });
assert.equal(report.passed, true, JSON.stringify(report.diagnostics));
const templateManifest = JSON.parse(files.find((file) => file.path === "manifest.json").content);
assert.equal(templateManifest.manifestVersion, 2);
assert.equal(templateManifest.sdk.apiVersion, "1");
assert.deepEqual(templateManifest.permissions, ["ui.dialogs"]);

const legacyManifest = { ...templateManifest };
delete legacyManifest.manifestVersion;
delete legacyManifest.sdk;
delete legacyManifest.permissions;
const legacyFiles = files.map((file) => file.path === "manifest.json"
  ? { ...file, content: JSON.stringify(legacyManifest) }
  : file);
const legacyReport = await validateProjectSnapshot(snapshot(legacyFiles), { contracts });
assert.equal(legacyReport.passed, false);
assert.ok(legacyReport.diagnostics.some((item) => item.ruleId === "WWM011"));

for (const reservedManifest of [
  { ...templateManifest, type: "system" },
  { ...templateManifest, install: { ...templateManifest.install, source: "system" } },
  { ...templateManifest, window: { ...templateManifest.window, mode: "shell" } }
]) {
  const reservedFiles = files.map((file) => file.path === "manifest.json"
    ? { ...file, content: JSON.stringify(reservedManifest) }
    : file);
  const reservedReport = await validateProjectSnapshot(snapshot(reservedFiles), { contracts });
  assert.equal(reservedReport.passed, false);
  assert.ok(reservedReport.diagnostics.some((item) => item.ruleId === "WWM012"));
}

console.log("non-system app developer policy smoke test passed");
