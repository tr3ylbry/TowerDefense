import { test, expect } from "@playwright/test";

test("defers comparison and other environments, then caches completed art transitions", { tag: ["@dev-only", "@regression"] }, async ({
  page,
}) => {
  const requests: string[] = [],
    textureRequests: string[] = [];
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (url.protocol !== "http:") return;
    requests.push(url.pathname);
    // CSS may report a cache-hit request; count the renderer's actual image-loader batches.
    if (
      r.resourceType() === "xhr" &&
      /^\/art\/.+\.(png|webp)$/.test(url.pathname)
    )
      textureRequests.push(url.pathname);
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Begin mission", exact: true }),
  ).toBeEnabled();
  expect(requests).not.toContain("/art/astro-joe-idle.png");
  expect(requests).not.toContain("/art/tank-walk.png");
  expect(requests).not.toContain("/art/stage-two.webp");
  expect(requests).not.toContain("/art/stage-three.webp");
  await page.locator("#start").click();
  await page
    .getByRole("gridcell", { name: "Lane 1, tile 1, empty", exact: true })
    .click();
  await page.locator("#pause").click();
  const bank = await page.locator("#credits").innerText();
  await page.locator("#art-toggle").click();
  await expect(page.locator("html")).toHaveClass(/original-art/);
  await expect(page.locator("#asset-dialog")).not.toBeVisible();
  expect(requests).toContain("/art/astro-joe-idle.png");
  const count = textureRequests.length;
  await page.locator("#art-toggle").click();
  await expect(page.locator("html")).not.toHaveClass(/original-art/);
  await page.locator("#art-toggle").click();
  await expect(page.locator("html")).toHaveClass(/original-art/);
  expect(textureRequests.length).toBe(count);
  await expect(page.locator("#credits")).toHaveText(bank);
  await expect(
    page.getByRole("gridcell", { name: /Lane 1, tile 1, Astro Joe/ }),
  ).toBeAttached();
  expect(errors).toEqual([]);
});

test("slow artwork pauses live play and commits the style only after the required batch finishes", { tag: ["@dev-only", "@regression"] }, async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route("**/art/astro-joe-idle.png", async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Begin mission", exact: true })
    .click();
  await page
    .getByRole("gridcell", { name: "Lane 1, tile 1, empty", exact: true })
    .click();
  await page.locator("#art-toggle").click();
  await expect(page.locator("#asset-dialog")).toBeVisible();
  const bank = await page.locator("#credits").innerText();
  await page.waitForTimeout(600);
  await expect(page.locator("#credits")).toHaveText(bank);
  await expect(page.locator("html")).not.toHaveClass(/original-art/);
  await expect(page.locator("#battle-grid")).toHaveJSProperty("inert", true);
  release();
  await expect(page.locator("html")).toHaveClass(/original-art/);
  await expect(page.locator("#asset-dialog")).not.toBeVisible();
  await expect(page.locator("#battle-grid")).toHaveJSProperty("inert", false);
  await expect(
    page.getByRole("gridcell", { name: /Lane 1, tile 1, Astro Joe/ }),
  ).toBeVisible();
});

test("failed comparison can cancel or retry without resetting a paused mission", { tag: "@dev-only" }, async ({
  page,
}) => {
  let fail = true;
  await page.route("**/art/astro-joe-idle.png", (route) =>
    fail ? route.abort() : route.continue(),
  );
  await page.goto("/");
  await page
    .getByRole("button", { name: "Begin mission", exact: true })
    .click();
  await page
    .getByRole("gridcell", { name: "Lane 1, tile 1, empty", exact: true })
    .click();
  await page.locator("#pause").click();
  const bank = await page.locator("#credits").innerText();
  await page.locator("#art-toggle").click();
  await expect(
    page.getByRole("heading", { name: "Artwork did not arrive." }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Keep current mission", exact: true })
    .click();
  await expect(page.locator("html")).not.toHaveClass(/original-art/);
  await expect(page.locator("#credits")).toHaveText(bank);
  await page.locator("#art-toggle").click();
  await expect(
    page.getByRole("button", { name: "Retry artwork", exact: true }),
  ).toBeVisible();
  fail = false;
  await page
    .getByRole("button", { name: "Retry artwork", exact: true })
    .click();
  await expect(page.locator("html")).toHaveClass(/original-art/);
  await expect(page.locator("#credits")).toHaveText(bank);
  await expect(page.locator("#pause")).toHaveAttribute(
    "aria-label",
    "Resume mission",
  );
  await expect(
    page.getByRole("gridcell", { name: /Lane 1, tile 1, Astro Joe/ }),
  ).toBeAttached();
});

test("failed destination resources preserve the existing map and a retry prepares a fresh destination", async ({
  page,
}) => {
  let fail = true;
  await page.route("**/art/expedition/sky-bridge.webp", (route) =>
    fail ? route.abort() : route.continue(),
  );
  await page.goto("/");
  await page
    .getByRole("button", { name: "Begin mission", exact: true })
    .click();
  await page
    .getByRole("gridcell", { name: "Lane 1, tile 1, empty", exact: true })
    .click();
  await page.locator("#map-open").click();
  await page.locator('[data-map="bridge"]').click();
  await expect(
    page.getByRole("heading", { name: "Artwork did not arrive." }),
  ).toBeVisible();
  await expect(page.locator("#location-name")).toHaveText("The Canyon");
  await page
    .getByRole("button", { name: "Keep current mission", exact: true })
    .click();
  await expect(
    page.getByRole("gridcell", { name: /Lane 1, tile 1, Astro Joe/ }),
  ).toBeVisible();
  fail = false;
  await page.locator("#map-open").click();
  await page.locator('[data-map="bridge"]').click();
  await expect(page.locator("#asset-dialog")).not.toBeVisible();
  await expect(page.locator("#location-name")).toHaveText("Sky Bridge");
  await expect(page.locator("#credits")).toHaveText("230");
  await expect(page.locator("#start")).toHaveText(/Begin mission/);
});

test("first-play guidance distinguishes firing coverage, income timing and salvage value", { tag: "@dev-only" }, async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#overlay-body")).toContainText(
    "Cover all six lanes",
  );
  await page
    .getByRole("button", { name: "Begin mission", exact: true })
    .click();
  await page.locator('[data-tower="bush"]').click();
  await page.locator("#crew-stats-toggle").click();
  await expect(page.locator("#crew-stats dl")).toContainText(/Gross payback\s*18s/);
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-tower="bush"]')).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("gridcell", { name: "Lane 1, tile 1, empty", exact: true })
    .click();
  await expect(page.locator("#coverage-status")).toContainText(
    "0/6 lanes armed",
  );
  await expect(page.locator("#supply-status")).toContainText("1 income unit");
  await page.locator('[data-tower="astro"]').click();
  await page
    .getByRole("gridcell", { name: "Lane 1, tile 2, empty", exact: true })
    .click();
  await expect(page.locator("#coverage-status")).toContainText(
    "1/6 lanes armed",
  );
  await page.locator('[data-tower="falcon"]').click();
  await expect(page.locator("#selected-detail")).toContainText(
    /Need \d+ more credits/,
  );
  await page.locator("#salvage").click();
  await page
    .getByRole("gridcell", { name: /Lane 1, tile 1, Money Bush/ })
    .focus();
  await expect(page.locator("#selected-detail")).toContainText(
    "Refund 24 credits",
  );
  await page.keyboard.press("Enter");
  await expect(page.locator("#announcement")).toContainText("for 24 credits");
});

test.describe("emulated touch", () => {
  test.use({ hasTouch: true });
  test("phone targets, far-cell placement, pan, landscape and reduced motion remain usable", { tag: "@dev-only" }, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page
      .getByRole("button", { name: "Begin mission", exact: true })
      .tap();
    for (const id of [
      "art-toggle",
      "speed",
      "pause",
      "field-zoom",
      "map-open",
      "salvage",
    ]) {
      const rect = await page.locator(`#${id}`).boundingBox();
      expect(rect?.width, `${id} touch width`).toBeGreaterThanOrEqual(44);
      expect(rect?.height, `${id} touch height`).toBeGreaterThanOrEqual(44);
    }
    await page.locator("#field-zoom").tap();
    await page
      .getByRole("gridcell", { name: "Lane 6, tile 9, empty", exact: true })
      .tap();
    await expect(
      page.getByRole("gridcell", { name: /Lane 6, tile 9, Astro Joe/ }),
    ).toBeVisible();
    expect(
      await page.locator(".battle-scroll").evaluate((el) => el.scrollLeft),
    ).toBeGreaterThan(0);
    await page.locator("#field-zoom").tap();
    await page.locator('[data-tower="falcon"]').tap();
    await expect(page.locator("#selected-detail")).toContainText(
      "Frontier Flagship",
    );
    await page.locator("#motion-toggle").tap();
    await expect(page.locator("html")).toHaveClass(/reduced-motion/);
    await page.setViewportSize({ width: 844, height: 390 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    await page.locator("#pause").tap();
    await expect(page.locator("#start")).toHaveText(/Resume mission/);
    await page.locator("#pause").tap();
    await page.locator("#restart").tap();
    await page.locator("#restart-confirm").tap();
    await expect(page.locator("#credits")).toHaveText("230");
    expect(errors).toEqual([]);
  });
});

test("audio can be enabled and disabled by a user gesture", { tag: "@smoke" }, async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.locator("#start")).toBeEnabled();
  await page.locator("#sound-toggle").click();
  await expect(page.locator("#sound-toggle")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page
    .getByRole("button", { name: "Begin mission", exact: true })
    .click();
  await page
    .getByRole("gridcell", { name: "Lane 1, tile 1, empty", exact: true })
    .click();
  await page.locator("#sound-toggle").click();
  await expect(page.locator("#sound-toggle")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  expect(errors).toEqual([]);
});

test("mission receipts explain actual spending and reset with the mission", async ({
  page,
}, info) => {
  // Allow startup, a real outcome, three layouts and captures on software-rendered CI.
  // The separate 35-second outcome requirement and all ledger assertions stay intact.
  test.setTimeout(75_000);
  await page.goto("/");
  await page
    .getByRole("button", { name: "Begin mission", exact: true })
    .click();
  await page
    .getByRole("gridcell", { name: "Lane 1, tile 1, empty", exact: true })
    .click();
  await page.locator("#speed").click();
  await expect(
    page.getByRole("button", { name: "Play again", exact: true }),
  ).toBeVisible({ timeout: 35000 });
  await expect(page.locator("#mission-receipt")).toBeVisible();
  await page.locator("#mission-receipt summary").click();
  await expect(page.locator("#receipt-summary")).toContainText("1 deployed");
  await expect(page.locator("#receipt-summary")).toContainText("50 spent");
  await expect(page.locator("#receipt-sources")).toContainText(
    "Started with 230.",
  );
  const ledger = page.getByRole("table", { name: "Started with 230." });
  await expect(
    ledger.getByRole("columnheader", { name: "Spacebucks" }),
  ).toBeVisible();
  await expect(
    ledger.getByRole("row", { name: "Crew purchases −50", exact: true }),
  ).toBeVisible();
  const amounts = await ledger.locator("td").allTextContents();
  const values = amounts.map((amount) => Number(amount.replace("−", "-")));
  const balance = Number(await page.locator("#credits").innerText());
  expect(
    values.slice(0, -1).reduce((total, amount) => total + amount, 230),
  ).toBe(balance);
  expect(values.at(-1)).toBe(balance);
  // A static terminal remains usable without decorative animation or pointer input.
  const disclosure = page.locator("#mission-receipt summary");
  await disclosure.focus();
  await disclosure.press("Enter");
  await expect(ledger).not.toBeVisible();
  await disclosure.press("Enter");
  await expect(ledger).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 1200 });
  await disclosure.scrollIntoViewIfNeeded();
  await page
    .locator("#overlay")
    .screenshot({ path: info.outputPath("mission-ledger-desktop.png") });
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    const bounds = await page
      .locator("#mission-receipt")
      .evaluate((receipt) => {
        const box = receipt.getBoundingClientRect();
        const overlay = document.querySelector("#overlay")!;
        const frame = overlay.getBoundingClientRect();
        return {
          fits: box.left >= frame.left && box.right <= frame.right,
          noOverflow: receipt.scrollWidth <= receipt.clientWidth,
          canScroll: overlay.scrollHeight > overlay.clientHeight,
          scrollable: getComputedStyle(overlay).overflowY === "auto",
        };
      });
    expect(bounds).toEqual({
      fits: true,
      noOverflow: true,
      canScroll: true,
      scrollable: true,
    });
    await ledger
      .getByRole("rowheader", { name: "Ending balance", exact: true })
      .scrollIntoViewIfNeeded();
    await expect(
      ledger.getByRole("rowheader", { name: "Ending balance", exact: true }),
    ).toBeInViewport();
    if (viewport.width === 390)
      await page
        .locator("#overlay")
        .screenshot({ path: info.outputPath("mission-ledger-phone.png") });
  }
  await disclosure.focus();
  await page.keyboard.press("Enter");
  await expect(ledger).not.toBeVisible();
  await page.locator("#tactical-report summary").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#tactical-rows")).toContainText("Astro Joe");
  await expect(page.locator("#tactical-rows tr")).toHaveCount(1);
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(viewport);
    const scroller = page.getByRole("region", { name: "Scrollable defender performance table" });
    // A viewport change can leave the already-focused region offscreen. Enter
    // it through the real tab sequence, as a keyboard user would.
    await page.locator("#tactical-report summary").focus();
    await page.keyboard.press("Tab");
    await expect(scroller).toBeFocused();
    await expect(scroller).toBeInViewport();
    await expect(page.locator("#overlay")).toHaveCSS("overflow-y", "auto");
    const width = await scroller.evaluate((element) => ({ inner: element.scrollWidth, outer: element.clientWidth }));
    if (viewport.width < 900) {
      expect(width.inner).toBeGreaterThan(width.outer);
      await page.keyboard.press("ArrowRight");
      await expect.poll(() => scroller.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
      await page.keyboard.press("ArrowLeft");
      await expect.poll(() => scroller.evaluate((element) => element.scrollLeft)).toBe(0);
    }
    const overlay = await page.locator("#overlay").boundingBox();
    const report = await page.locator("#tactical-report").boundingBox();
    expect(report!.x).toBeGreaterThanOrEqual(overlay!.x);
    expect(report!.x + report!.width).toBeLessThanOrEqual(overlay!.x + overlay!.width + 1);
    await page.screenshot({path: info.outputPath(`combat-report-${viewport.width}.png`), fullPage: true});
  }
  await page.locator("#start").click();
  await expect(page.locator("#mission-receipt")).not.toBeVisible();
  await expect(page.locator("#credits")).toHaveText("230");
});

test("repeated presentation and mission lifecycles retain one canvas and working controls", { tag: "@dev-only" }, async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page
    .getByRole("button", { name: "Begin mission", exact: true })
    .click();
  for (let cycle = 0; cycle < 3; cycle++) {
    await page.locator("#pause").click();
    await page.locator("#art-toggle").click();
    await expect(page.locator("html")).toHaveClass(/original-art/);
    await page.locator("#art-toggle").click();
    await expect(page.locator("html")).not.toHaveClass(/original-art/);
    await page.locator("#motion-toggle").click();
    await page.locator("#motion-toggle").click();
    await page.locator("#pause").click();
    await page
      .getByRole("gridcell", { name: "Lane 1, tile 1, empty", exact: true })
      .click();
    await page.locator("#restart").click();
    await page.locator("#restart-confirm").click();
    await page.locator("#start").click();
  }
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.locator("#credits")).toHaveText("230");
  await page.screenshot({ path: info.outputPath("engine-presentation.png") });
  expect(errors).toEqual([]);
});
