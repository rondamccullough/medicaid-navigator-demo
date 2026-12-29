const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = (process.env.CLOUDFLARE_PREVIEW_URL || "https://cloudflare-app-migration-rev.radiant-motive-app-test.pages.dev").replace(/\/$/, "");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForPreview() {
  let lastError;
  for (let attempt = 0; attempt < 36; attempt += 1) {
    try {
      const response = await fetch(base, { redirect: "follow", signal: AbortSignal.timeout(8000) });
      if (response.ok) return;
      lastError = new Error("Preview returned HTTP " + response.status);\n      console.log("Preview check " + (attempt + 1) + ": HTTP " + response.status);
    } catch (error) {
      lastError = error;\n      console.log("Preview check " + (attempt + 1) + ": " + error.message);
    }
    await sleep(10000);
  }
  throw new Error("Cloudflare preview did not become ready: " + (lastError?.message || "unknown error"));
}

async function auditA11y(page, label) {
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const result = await page.evaluate(async () => window.axe.run(document, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }
  }));
  const summary = result.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }));
  console.log("ACCESSIBILITY " + label + ": " + JSON.stringify({
    violations: summary,
    passes: result.passes.length,
    incomplete: result.incomplete.length
  }));
  const critical = result.violations.filter((v) => v.impact === "critical");
  assert.equal(critical.length, 0, label + " has critical accessibility violations: " + JSON.stringify(summary));
}

(async () => {
  await waitForPreview();
  const browser = await chromium.launch({ headless: true });
  const pageErrors = [];
  const consoleErrors = [];
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });\n  page.setDefaultTimeout(15000);\n  page.setDefaultNavigationTimeout(20000);
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") consoleErrors.push(message.text()); });

  // Maryland desktop: page content, all language controls, and clinic preview.
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.locator("#app-title").waitFor();
  assert.match(await page.locator("#app-title").innerText(), /navigating your benefits easier/i);
  assert.ok(await page.locator("#buttons-container button").count() > 0, "Maryland pathway buttons should render");
  assert.equal(await page.locator("#result-panel").getAttribute("aria-live"), "polite");
  for (const id of ["lang-en", "lang-es", "lang-zh", "lang-ko", "lang-vi"]) {
    const button = page.locator("#" + id);
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"), "true", id + " should expose selected state");
  }
  await page.locator("#lang-en").click();
  await auditA11y(page, "Maryland desktop");

  await page.goto(base + "/?clinic=preview&clinic_name=Cloudflare%20Review", { waitUntil: "domcontentloaded" });
  assert.match(await page.locator("#clinic-preview-note").innerText(), /Cloudflare Review/i);

  // South Carolina desktop: data files, accessible choices, navigation, and bilingual toggle.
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
  const firstChoice = page.locator("#options .option").first();
  const firstLabel = await firstChoice.innerText();
  assert.ok(firstLabel.trim().length > 0, "South Carolina choices must have accessible text");
  await firstChoice.click();
  assert.notEqual(await page.locator("#title").innerText(), "South Carolina Healthy Connections Guide", "Selecting a choice should advance the guide");
  await page.locator("#backBtn").click();
  await page.locator("#esBtn").click();
  assert.equal(await page.locator("#esBtn").getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator("#guide").getAttribute("aria-live"), "polite");
  await auditA11y(page, "South Carolina Spanish desktop");

  // Keyboard: focus can reach a real language control and remains visible.
  await page.keyboard.press("Tab");
  const focused = await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    role: document.activeElement?.getAttribute("role"),
    label: document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent?.trim()
  }));
  assert.equal(focused.tag, "BUTTON", "Keyboard Tab should reach a button");
  assert.ok(focused.label, "Focused button should have an accessible name");

  // Backend route contract: no live inquiry or payment is submitted by this test.
  const methodCheck = await page.evaluate(async () => {
    const r = await fetch("/api/fqhc-api", { method: "GET" });
    return { status: r.status, body: await r.json() };
  });
  assert.equal(methodCheck.status, 405, "FQHC API must reject GET");
  const validationCheck = await page.evaluate(async () => {
    const r = await fetch("/api/fqhc-api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create_inquiry", organizationName: "", contactName: "", contactEmail: "invalid", clinicCount: 0 })
    });
    return { status: r.status, body: await r.json() };
  });
  assert.equal(validationCheck.status, 400, "FQHC API should validate inquiry data before contacting external services");
  const disabledCheck = await page.evaluate(async () => {
    const r = await fetch("/api/log-event");
    return { status: r.status, body: await r.json() };
  });
  assert.equal(disabledCheck.status, 410, "Clinic reporting must remain disabled");

  // Mobile layout and keyboard controls on both state guides.
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/", "/sc"]) {
    await page.goto(base + path, { waitUntil: "domcontentloaded" });
    const dimensions = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth
    }));
    assert.ok(dimensions.scrollWidth <= dimensions.width + 1, path + " should not overflow horizontally on mobile: " + JSON.stringify(dimensions));
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.tagName), "BUTTON", path + " should expose keyboard-focusable controls");
  }

  assert.deepEqual(pageErrors, [], "No uncaught browser JavaScript errors should occur");
  assert.deepEqual(consoleErrors, [], "No browser console errors should occur");
  await browser.close();
  console.log("PASS: Cloudflare app smoke tests completed for Maryland, South Carolina, backend validation, keyboard access, and mobile layout.");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
