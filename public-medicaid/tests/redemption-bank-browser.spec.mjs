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
