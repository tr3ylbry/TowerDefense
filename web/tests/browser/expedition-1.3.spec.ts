import { test, expect } from "@playwright/test";

test(
  "launch shortcuts, illustrated sectors and separate challenge badges",
  { tag: "@regression" },
  async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.addInitScript(() => {
      localStorage.setItem(
        "ava-challenge-badges-v1",
        JSON.stringify(["first-contact/hard", "invalid/unknown"]),
      );
    });
    await page.goto("/");
    await expect(page.locator("#quick-play")).toBeInViewport({ ratio: 1 });
    await page
      .getByRole("button", { name: "Start Campaign", exact: true })
      .click();
    await expect(page.locator("#briefing-title")).toHaveText("First Contact");
    await page.locator("#campaign-back").click();
    await expect(page.locator("#badges-first-contact")).toHaveText(
      "Badges · Hard",
    );
    await expect(page.locator("#campaign-progress")).toContainText("0 / 18");
    await expect(page.locator("#route-nest")).toHaveText("Locked");
    await page.locator('[data-jump="nest"]').click();
    await expect(page.locator("#sector-nest")).toBeFocused();
    await page.locator("#campaign-reset").click();
    await page.locator("#campaign-reset-confirm").click();
    await expect(page.locator("#badges-first-contact")).toBeEmpty();
    expect(
      await page.evaluate(() =>
        localStorage.getItem("ava-challenge-badges-v1"),
      ),
    ).toBeNull();
  },
);

test(
  "larger battlefield keeps Moon Zeus choices visible and the tip dismissible",
  { tag: "@regression" },
  async ({ page }, info) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.locator("#quick-play").click();
    const board = page.locator(".board-stack");
    expect((await board.boundingBox())!.width).toBeGreaterThan(650);
    await page.locator('[data-tower="zeus"]').click();
    const tile = page.getByRole("gridcell").first();
    await tile.click();
    await expect(page.locator("#lesson")).toBeVisible();
    await page.locator("#dismiss-lesson").click();
    await expect(page.locator("#lesson")).toBeHidden();
    await tile.click();
    await page.screenshot({ path: info.outputPath("desktop.png") });
    for (const path of ["nova", "lance"])
      await expect(
        page.locator('[data-upgrade="' + path + '"]'),
      ).toBeInViewport({ ratio: 1 });
    await page.locator('[data-upgrade="nova"]').click();
    await expect(tile).toHaveAccessibleName(/Moon Zeus \(Nova Field\)/);
    await page.locator("#crew-stats-toggle").click();
    await expect(page.locator("#crew-stats")).toContainText("1.4 tiles");
  },
);

test(
  "after rotation the selected crew card returns and the field jump works",
  { tag: "@regression" },
  async ({ page }, info) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto("/");
    await page.locator("#quick-play").click();
    await expect(page.locator("#crew-jump")).toBeInViewport();
    await page.screenshot({ path: info.outputPath("landscape.png") });
    await page.locator("#crew-jump").click();
    await expect(page.locator('[data-tower="astro"]')).toBeFocused();
    await page.getByRole("gridcell").first().press("7");
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('[data-tower="tars"]')).toBeInViewport({
      ratio: 0.97,
    });
    await page.screenshot({ path: info.outputPath("portrait.png") });
  },
);
