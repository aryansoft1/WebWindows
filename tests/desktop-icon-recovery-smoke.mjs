import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const port = 4193;
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["tools/static-server.mjs", String(port)], { stdio: "ignore" });
let browser;

try {
  let serverReady = false;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      if ((await fetch(`${origin}/index.html`)).ok) {
        serverReady = true;
        break;
      }
    } catch (_) {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(serverReady, true, "static server starts for the desktop icon fixture");

  browser = await chromium.launch({
    headless: true,
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  let retryOnceRequests = 0;
  let recoveredRequests = 0;

  await page.route("**/assets/icons/retry-once.svg*", async (route) => {
    retryOnceRequests += 1;
    if (retryOnceRequests === 1) {
      await route.fulfill({ status: 503, body: "temporary icon request failure" });
      return;
    }
    await route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#16a34a"/></svg>'
    });
  });
  await page.route("**/assets/icons/recover-on-refresh.svg*", async (route) => {
    recoveredRequests += 1;
    if (recoveredRequests <= 2) {
      await route.fulfill({ status: 503, body: "icon unavailable until refresh" });
      return;
    }
    await route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2563eb"/></svg>'
    });
  });

  const apps = [
    { id: "test.icon-retry", name: "Retry icon", icon: "/assets/icons/retry-once.svg" },
    { id: "test.icon-refresh", name: "Refresh icon", icon: "/assets/icons/recover-on-refresh.svg" }
  ];
  await page.route("**/desktop-icon-fixture.html", (route) => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><meta charset="utf-8"><div class="desktop" style="position:relative;width:1000px;height:700px;padding:20px"></div><div id="win-preserved" style="left:31px;top:47px"><span>open window state</span></div><script>window.fixtureInstallState=Object.fromEntries(${JSON.stringify(apps)}.map((app)=>[app.id,true]));window.WebWindows={apps:{ready:async()=>{},listCatalog:async()=>${JSON.stringify(apps)},isInstalled:async(app)=>window.fixtureInstallState[app.id]!==false,isDesktopVisible:async()=>true,launch:async()=>{}}};</script><script src="/assets/js/desktop-functions.js"></script>`
  }));

  await page.goto(`${origin}/desktop-icon-fixture.html`);
  await page.waitForFunction(() => {
    const retry = document.querySelector("#function-test-icon-retry img");
    const refresh = document.querySelector("#function-test-icon-refresh img");
    return retry?.dataset.wwIconState === "loaded" && refresh?.dataset.wwIconState === "fallback";
  }, { timeout: 10000 });

  assert.equal(retryOnceRequests, 2, "a transient image failure gets one cache-busted retry");
  assert.equal(recoveredRequests, 2, "a persistent failure stops after one retry");
  assert.ok(await page.locator("#function-test-icon-retry img").evaluate((image) => image.naturalWidth > 0));
  assert.ok(await page.locator("#function-test-icon-refresh img").evaluate((image) => image.src.startsWith("data:image/svg+xml")));
  assert.equal(await page.locator("#function-test-icon-refresh label").textContent(), "Refresh icon");

  const beforeRefresh = await page.evaluate(() => ({
    icons: Array.from(document.querySelectorAll(".function-desktop-icon"), (icon) => ({
      id: icon.id,
      left: icon.style.left,
      top: icon.style.top,
      slot: icon.dataset.wwGridSlot,
      label: icon.querySelector("label")?.textContent
    })),
    windowState: {
      left: document.querySelector("#win-preserved").style.left,
      top: document.querySelector("#win-preserved").style.top,
      text: document.querySelector("#win-preserved").textContent.trim()
    }
  }));

  await page.evaluate(() => window.dispatchEvent(new Event("webwindows:installation-changed")));
  await page.waitForFunction(() =>
    document.querySelector("#function-test-icon-refresh img")?.dataset.wwIconState === "loaded"
  );
  assert.equal(recoveredRequests, 3, "installation refresh retries the original icon after fallback");

  const afterRefresh = await page.evaluate(() => ({
    icons: Array.from(document.querySelectorAll(".function-desktop-icon"), (icon) => ({
      id: icon.id,
      left: icon.style.left,
      top: icon.style.top,
      slot: icon.dataset.wwGridSlot,
      label: icon.querySelector("label")?.textContent
    })),
    windowState: {
      left: document.querySelector("#win-preserved").style.left,
      top: document.querySelector("#win-preserved").style.top,
      text: document.querySelector("#win-preserved").textContent.trim()
    }
  }));
  assert.deepEqual(afterRefresh, beforeRefresh, "icon recovery leaves desktop placement and open window state unchanged");

  await page.evaluate(() => {
    window.fixtureInstallState["test.icon-retry"] = false;
    window.dispatchEvent(new Event("webwindows:installation-changed"));
  });
  await page.waitForFunction(() => !document.querySelector("#function-test-icon-retry"));
  assert.equal(await page.locator("#function-test-icon-retry").count(), 0, "uninstall removes the desktop node");
  assert.equal(await page.locator("#win-preserved").textContent(), "open window state", "uninstall preserves open window state");

  await page.evaluate(() => {
    window.fixtureInstallState["test.icon-retry"] = true;
    window.dispatchEvent(new Event("webwindows:installation-changed"));
  });
  await page.waitForFunction(() => Boolean(document.querySelector("#function-test-icon-retry")));
  assert.equal(await page.locator("#function-test-icon-retry label").textContent(), "Retry icon", "reinstall recreates the desktop node");
  console.log("Desktop icon retry, fallback, uninstall removal, reinstall, and layout preservation passed.");
} finally {
  await browser?.close();
  server.kill();
}
