import { describe, expect, it } from "vitest";
import { DEFENDER_RIGS, defenderWeaponAngle } from "../src/game/defender-rig";

describe("three painted defender articulation pilots", () => {
  it("keeps every weapon mask inside its source canvas and joint inside the part", () => {
    for (const kind of ["astro", "tars", "zeus"] as const) {
      const rig = DEFENDER_RIGS[kind]!;
      const [left, top, width, height] = rig.partBounds;
      expect(width).toBeGreaterThan(20);
      expect(height).toBeGreaterThan(20);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(left + width).toBeLessThanOrEqual(rig.sourceWidth);
      expect(top + height).toBeLessThanOrEqual(rig.sourceHeight);
      expect(rig.jointX).toBeGreaterThan(left);
      expect(rig.jointX).toBeLessThan(left + width);
      expect(rig.jointY).toBeGreaterThan(top);
      expect(rig.jointY).toBeLessThan(top + height);
      expect(rig.polygon.length).toBeGreaterThanOrEqual(4);
      for (const [x, y] of rig.polygon) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(rig.sourceWidth);
        expect(y).toBeLessThanOrEqual(rig.sourceHeight);
      }
    }
  });

  it("moves only during a real recoil window and respects reduced motion", () => {
    for (const rig of [DEFENDER_RIGS.astro!, DEFENDER_RIGS.tars!, DEFENDER_RIGS.zeus!]) {
      expect(defenderWeaponAngle(0, rig.maxDegrees, false)).toBe(0);
      expect(defenderWeaponAngle(0.12, rig.maxDegrees, false)).toBeCloseTo(0);
      expect(defenderWeaponAngle(0.06, rig.maxDegrees, false)).toBeCloseTo(-rig.maxDegrees);
      expect(defenderWeaponAngle(0.06, rig.maxDegrees, true)).toBe(0);
      expect(defenderWeaponAngle(-1, rig.maxDegrees, false)).toBe(0);
      expect(defenderWeaponAngle(0.06, rig.maxDegrees, false))
        .toBe(defenderWeaponAngle(0.06, rig.maxDegrees, false));
    }
  });
});
