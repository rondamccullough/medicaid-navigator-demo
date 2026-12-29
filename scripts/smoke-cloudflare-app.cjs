const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = (process.env.CLOUDFLARE_PREVIEW_URL || "https://cloudflare-app-migration-rev.radiant-motive-app-test.pages.dev").replace(/\/$/, "");
const overallTimeout = setTimeout(() => { console.error("Browser review exceeded three minutes."); process.exit(1); }, 180000);
overallTimeout.unref();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let browser = null;

async function waitForPreview() {
  let lastError;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      const response = await fetch(base, { redirect: "follow", signal: AbortSignal.timeout(5000) });
      if (response.ok) {
        console.log("Cloudflare preview ready: HTTP " + response.status);
        return;
      }
      lastError = new Error("Preview returned HTTP " + response.status);
      console.log("Preview check " + (attempt + 1) + ": HTTP " + response.status);
    } catch (error) {
      lastError = error;
      console.log("Preview check " + (attempt + 1) + ": " + error.message);
    }
    await sleep(3000);
  }
  throw new Error("Cloudflare preview did not become ready: " + (lastError?.message || "unknown error"));
}

(async () => {
  await waitForPreview();
  browser = await chromium.launch({ headless: true });
  const pageErrors = [];
  const consoleErrors = [];
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
  page.setDefaultTimeout(8000);
  page.setDefaultNavigationTimeout(12000);
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/status of a (400|405|410)/.test(text)) return; // Expected negative API contract checks.
    consoleErrors.push(text);
  });

  // Maryland desktop: content, accessible language controls, live-region update.
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.locator("#app-title").waitFor();
  console.log("Maryland page loaded.");
  assert.match(await page.locator("#app-title").innerText(), /Who are you helping today\?/i);
  assert.ok(await page.locator("#buttons-container button").count() > 0, "Maryland pathway buttons should render");
  assert.equal(await page.locator("#result-panel").getAttribute("aria-live"), "polite");
  for (const id of ["lang-en", "lang-es", "lang-zh", "lang-ko", "lang-vi"]) {
    const button = page.locator("#" + id);
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"), "true", id + " should expose selected state");
    assert.ok((await button.innerText()).trim().length > 0, id + " should have an accessible name");
  }
  await page.locator("#lang-en").click();
  console.log("Maryland language controls passed.");
  await page.getByRole("button", { name: /I am a Medicaid member or applicant/i }).click();
  const coverageChoice = page.getByRole("button", { name: /My coverage was denied or ended/i });
  await coverageChoice.waitFor();
  await page.evaluate(() => {
    window.__mdLiveUpdates = 0;
    const target = document.querySelector("#result-panel");
    new MutationObserver(() => { window.__mdLiveUpdates += 1; })
      .observe(target, { childList: true, subtree: true, characterData: true });
  });
  await coverageChoice.click();
  await page.waitForFunction(() => window.__mdLiveUpdates > 0, null, { timeout: 8000 });
  assert.match(await page.locator("#result-panel").innerText(), /90 days/i, "Maryland live region should announce appeal guidance");

  await page.goto(base + "/?clinic=preview&clinic_name=Cloudflare%20Review", { waitUntil: "domcontentloaded" });
  assert.match(await page.locator("#clinic-preview-note").innerText(), /Cloudflare Review/i);
  console.log("Clinic preview route passed.");

  // South Carolina desktop: data files, accessible choice names, focusable controls and bilingual live region.
  const scResponses = [];
  page.on("response", (response) => {
    if (/\/data\/sc\/(rules\.json|locales\/(en|es)\.json)$/.test(response.url())) {
      scResponses.push({ url: response.url(), status: response.status() });
    }
  });
  await page.goto(base + "/sc", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: /South Carolina Healthy Connections Guide/i }).waitFor();
  await page.locator("#options .option").first().waitFor();
  assert.equal(await page.locator("#guide").getAttribute("aria-live"), "polite");
  assert.ok(scResponses.length >= 3 && scResponses.every((item) => item.status === 200), "South Carolina rules and locale JSON should load");
  console.log("South Carolina data files loaded.");
  await page.evaluate(() => {
    window.__scLiveUpdates = 0;
    const target = document.querySelector("#guide");
    new MutationObserver(() => { window.__scLiveUpdates += 1; })
      .observe(target, { childList: true, subtree: true, characterData: true });
  });
  const firstChoice = page.locator("#options .option").first();
  assert.ok((await firstChoice.innerText()).trim().length > 0, "South Carolina choice should have an accessible name");
  await firstChoice.click();
  await page.waitForFunction(() => window.__scLiveUpdates > 0, null, { timeout: 8000 });
  assert.notEqual(await page.locator("#title").innerText(), "South Carolina Healthy Connections Guide", "Selecting a choice should advance the guide");
  await page.locator("#backBtn").click();
  await page.locator("#esBtn").click();
  assert.equal(await page.locator("#esBtn").getAttribute("aria-pressed"), "true");
  assert.ok((await page.locator("#esBtn").innerText()).trim().length > 0, "Spanish control should have an accessible name");
  console.log("South Carolina navigation and Spanish control passed.");

  // Keyboard access and API route contracts; no inquiry or payment is submitted.
  await page.keyboard.press("Tab");
  const focused = await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    label: document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent?.trim()
  }));
  assert.ok(["BUTTON", "SUMMARY", "A", "SELECT", "INPUT"].includes(focused.tag), "Keyboard Tab should reach an interactive control");
  assert.ok(focused.label, "Focused button should have an accessible name");

  const methodCheck = await page.evaluate(async () => {
    const r = await fetch("/api/fqhc-api", { method: "GET", signal: AbortSignal.timeout(5000) });
    return { status: r.status, body: await r.json() };
  });
  assert.equal(methodCheck.status, 405, "FQHC API must reject GET");
  const validationCheck = await page.evaluate(async () => {
    const r = await fetch("/api/fqhc-api", {
      method: "POST",
      signal: AbortSignal.timeout(5000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create_inquiry", organizationName: "", contactName: "", contactEmail: "invalid", clinicCount: 0 })
    });
    return { status: r.status, body: await r.json() };
  });
  assert.equal(validationCheck.status, 400, "FQHC API should validate inquiry data before contacting external services");
  const disabledCheck = await page.evaluate(async () => {
    const r = await fetch("/api/log-event", { signal: AbortSignal.timeout(5000) });
    return { status: r.status, body: await r.json() };
  });
  assert.equal(disabledCheck.status, 410, "Clinic reporting must remain disabled");
  console.log("Cloudflare API route checks passed.");

  // Mobile layouts and keyboard controls for both demos.
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/", "/sc"]) {
    await page.goto(base + path, { waitUntil: "domcontentloaded" });
    const dimensions = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth
    }));
    assert.ok(dimensions.scrollWidth <= dimensions.width + 1, path + " should not overflow horizontally on mobile: " + JSON.stringify(dimensions));
    await page.keyboard.press("Tab");
    const focusedTag = await page.evaluate(() => document.activeElement?.tagName);
    assert.ok(["BUTTON", "SUMMARY", "A", "SELECT", "INPUT"].includes(focusedTag), path + " should expose keyboard-focusable controls; focused " + focusedTag);
  }

  assert.deepEqual(pageErrors, [], "No uncaught browser JavaScript errors should occur");
  assert.deepEqual(consoleErrors, [], "No browser console errors should occur");
  console.log("Mobile, keyboard and browser-console checks passed.");
  await browser.close();
  browser = null;
  console.log("PASS: Maryland and South Carolina browser, keyboard, live-region, API and mobile checks completed.");
})().catch(async (error) => {
  console.error(error);
  if (browser) {
    try { await browser.close(); } catch {}
    browser = null;
  }
  process.exitCode = 1;
});
