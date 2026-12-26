import { expect, test } from "@playwright/test";

interface RenderState {
  elapsed: number; textures: string[];
  original: {key: string; timeScale: number; duration: number}[];
  resistanceLabels: string[];
  bodies: {key: string; x: number; y: number; width: number; height: number; originY: number}[];
  arms: {key: string; x: number; y: number; width: number; height: number; angle: number}[];
  rigs: Record<string, {sourceWidth: number; sourceHeight: number; jointX: number; jointY: number; partBounds: number[]}>;
}
declare global {
  interface Window {
    tacticalLab: {
      step(seconds: number): void; pause(): void; resume(): void;
      reduce(value: boolean): void; art(value: string): Promise<void>;
      restart(): void; destroy(): void; inspect(): RenderState;
      upgrade(): {ok: boolean; message: string};
      hit(armored: boolean, sheltered: boolean): void;
    };
  }
}

test("Moon Zeus cannon recoils on a real shot and holds still with reduced motion", { tag: "@dev-only" }, async ({ page }, info) => {
  await page.goto("/tests/fixtures/defender-articulation.html?plasma");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
  await expect.poll(() => page.evaluate(() => window.tacticalLab.inspect().arms.length)).toBe(1);
  await page.evaluate(() => window.tacticalLab.step(7.25));
  // Sample only after Phaser has consumed the shot on a rendered frame.
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() =>
    requestAnimationFrame(() => { window.tacticalLab.step(0.05); resolve(); }))));
  const angle = () => page.evaluate(() => window.tacticalLab.inspect().arms[0].angle);
  await expect.poll(angle).toBeLessThan(-1);
  await page.locator("#field").screenshot({path: info.outputPath("zeus-firing.png")});
  await page.evaluate(() => window.tacticalLab.reduce(true));
  await expect.poll(angle).toBe(0);
});

test("defender articulation render fixture preserves joints through fire, pause, reduction, comparison and restart", { tag: "@dev-only" }, async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/tests/fixtures/defender-articulation.html");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
  await expect.poll(() => page.evaluate(() => window.tacticalLab.inspect().arms.length)).toBe(2);
  const textures = await page.evaluate(() => window.tacticalLab.inspect().textures);
  expect(textures).toHaveLength(4);
  await page.evaluate(() => window.tacticalLab.step(7.2));
  // Let the production renderer consume real shot events before stepping recoil.
  await expect.poll(() => page.evaluate(() => window.tacticalLab.inspect().elapsed)).toBeCloseTo(7.2);
  await page.waitForTimeout(100);
  await page.evaluate(() => window.tacticalLab.step(0.05));
  await expect.poll(() => page.evaluate(() => window.tacticalLab.inspect().arms.every((s) => Math.abs(s.angle) > 1))).toBe(true);
  const state = await page.evaluate(() => window.tacticalLab.inspect());
  for (const [index, kind] of ["astro", "tars"].entries()) {
    const body = state.bodies[index], arm = state.arms[index], rig = state.rigs[kind];
    const sx = body.width / rig.sourceWidth, sy = body.height / rig.sourceHeight;
    expect(arm.x).toBeCloseTo(body.x + (rig.jointX - rig.sourceWidth * 0.5) * sx, 5);
    expect(arm.y).toBeCloseTo(body.y + (rig.jointY - rig.sourceHeight * body.originY) * sy, 5);
    expect(arm.height).toBeCloseTo(rig.partBounds[3] * sy, 5);
  }
  await page.locator("#field").screenshot({path: info.outputPath("actual-renderer-recoil.png")});
  await page.evaluate(() => window.tacticalLab.pause());
  const paused = await page.evaluate(() => window.tacticalLab.inspect());
  await page.evaluate(() => window.tacticalLab.step(10));
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => window.tacticalLab.inspect())).toEqual(paused);
  await page.evaluate(() => { window.tacticalLab.resume(); window.tacticalLab.reduce(true); });
  await expect.poll(() => page.evaluate(() => window.tacticalLab.inspect().arms.every((s) => s.angle === 0))).toBe(true);
  await page.locator("#field").screenshot({path: info.outputPath("actual-renderer-reduced.png")});
  for (let cycle = 0; cycle < 3; cycle++) {
    await page.evaluate(() => window.tacticalLab.art("original"));
    await expect.poll(() => page.evaluate(() => window.tacticalLab.inspect().arms.length)).toBe(0);
    await page.evaluate(() => window.tacticalLab.art("expedition"));
    await expect.poll(() => page.evaluate(() => window.tacticalLab.inspect().arms.length)).toBe(2);
    await page.evaluate(() => window.tacticalLab.restart());
    await expect.poll(() => page.evaluate(() => window.tacticalLab.inspect().arms.length)).toBe(2);
    expect(await page.evaluate(() => window.tacticalLab.inspect().textures)).toEqual(textures);
  }
  // The six historical Augie firing frames must fit the purchased 0.58s cycle,
  // rather than being repeatedly cut short using the base 0.95s timing.
  await page.evaluate(() => { window.tacticalLab.reduce(false); });
  await page.evaluate(() => window.tacticalLab.art("original"));
  expect((await page.evaluate(() => window.tacticalLab.upgrade())).ok).toBe(true);
  await page.evaluate(() => window.tacticalLab.step(7.2));
  await expect.poll(() => page.evaluate(() => {
    const fire = window.tacticalLab.inspect().original[0];
    return fire ? fire.duration / fire.timeScale : Number.POSITIVE_INFINITY;
  })).toBeLessThanOrEqual(0.58 * 1000);
  // Exercise the renderer with the resisted/unarmored event produced by the
  // integrated Bridge contact test, and retain the historical armor label.
  await page.evaluate(() => {
    window.tacticalLab.pause();
    window.tacticalLab.hit(false, true);
    window.tacticalLab.hit(true, false);
    window.tacticalLab.hit(true, true);
  });
  await expect.poll(() => page.evaluate(() => window.tacticalLab.inspect().resistanceLabels.sort())).toEqual(["PLATED", "SHELTERED", "SHELTERED"]);
  await page.locator("#field").screenshot({path: info.outputPath("resistance-feedback.png")});
  expect(errors).toEqual([]);
  await page.evaluate(() => window.tacticalLab.destroy());
  await expect(page.locator("canvas")).toHaveCount(0);
});
