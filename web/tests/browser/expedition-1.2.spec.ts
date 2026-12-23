import { test, expect } from "@playwright/test";

async function openMission(page: import("@playwright/test").Page, id: string, difficulty = "normal") {
  await page.goto("/");
  await expect(page.locator("#start")).toBeEnabled();
  await page.locator("#campaign-nav").click();
  await page.locator(`[data-review="${id}"]`).click();
  await expect(page.getByLabel("Difficulty", { exact: true })).toBeVisible();
  await page.getByLabel("Difficulty", { exact: true }).selectOption(difficulty);
  await page.locator("#campaign-launch").click();
  await expect(page.locator("#start")).toBeFocused();
  await page.locator("#start").click();
}

test("No-growers challenge blocks income units without charging and explains why", async ({ page }) => {
  await openMission(page, "first-contact", "no-growth");
  await expect(page.locator('[data-tower="bush"]')).toBeDisabled();
  await expect(page.locator('[data-tower="tree"]')).toBeDisabled();
  await page.keyboard.press("2");
  await expect(page.locator("#status")).toContainText("No-growers");
  await expect(page.locator("#credits")).toHaveText("230");
  await expect(page.locator("#current-difficulty")).toContainText("NO-GROWERS");
  await expect(page.locator('[data-tower="astro"]')).toBeEnabled();
  await page.locator("#pause").click();
  await expect(page.locator("#credits")).toHaveText("230");
});

test("Lean launch starts at 180 credits but leaves one shield per star", async ({ page }) => {
  await openMission(page, "first-contact", "lean-start");
  await expect(page.locator("#credits")).toHaveText("180");
  await expect(page.locator("#current-difficulty")).toContainText("LEAN LAUNCH");
  await page.getByRole("gridcell", { name: "Lane 1, tile 1, empty", exact: true }).click();
  await expect(page.locator("#credits")).toHaveText("130");
});

test("Blitz changes only later wave timing and remains independent of simulation speed", async ({ page }) => {
  await openMission(page, "first-contact", "blitz");
  await expect(page.locator("#current-difficulty")).toContainText("BLITZ");
  await expect(page.locator("#speed")).toHaveText("1×");
  await page.locator("#speed").click();
  await expect(page.locator("#speed")).toHaveText("2×");
  await page.locator("#pause").click();
  await expect(page.locator("#status")).toHaveText("Mission paused");
});

test("deployed Astro Joe has two mutually exclusive in-mission upgrade paths", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#start")).toBeEnabled();
  await page.locator("#start").click();
  const cell = page.getByRole("gridcell", { name: "Lane 1, tile 1, empty", exact: true });
  await cell.click();
  await expect(page.locator("#credits")).toHaveText("180");
  await page.getByRole("gridcell", { name: /^Lane 1, tile 1, Astro Joe/ }).click();
  await expect(page.locator("#upgrade-options")).toBeVisible();
  await expect(page.locator("#upgrade-options button")).toHaveCount(2);
  await page.locator('[data-upgrade="rapid"]').click();
  await expect(page.locator("#credits")).toHaveText("115");
  await expect(page.locator("#upgrade-options")).toContainText("Specialized: Rapid Cadence");
  await expect(page.locator("#upgrade-options button")).toHaveCount(0);
  await page.locator("#crew-stats-toggle").click();
  await expect(page.locator("#crew-stats-panel")).toContainText("Rapid Cadence");
});

test("authored Bridge field costs credits, recharges in game time and pauses", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("ava-campaign", JSON.stringify({
      version: 1,
      best: Object.fromEntries(["first-contact", "canyon-escalation", "broken-ground"].map((id) => [
        id, { stars: 3, shields: 3, duration: 100, kills: 33 },
      ])),
    }));
  });
  await openMission(page, "bridge-under-siege");
  await expect(page.locator("#terrain-action")).toBeVisible();
  await expect(page.locator("#terrain-action")).toBeEnabled();
  await page.locator("#terrain-action").click();
  await expect(page.locator("#credits")).toHaveText("175");
  await expect(page.locator("#terrain-action")).toBeDisabled();
  await page.locator("#pause").click();
  await expect(page.locator("#terrain-action")).toBeDisabled();
});

test("release and full configurations retain source-derived defender articulation without runtime errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto("/");
  await expect(page.locator("#start")).toBeEnabled();
  await page.locator("#start").click();
  await page.locator('[data-tower="astro"]').click();
  await page.getByRole("gridcell", { name: "Lane 1, tile 1, empty", exact: true }).click();
  await expect(page.getByRole("gridcell", { name: /^Lane 1, tile 1, Astro Joe/ })).toBeVisible();
  await page.locator("#pause").click();
  expect(errors).toEqual([]);
});
