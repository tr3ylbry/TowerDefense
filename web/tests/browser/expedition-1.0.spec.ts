import { test, expect } from "@playwright/test";
import { slowRuntime } from "./slow-runtime";
import { ALIEN_ANIMATIONS } from "../../src/game/alien-animation";
test.beforeEach(slowRuntime);
test.use({
  video:
    process.env.AVA_RECORD_ANIMATION === "1"
      ? { mode: "on", size: { width: 1280, height: 900 } }
      : "off",
});

test("both anatomy pilots animate, pause and reduce motion on all environments", { tag: "@dev-only" }, async ({
  page,
}, info) => {
  await page.goto("/tests/fixtures/aliens-animation-lab.html");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
  const first = await page.locator("body").getAttribute("data-frames");
  await expect
    .poll(() => page.locator("body").getAttribute("data-frames"))
    .not.toBe(first);
  await page.locator("#pause").click();
  const paused = await page.locator("body").getAttribute("data-frames");
  await page.waitForTimeout(250);
  await expect(page.locator("body")).toHaveAttribute("data-frames", paused!);
  await page.locator("#speed").click();
  await expect(page.locator("#speed")).toHaveText("2×");
  await page.locator("#pause").click();
  await expect
    .poll(() => page.locator("body").getAttribute("data-frames"))
    .not.toBe(paused);
  await page.locator("#reduce").check();
  await expect(page.locator("body")).toHaveAttribute(
    "data-frames",
    "6,24,32,4,16,24",
  );
  await page.waitForTimeout(250);
  await expect(page.locator("body")).toHaveAttribute(
    "data-frames",
    "6,24,32,4,16,24",
  );
  await page.screenshot({
    path: info.outputPath("both-pilots-reduced.png"),
    fullPage: true,
  });
  await page.locator("#reduce").uncheck();
  await page.screenshot({
    path: info.outputPath("both-pilots.png"),
    fullPage: true,
  });
});

test("illustrated roster survives actual spawned combat, pause, art comparison, speed, reduced motion and restarts", { tag: ["@dev-only", "@combat"] }, async ({
  page,
}, info) => {
  test.setTimeout(180000);
  const errors: string[] = [],
    atlases: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/-animation.webp$/.test(r.url()))
      atlases.push(r.url());
  });
  await page.goto("/");
  let observedHeavyWarning = false;
  const heavyWarnings: string[] = [];
  await page.exposeFunction("recordHeavyWarning", (label: string) => {
    if (label.includes("Gargantua")) {
      observedHeavyWarning = true;
      if (heavyWarnings.at(-1) !== label) heavyWarnings.push(label);
    }
  });
  // Capture the transient public warning even while a slow control action runs.
  await page.locator("#incoming-summary").evaluate((element) => {
    const record = (window as Window & {recordHeavyWarning?: (label: string) => Promise<void>}).recordHeavyWarning!;
    const read = () => { void record(element.textContent ?? ""); };
    new MutationObserver(read).observe(element, {childList:true,characterData:true,subtree:true});
    read();
  });
  await page.locator("#start").click();
  await page.locator('[data-tower="astro"]').click();
  for (let lane = 1; lane <= 4; lane++)
    await page.getByRole("gridcell", { name: `Lane ${lane}, tile 1, empty`, exact: true }).click();
  await page.locator("#speed").click();
  const deadline = Date.now() + 90000;
  preparation: while (Date.now() < deadline && (await page.locator("#wave-number").innerText()) !== "4") {
    for (let lane = 1; lane <= 6; lane++) {
      if (observedHeavyWarning) break preparation;
      const empty = page.getByRole("gridcell", { name: `Lane ${lane}, tile 1, empty`, exact: true });
      if ((await empty.count()) && Number(await page.locator("#credits").innerText()) >= 50) {
        await page.locator('[data-tower="astro"]').click();
        await empty.click();
      }
    }
    const covered = await page.getByRole("gridcell", { name: /tile 1, Astro Joe/ }).count();
    if (covered === 6) {
      for (const lane of [4, 1, 2, 3, 5, 6]) {
        if (observedHeavyWarning) break preparation;
        const empty = page.getByRole("gridcell", { name: `Lane ${lane}, tile 2, empty`, exact: true });
        // Keep the price of a frontline barrier in reserve.
        if ((await empty.count()) && Number(await page.locator("#credits").innerText()) >= 135) {
          await page.locator('[data-tower="tars"]').click();
          await empty.click();
        }
      }
      if (await page.locator("#call-wave").isEnabled()) await page.locator('#battle-grid [tabindex="0"]').press("n");
    }
    await page.waitForTimeout(150);
  }
  await expect(page.locator("#wave-number")).toHaveText("4");
  await page.locator("#speed").click();
  await expect.poll(() => observedHeavyWarning, {timeout:45000}).toBe(true);
  await info.attach("heavy-arrival-warning.json", {body:JSON.stringify(heavyWarnings),contentType:"application/json"});
  // One tile behind the entry gives slow drivers time to prepare real contact.
  const heavyCell = page.getByRole("gridcell", { name: /^Lane 4, tile 8,/ });
  const healthHistory: (number | null)[] = [];
  let previousHealth: number | null = null;
  let observedHeavyStrike = false;
  // Read every public UI update, even while a control action is in flight.
  // Guns clear the earlier crowd; no enemies, credits or game time are injected.
  await page.exposeFunction("recordBarrierHealth", (label: string | null) => {
    const match = label?.match(/Asteroid, (\d+) health$/);
    const health = match ? Number(match[1]) : null;
    if (health !== previousHealth) healthHistory.push(health);
    if (health !== null && previousHealth !== null && previousHealth - health === 100)
      observedHeavyStrike = true;
    previousHealth = health;
  });
  await heavyCell.evaluate((cell) => {
    const record = (window as Window & { recordBarrierHealth?: (label: string | null) => Promise<void> }).recordBarrierHealth!;
    new MutationObserver(() => { void record(cell.getAttribute("aria-label")); })
      .observe(cell, { attributes: true, attributeFilter: ["aria-label"] });
  });
  await page.locator('[data-tower="wall"]').click();
  const contactDeadline = Date.now() + 60000;
  while (!observedHeavyStrike && Date.now() < contactDeadline) {
    if ((await heavyCell.getAttribute("aria-label"))?.endsWith("empty") && Number(await page.locator("#credits").innerText()) >= 35)
      await heavyCell.click();
    await page.waitForTimeout(75);
  }
  await info.attach("lane-4-health.json", { body: JSON.stringify(healthHistory), contentType: "application/json" });
  expect(observedHeavyStrike, `Public barrier health records a 100-point strike: ${JSON.stringify(healthHistory)}`).toBe(true);
  await expect(page.locator("#speed")).toHaveText("1×");

  await page.screenshot({
    path: info.outputPath("real-both-combat.png"),
    fullPage: true,
  });
  await page.locator("#pause").click();
  const cells = await page
    .getByRole("gridcell")
    .evaluateAll((es) => es.map((e) => e.getAttribute("aria-label")));
  const bank = await page.locator("#credits").innerText();
  await page.waitForTimeout(350);
  for (let cycle = 0; cycle < 2; cycle++) {
    await page.locator("#art-toggle").click();
    await expect(page.locator("html")).toHaveClass(/original-art/);
    await expect(page.locator("#asset-dialog")).not.toBeVisible();
    await page.locator("#art-toggle").click();
    await expect(page.locator("html")).not.toHaveClass(/original-art/);
    expect(
      await page
        .getByRole("gridcell")
        .evaluateAll((es) => es.map((e) => e.getAttribute("aria-label"))),
    ).toEqual(cells);
    await expect(page.locator("#credits")).toHaveText(bank);
  }
  await page.locator("#motion-toggle").click();
  await page.locator("#pause").click();
  await page.waitForTimeout(800);
  await page.locator("#pause").click();
  await page.locator("#motion-toggle").click();
  await page.locator("#speed").click();
  await page.locator("#pause").click();
  await page.waitForTimeout(800);
  await page.locator("#pause").click();
  for (let cycle = 0; cycle < 3; cycle++) {
    await page.locator("#restart").click();
    await page.locator("#restart-confirm").click();
    await expect(page.locator("#credits")).toHaveText("230");
    await expect(page.locator("canvas")).toHaveCount(1);
    if (cycle < 2) {
      await page.locator("#start").click();
      await page.locator("#pause").click();
    }
  }
  for (const kind of Object.keys(ALIEN_ANIMATIONS))
    expect(atlases.filter((url) => url.endsWith(`${kind}-animation.webp`))).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("failed Gargantua atlas blocks readiness, retries cleanly and keeps other environments deferred", { tag: "@regression" }, async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.route("**/gargantua-animation.webp", (r) => r.abort());
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Retry loading", exact: true }),
  ).toBeEnabled();
  await expect(page.locator("#start")).not.toHaveText("Begin mission");
  await page.unroute("**/gargantua-animation.webp");
  await page
    .getByRole("button", { name: "Retry loading", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Begin mission", exact: true }),
  ).toBeEnabled();
  expect(
    requests.some(
      (r) => r.includes("sky-bridge.webp") || r.includes("/nest.webp"),
    ),
  ).toBe(false);
  await expect(page.locator("canvas")).toHaveCount(1);
});

test("phone actions use centered vector icons and landscape overview shows every lane", { tag: "@regression" }, async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("#start")).toBeEnabled();
  for (const selector of ["#campaign-nav", "#guide-open", "#start"]) {
    await expect(page.locator(`${selector} .action-arrow`)).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(page.locator(selector)).not.toContainText("↗");
  }
  const centeredAction = async () => {
    const offset = await page.locator("#start").evaluate((button) => {
      const children = [...button.children].map((e) => e.getBoundingClientRect());
      const outer = button.getBoundingClientRect();
      const center = (children[0].left + children.at(-1)!.right) / 2;
      return Math.abs(center - (outer.left + outer.width / 2));
    });
    expect(offset).toBeLessThan(2);
  };
  await centeredAction();
  await page.locator("#start").click();
  for (const viewport of [
    { width: 667, height: 320 },
    { width: 844, height: 390 },
    { width: 852, height: 393 },
  ]) {
    await page.setViewportSize(viewport);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator(".mission-bar")).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".board-stack")).toBeInViewport({ ratio: 1 });
    const scroll = await page.locator(".battle-scroll").evaluate((e) => ({
      height: e.clientHeight,
      content: e.scrollHeight,
    }));
    expect(scroll.content - scroll.height).toBeLessThanOrEqual(1);
    for (let lane = 1; lane <= 6; lane++)
      await expect(
        page.getByRole("gridcell", {
          name: `Lane ${lane}, tile 9, empty`,
          exact: true,
        }),
      ).toBeInViewport({ ratio: 1 });
  }
  await page.screenshot({ path: info.outputPath("landscape-overview.png") });
  await page.locator("#field-zoom").click();
  await expect(page.locator("#field-zoom")).toHaveAccessibleName(
    "Show battlefield overview",
  );
  const enlarged = await page.locator(".board-stack").boundingBox();
  expect(enlarged!.width).toBeGreaterThanOrEqual(660);
  await page
    .getByRole("gridcell", { name: "Lane 6, tile 9, empty", exact: true })
    .click();
  await expect(
    page.getByRole("gridcell", {
      name: /^Lane 6, tile 9, Astro Joe, \d+ health$/,
    }),
  ).toBeAttached();
  const deployed = await page.getByRole("gridcell", { name: /^Lane 6, tile 9, Astro Joe, \d+ health$/ }).getAttribute("aria-label");
  const health = Number(deployed!.match(/(\d+) health$/)![1]);
  expect(health).toBeGreaterThan(0);
  expect(health).toBeLessThanOrEqual(260);
  await page.locator("#field-zoom").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#pause").click();
  await centeredAction();
  await expect(page.locator("#start")).toHaveAccessibleName("Resume mission");
});
