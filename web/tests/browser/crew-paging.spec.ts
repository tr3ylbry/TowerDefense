import { test, expect } from "@playwright/test";

test("single keys require battlefield focus; resume works on its own button", { tag: "@regression" }, async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".labs-return")).toHaveCount(0);
  await page.locator("#start").click();
  const guide = page.locator("#play-guide");
  await guide.focus();
  await expect(guide).toBeFocused();
  for (const key of ["2", "x", "n", "p"]) await page.keyboard.press(key);
  await expect(page.locator("#status")).toHaveText("Mission in progress");
  await expect(page.locator('[data-tower="astro"]')).toHaveAttribute("aria-pressed", "true");
  await guide.press("Enter");
  await expect(page.locator("#guide-dialog")).toBeVisible();
  await page.keyboard.press("7");
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-tower="astro"]')).toHaveAttribute("aria-pressed", "true");
  const cell = page.getByRole("gridcell").first();
  await cell.press("2");
  await expect(page.locator('[data-tower="bush"]')).toHaveAttribute("aria-pressed", "true");
  await cell.press("p");
  await expect(page.locator("#start")).toBeFocused();
  await page.keyboard.press("p");
  await expect(cell).toBeFocused();
});

test("roster paging reveals all crew without changing selection", { tag: "@regression" }, async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator("#start").click();
  const next = page.locator("#crew-next");
  const prev = page.locator("#crew-prev");
  await expect(prev).toHaveAttribute("aria-disabled", "true");
  await expect(page.locator("#crew-range")).toHaveText(/^Crew 1–\d of 9$/);
  await page.screenshot({ path: info.outputPath("crew.png"), fullPage: true });
  for (let i = 0; i < 6 && await next.isEnabled(); i++) await next.press("Enter");
  await expect(next).toHaveAttribute("aria-disabled", "true");
  await expect(page.locator(".crew-card").last()).toBeInViewport({ ratio: 0.98 });
  await expect(page.locator(".crew-card").first()).toHaveAttribute("aria-pressed","true");
  await prev.click();
  await expect(next).toBeEnabled();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator("#crew-pager")).toBeHidden();
});

for (const [key, upgrade, name] of [["1", "rapid", "Rapid Cadence"], ["7", "rail", "Heavy Rail"]]) {
  test(`paging preserves ${name} choices and leaves shortcuts with the field`, { tag: "@smoke" }, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.locator("#start").click();
    const tile = page.getByRole("gridcell").first();
    await tile.press(key);
    await expect(page.locator(".crew-card.selected")).toBeInViewport({ ratio: 0.98 });
    await tile.press("Enter");
    await tile.press("Enter");
    const choice = page.locator(`[data-upgrade="${upgrade}"]`);
    await expect(choice).toBeVisible();
    const pager = page.locator(key === "1" ? "#crew-next" : "#crew-prev");
    await expect(pager).toBeEnabled();
    await pager.press("Enter");
    await choice.focus();
    for (const shortcut of ["9", "x", "p", "n", "g"]) await page.keyboard.press(shortcut);
    await expect(choice).toBeFocused();
    await expect(page.locator("#status")).toHaveText("Mission in progress");
    await choice.press("Enter");
    await expect(tile).toHaveAccessibleName(new RegExp(name));
    await expect(page.locator("#upgrade-options button")).toHaveCount(0);
  });
}

test("only configured Labs visits offer a return link outside active play", { tag: "@regression" }, async ({ page }) => {
  await page.goto("/?from=labs&returnUrl=https://example.org");
  const link = page.locator(".labs-return");
  await expect(page.locator("#start")).toBeEnabled();
  if (!process.env.AVA_LABS_RETURN_URL) {
    await expect(link).toHaveCount(0);
    return;
  }
  await expect(link).toHaveAttribute("href", "https://www.treydmarktech.com/labs");
  await expect(link).toBeVisible();
  await page.locator("#start").click();
  await expect(link).toBeHidden();
  await page.locator("#pause").click();
  await expect(link).toBeVisible();
});
