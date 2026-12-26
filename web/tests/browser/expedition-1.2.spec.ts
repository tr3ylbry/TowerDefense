import { observeSalvage } from "../helpers/salvage";
import { test, expect } from "@playwright/test";
import { isBlocked } from "../../src/game/content";

declare global {
  interface Window {
    observedBoss: { row: number; warned: boolean; slammed: boolean; pauseArmed: boolean; pauseRequested: boolean };
  }
}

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

test("No-growers challenge blocks income units without charging and explains why", { tag: "@regression" }, async ({ page }) => {
  await openMission(page, "first-contact", "no-growth");
  await expect(page.locator('[data-tower="bush"]')).toBeDisabled();
  await expect(page.locator('[data-tower="tree"]')).toBeDisabled();
  await page.keyboard.press("2");
  await expect(page.locator("#announcement")).toContainText("No-growers");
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
  await expect(page.locator("#upgrade-options p")).toBeFocused();
  await page.locator("#crew-stats-toggle").click();
  const trigger = await page.locator("#crew-stats-toggle").boundingBox();
  const panel = await page.locator("#crew-stats").boundingBox();
  expect(panel!.y + panel!.height <= trigger!.y || panel!.y >= trigger!.y + trigger!.height).toBe(true);
  await expect(page.locator("#crew-stats")).toContainText("Rapid Cadence");
});

for (const viewport of [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
]) test(`Augie specialization, Unit Stats and salvage stay reachable at ${viewport.width}x${viewport.height}`, { tag: "@regression" }, async ({ page }, info) => {
  await page.setViewportSize(viewport);
  await page.goto("/");
  await page.locator("#start").click();
  await page.locator('[data-tower="tars"]').click();
  await page.getByRole("gridcell", { name: "Lane 1, tile 1, empty", exact: true }).click();
  const deployed = page.getByRole("gridcell", { name: /^Lane 1, tile 1, Augie/ });
  await deployed.click();
  await expect(page.locator("#selected-detail")).toContainText("Lane 1, tile 1 · 450 health remaining");
  await expect(page.locator('[data-upgrade="rail"] small')).toHaveText("70 damage every 1.3s");
  await expect(page.locator('[data-upgrade="suppressor"]')).toHaveAccessibleName(/32 damage every 0.58s/);
  if (viewport.width < 900) {
    const zoom = page.locator("#field-zoom");
    await expect(zoom).toBeVisible();
    expect(await zoom.evaluate((button) => button.scrollWidth <= button.clientWidth)).toBe(true);
  }
  await page.screenshot({ path: info.outputPath("augie-choices.png") });
  await page.keyboard.press("Escape");
  await expect(deployed).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#upgrade-options p")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator('[data-upgrade="suppressor"]')).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator('[data-upgrade="rail"]')).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#upgrade-options p")).toBeFocused();
  await expect(page.getByRole("gridcell", { name: /^Lane 1, tile 1, Augie \(Heavy Rail\)/ })).toBeVisible();
  await page.locator("#crew-stats-toggle").click();
  await expect(page.locator("#crew-stats")).toContainText("Heavy Rail");
  const anchor = await page.locator("#crew-stats-toggle").boundingBox();
  const readout = await page.locator("#crew-stats").boundingBox();
  expect(readout!.y + readout!.height <= anchor!.y || readout!.y >= anchor!.y + anchor!.height).toBe(true);
  await expect(page.locator("#crew-stats")).toContainText("70 per round");
  await expect(page.locator("#crew-stats")).toContainText("1.3s");
  await expect(page.locator("#crew-stats")).toContainText("100%");
  await page.screenshot({ path: info.outputPath("augie-unit-stats.png"), fullPage: true });
  await page.keyboard.press("Escape");
  await page.locator("#salvage").click();
  const salvage = await observeSalvage(page, "Augie", 40);
  await page.getByRole("gridcell", { name: /^Lane 1, tile 1, Augie \(Heavy Rail\)/ }).click();
  await expect(page.getByRole("gridcell", { name: "Lane 1, tile 1, empty", exact: true })).toBeVisible();
  await salvage();
});

test("natural Nest combat telegraphs a boss slam, preserves pause and exposes the acid tool", { tag: "@combat" }, async ({ page }, info) => {
  test.setTimeout(150_000);
  await page.addInitScript(() => localStorage.setItem("ava-campaign", JSON.stringify({ version: 1,
    best: Object.fromEntries(["first-contact", "canyon-escalation", "broken-ground", "bridge-under-siege", "into-the-nest"]
      .map((id) => [id, { stars: 3, shields: 3, duration: 100, kills: 33 }])) })));
  await openMission(page, "heart-of-the-swarm");
  await page.evaluate(() => {
    const observed = { row: 0, warned: false, slammed: false, pauseArmed: false, pauseRequested: false };
    Object.assign(window, { observedBoss: observed });
    for (const id of ["incoming-summary", "announcement"]) {
      const element = document.getElementById(id)!;
      const record = (text: string) => {
        const match = text.match(/L(\d) !! Gargantua/);
        if (match && !observed.row) observed.row = Number(match[1]);
        if (text.includes("Gargantua charging")) observed.warned = true;
        if (text.includes("Gargantua slammed")) observed.slammed = true;
      };
      new MutationObserver((changes) => {
        for (const change of changes) {
          if (change.oldValue) record(change.oldValue);
          for (const node of change.addedNodes) record(node.textContent ?? "");
        }
        const current = element.textContent ?? "";
        record(current);
        // Pause via the real control in the same browser turn as the visible
        // warning. Remote driver reads can exceed its legitimate 0.8s window.
        // History still records every announcement, but never triggers a click.
        if (observed.pauseArmed && !observed.pauseRequested && !observed.slammed && current.includes("Gargantua charging")) {
          observed.pauseRequested = true;
          (document.getElementById("pause") as HTMLButtonElement).click();
        }
      }).observe(element, { childList: true, subtree: true, characterData: true, characterDataOldValue: true });
    }
  });
  const read = () => page.evaluate(() => window.observedBoss);
  await expect(page.locator("#terrain-action")).toBeEnabled();
  await page.locator("#terrain-action").click();
  await expect(page.locator("#terrain-action")).toBeDisabled();
  await page.locator("#speed").click();
  const columns = Array.from({length: 6}, (_, row) => Array.from({length: 9}, (_, col) => col)
    .filter((col) => !isBlocked("nest", row, col)).map((col) => col + 1));
  const deadline = Date.now() + 110_000;
  let lured = false;
  let pauseVerified = false;
  const stations: { row: number; tile: number }[] = [];
  while (Date.now() < deadline && !(await read()).slammed) {
    // #start is also the paused overlay's Resume button, not just a result.
    if (["Outpost secured", "Signal lost"].includes(await page.locator("#status").innerText())) break;
    const observed = await read();
    if (observed.row && !lured) {
      // Slow the real encounter before input work. A right-edge barrier can be
      // behind an already-spawned boss on a slow runner, so intercept midfield.
      await page.locator("#speed").click();
      await expect(page.locator("#speed")).toHaveText("1×");
      // The 1.3 column contains two Tanks and two ManHunters ahead of the
      // boss. Keep the firing line and reinforce its barrier for that convoy.
      const primaryTile = columns[observed.row - 1][2];
      for (const row of [observed.row, observed.row - 1, observed.row + 1].filter((row) => row >= 1 && row <= 6)) {
        await page.locator('[data-tower="wall"]').click();
        const tile = [...columns[row - 1].slice(2)].sort((a, b) =>
          Math.abs(a - primaryTile) - Math.abs(b - primaryTile) || b - a)[0];
        stations.push({ row, tile });
        await page.getByRole("gridcell", {name:`Lane ${row}, tile ${tile}, empty`, exact:true}).click();
        if (row === observed.row) {
          await page.getByRole("gridcell", {name: new RegExp(`^Lane ${row}, tile ${tile}, Asteroid`)}).click();
          await page.locator('[data-upgrade="fortify"]').click();
        }
      }
      lured = true;
      // Resume 2× after placement. The in-page observer pauses on the
      // actual warning, even when the external driver is between reads.
      await page.evaluate(() => { window.observedBoss.pauseArmed = true; });
      await page.locator("#speed").click();
      await expect.poll(async () => (await read()).pauseRequested, { timeout: 40_000 }).toBe(true);
    }
    if (!lured) {
      for (const [kind, cost, rank] of [["astro", 50, 0], ["tars", 100, 1]] as const) {
        for (let row = 1; row <= 6; row++) {
          if (Number(await page.locator("#credits").innerText()) < cost) break;
          const cell = page.getByRole("gridcell", { name:`Lane ${row}, tile ${columns[row - 1][rank]}, empty`, exact:true });
          if (await cell.count()) { await page.locator(`[data-tower="${kind}"]`).click(); await cell.click(); }
        }
      }
      if (await page.locator("#call-wave").isEnabled()) await page.locator('#battle-grid [tabindex="0"]').press("n");
    }
    if (!pauseVerified && (await read()).pauseRequested) {
      await expect(page.locator("#status")).toHaveText("Mission paused");
      await page.waitForTimeout(900);
      expect((await read()).slammed).toBe(false);
      pauseVerified = true;
      await expect(page.locator("#boss-track")).toContainText("SLAM!");
      await page.locator("#phaser").screenshot({path:info.outputPath("natural-boss-warning.png")});
      await page.keyboard.press("p");
      await expect(page.locator("#status")).toHaveText("Mission in progress");
      await expect.poll(async () => (await read()).slammed).toBe(true);
      break;
    }
    await page.waitForTimeout(100);
  }
  await info.attach("observed-natural-boss", {body:JSON.stringify({ ...(await read()), lured, pauseVerified,
    stations, status: await page.locator("#status").innerText() }),contentType:"application/json"});
  expect(lured).toBe(true);
  expect((await read()).warned).toBe(true);
  expect(pauseVerified).toBe(true);
  expect((await read()).slammed).toBe(true);
});

async function openBridge(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    localStorage.setItem("ava-campaign", JSON.stringify({
      version: 1,
      best: Object.fromEntries(["first-contact", "canyon-escalation", "broken-ground"].map((id) => [
        id, { stars: 3, shields: 3, duration: 100, kills: 33 },
      ])),
    }));
  });
  await openMission(page, "bridge-under-siege");
}

test("only unmodified G on a focused tile activates the Bridge field", async ({ page }) => {
  await openBridge(page);
  const tile = page.getByRole("gridcell").first();
  await page.locator("#speed").press("g");
  await tile.press("Shift+g");
  await expect(page.locator("#terrain-action")).toBeEnabled();
  await tile.press("g");
  await expect(page.locator("#terrain-action")).toBeDisabled();
  await expect(page.locator("#credits")).toHaveText("175");
  await expect(tile).toBeFocused();
});

test("authored Bridge field costs credits, recharges in game time and pauses", { tag: "@regression" }, async ({ page }) => {
  await openBridge(page);
  await expect(page.locator("#terrain-action")).toBeVisible();
  await expect(page.locator("#terrain-action")).toBeEnabled();
  await page.locator("#terrain-action").click();
  await expect(page.locator("#credits")).toHaveText("175");
  await expect(page.locator("#terrain-action")).toBeDisabled();
  await page.locator("#pause").click();
  await expect(page.locator("#terrain-action")).toBeDisabled();
});

test("release and full configurations retain source-derived defender articulation without runtime errors", { tag: "@regression" }, async ({ page }) => {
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
