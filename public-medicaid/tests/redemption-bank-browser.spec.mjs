import { test, expect } from "@playwright/test";

const baseURL = process.env.BASE_URL || "http://127.0.0.1:4173";
const url = `${baseURL}/redemption-preview/`;

async function openPreview(page) {
  await page.goto(url);
  await expect(page.locator("#statePicker")).toBeVisible();
}

test.describe("Redemption Bank bilingual preview", () => {
  test("offers all 50 states and completes each state-selection path", async ({ page }) => {
    await openPreview(page);
    const picker = page.locator("#statePicker");
    const options = await picker.locator("option").evaluateAll(items =>
      items.filter(item => item.value).map(item => ({ value: item.value, label: item.textContent.trim() }))
    );
    expect(options).toHaveLength(50);

    for (const state of options) {
      await picker.selectOption(state.value);
      await page.locator("#next1").click();
      await expect(page.locator("#selectedName")).toHaveText(state.label);
      await expect(page.locator('[data-step="2"]')).toBeVisible();
      await page.locator("#changeState").click();
      await expect(page.locator('[data-step="1"]')).toBeVisible();
    }
  });

  test("featured state shortcuts open the preparation step", async ({ page }) => {
    await openPreview(page);
    for (const code of ["GA", "UT", "OH", "MI"]) {
      await page.locator(`[data-feature="${code}"]`).click();
      await expect(page.locator('[data-step="2"]')).toBeVisible();
      await expect(page.locator("#selectedName")).not.toBeEmpty();
      await page.locator("#changeState").click();
    }
  });

  test("80-hour planner calculates combined work and service hours", async ({ page }) => {
    await openPreview(page);
    await page.locator("#statePicker").selectOption("MD");
    await page.locator("#next1").click();
    await page.locator("#workHours").fill("50");
    await page.locator("#serviceHours").fill("20");
    await expect(page.locator("#hoursResult")).toContainText("70");
    await expect(page.locator("#hoursResult")).toContainText("10 hours remaining");

    await page.locator("#serviceHours").fill("30");
    await expect(page.locator("#hoursResult")).toContainText("80");
    await expect(page.locator("#hoursResult")).toContainText("80 hours reached");

    await page.locator("#workHours").fill("-5");
    await expect(page.locator("#hoursResult")).toContainText("30");
  });

  test("English and Spanish switching preserves the selected state, step and detailed policy text", async ({ page }) => {
    await openPreview(page);
    await page.locator("#statePicker").selectOption("UT");
    await page.locator("#next1").click();

    await expect(page.locator("#policyNote")).toContainText("June 30, 2027");
    await expect(page.locator("#policyNote")).toContainText("$109,797");
    await expect(page.locator("#officialSources a")).toHaveCount(3);
    await expect(page.locator("#officialSources a").nth(0)).toHaveAttribute("href", "https://www.medicaid.gov/resources-for-states/working-families-tax-cut-legislation/community-engagement");

    await page.locator('[data-lang="es"]').click();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(page.locator("#policyNote")).toContainText("30 de junio de 2027");
    await expect(page.locator("#selectedName")).toHaveText("Utah");
    await expect(page.locator('[data-step="2"]')).toBeVisible();

    await page.locator('[data-lang="en"]').click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("#policyNote")).toContainText("June 30, 2027");
    await expect(page.locator("#selectedName")).toHaveText("Utah");
  });

  test("all organization form controls are disabled and submit is blocked", async ({ page }) => {
    await openPreview(page);
    const form = page.locator('form[name="redemption-evaluation"]');
    const controls = form.locator("input, select, textarea, button");
    await expect(controls).toHaveCount(8);
    for (let i = 0; i < await controls.count(); i++) {
      await expect(controls.nth(i)).toBeDisabled();
      await expect(controls.nth(i)).toHaveAttribute("aria-disabled", "true");
    }

    const prevented = await form.evaluate(element => {
      const event = new Event("submit", { bubbles: true, cancelable: true });
      element.dispatchEvent(event);
      return event.defaultPrevented;
    });
    expect(prevented).toBe(true);
  });


  test("axe accessibility audit covers all three steps and both languages", async ({ page }) => {
    const { default: AxeBuilder } = await import("@axe-core/playwright");
    await openPreview(page);
    const audit = async (label) => {
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(results.violations, `Accessibility violations at ${label}: ${JSON.stringify(results.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target) })))}`).toEqual([]);
    };
    await audit("English state selection");
    await page.locator("#statePicker").selectOption("MD");
    await page.locator("#next1").click();
    await audit("English preparation step");
    await page.locator('[data-lang="es"]').click();
    await audit("Spanish preparation step");
    await page.locator("#next2").click();
    await audit("Spanish connection step");
    await page.locator('[data-lang="en"]').click();
    await audit("English connection step");
  });

  test("route and external-link integration configuration is internally consistent", async ({ page }) => {
    const { readFileSync } = await import("node:fs");
    const config = readFileSync("netlify.toml", "utf8");
    const preview = readFileSync("public-medicaid/redemption-preview/index.html", "utf8");
    expect(config).toContain('from = "/redemption-bank"');
    expect(config).toContain('from = "/redemption-bank/"');
    expect(config).toContain('from = "/redemption-bank/*"');
    expect(config).toContain('to = "/redemption-preview/index.html"');
    expect(preview).toContain('id="bankLink"');
    const unsafeExternalLinks = await page.locator('a[target="_blank"]:not([rel~="noopener"])').count();
    expect(unsafeExternalLinks).toBe(0);
    const unnamedLinks = await page.locator('a').evaluateAll(links => links.filter(a => !(a.innerText.trim() || a.getAttribute("aria-label"))).map(a => a.outerHTML));
    expect(unnamedLinks).toEqual([]);
  });

  test("supports keyboard navigation and visible focus", async ({ page }) => {
    await openPreview(page);
    await page.keyboard.press("Tab");
    await expect(page.locator("#skip")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator(".brand")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator('[data-lang="en"]')).toBeFocused();
    const focusStyle = await page.locator('[data-lang="en"]').evaluate(el =>
      getComputedStyle(el).outlineStyle
    );
    expect(focusStyle).not.toBe("none");
  });

  for (const viewport of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1440, height: 900 }
  ]) {
    test(`renders without horizontal overflow at ${viewport.name} width`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await openPreview(page);
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth
      }));
      expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);

      await page.locator("#statePicker").selectOption("SC");
      await page.locator("#next1").click();
      await expect(page.locator('[data-step="2"]')).toBeVisible();
      const stepDimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth
      }));
      expect(stepDimensions.content).toBeLessThanOrEqual(stepDimensions.viewport + 1);
    });
  }
});


test.describe("Accessibility and integration checks", () => {
  test("passes automated axe WCAG 2.1 A/AA checks on both languages and key steps", async ({ page }) => {
    const { default: AxeBuilder } = await import("@axe-core/playwright");
    await openPreview(page);
    for (const language of ["en", "es"]) {
      if (language === "es") await page.locator('[data-lang="es"]').click();
      const firstStep = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(firstStep.violations, JSON.stringify(firstStep.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })))).toEqual([]);
      await page.locator("#statePicker").selectOption("UT");
      await page.locator("#next1").click();
      const prepStep = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(prepStep.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }))).toEqual([]);
      await page.locator("#changeState").click();
      if (language === "es") await page.locator('[data-lang="en"]').click();
    }
  });

  test("supports direct preview route, language query parameter and internal step navigation", async ({ page }) => {
    await page.goto(`${baseURL}/redemption-preview`);
    await expect(page).toHaveURL(/redemption-preview\/?$/);
    await expect(page.locator("#statePicker")).toBeVisible();
    await page.goto(`${baseURL}/redemption-preview/?lang=es`);
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await page.locator("#statePicker").selectOption("OH");
    await page.locator("#next1").click();
    await page.locator("#next2").click();
    await expect(page.locator('[data-step="3"]')).toBeVisible();
    await page.locator("#back3").click();
    await expect(page.locator('[data-step="2"]')).toBeVisible();
    await page.locator("#changeState").click();
    await expect(page.locator('[data-step="1"]')).toBeVisible();
  });

  test("external destinations use a new tab with opener isolation", async ({ page }) => {
    await openPreview(page);
    const unsafe = await page.locator('a[target="_blank"]').evaluateAll(links =>
      links.filter(link => !link.rel.split(/\s+/).includes("noopener"))
        .map(link => link.href)
    );
    expect(unsafe).toEqual([]);
    await expect(page.locator("#bankLink")).toHaveAttribute("href", "https://bankredemption.com");
  });

  test("organization form remains inert and cannot initiate a network submission", async ({ page }) => {
    await openPreview(page);
    const form = page.locator('form[name="redemption-evaluation"]');
    await expect(form).not.toHaveAttribute("data-netlify");
    const action = await form.getAttribute("action");
    expect(action).toBeNull();
    const requests = [];
    page.on("request", request => {
      if (request.isNavigationRequest() && request.method() === "POST") requests.push(request.url());
    });
    await form.evaluate(element => element.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(requests).toEqual([]);
  });
});


test.describe("Assistive-technology proxy review (Chromium accessibility tree)", () => {
  async function axTree(page) {
    const session = await page.context().newCDPSession(page);
    const result = await session.send("Accessibility.getFullAXTree");
    await session.detach();
    return result.nodes;
  }
  const prop = (node, name) => node.properties?.find(item => item.name === name)?.value?.value;

  test("exposes meaningful roles and accessible names in the browser accessibility tree", async ({ page }) => {
    await openPreview(page);
    const nodes = await axTree(page);
    const byRole = role => nodes.filter(node => node.role?.value === role);
    const named = (role, name) => byRole(role).some(node => node.name?.value === name);
    expect(named("link", "Skip to content")).toBe(true);
    expect(named("group", "Language / Idioma")).toBe(true);
    expect(named("button", "ENGLISH")).toBe(true);
    expect(named("button", "ESPAÑOL")).toBe(true);
    expect(named("combobox", "Choose from all 50 states")).toBe(true);
    expect(named("button", "Continue")).toBe(true);
    expect(named("heading", "Protecting Direct-Cash Grants, Housing Stability, and Depositor Growth in 2027.")).toBe(true);
    expect(byRole("main").length).toBe(1);
    expect(byRole("banner").length).toBe(1);
    expect(byRole("contentinfo").length).toBe(1);
  });

  test("selected-state status region is exposed as polite live content and step changes move focus", async ({ page }) => {
    await openPreview(page);
    await page.locator("#statePicker").selectOption("NC");
    await page.locator("#next1").click();
    await expect(page.locator("#h2")).toBeFocused();
    const nodes = await axTree(page);
    const status = nodes.find(node => node.role?.value === "status");
    expect(status, "selected state should be exposed with status role").toBeTruthy();
    expect(prop(status, "live")).toBe("polite");
    expect(nodes.some(node => node.name?.value === "North Carolina")).toBe(true);

    await page.locator("#next2").click();
    await expect(page.locator("#h3")).toBeFocused();
    await page.locator("#back3").click();
    await expect(page.locator("#h2")).toBeFocused();
    await page.locator("#changeState").click();
    await expect(page.locator("#h1")).toBeFocused();
  });

  test("validation error is exposed through assertive alert and language switch updates document language", async ({ page }) => {
    await openPreview(page);
    await page.locator("#next1").click();
    await expect(page.locator("#stateError")).toContainText("Please select a state");
    let nodes = await axTree(page);
    const alert = nodes.find(node => node.role?.value === "alert");
    expect(alert).toBeTruthy();
    expect(prop(alert, "live")).toBe("assertive");
    await page.locator('[data-lang="es"]').click();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(page.locator("#stateError")).toBeEmpty();
    nodes = await axTree(page);
    expect(nodes.some(node => node.name?.value === "ESPAÑOL")).toBe(true);
  });

  for (const viewport of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1440, height: 900 }
  ]) {
    for (const language of ["en", "es"]) {
      test(`keyboard and AX-tree checks at ${viewport.name} / ${language}`, async ({ page }) => {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(language === "es" ? `${url}?lang=es` : url);
        await expect(page.locator("#statePicker")).toBeVisible();
        await page.keyboard.press("Tab");
        await expect(page.locator("#skip")).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(page.locator(".brand")).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(page.locator(`[data-lang="${language}"]`)).toBeFocused();
        const nodes = await axTree(page);
        expect(nodes.some(node => node.role?.value === "combobox")).toBe(true);
        expect(nodes.some(node => node.role?.value === "button" && node.name?.value === "Continue")).toBe(true);
        const violations = await new (await import("@axe-core/playwright")).default({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        expect(violations.violations.map(v => v.id)).toEqual([]);
      });
    }
  }
});
