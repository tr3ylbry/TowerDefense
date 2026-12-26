import type { TowerKind } from "./content";

/** Hand-authored masks for weapon arms of existing illustrated cutouts.
 * These define an articulated cutout pilot without any new image downloads.
 * All positions are in the original delivered 192/170-pixel canvases.
 */
export interface DefenderRig {
  sourceWidth: number;
  sourceHeight: number;
  jointX: number;
  jointY: number;
  partBounds: readonly [number, number, number, number];
  polygon: readonly (readonly [number, number])[];
  maxDegrees: number;
}

export const DEFENDER_RIGS: Partial<Record<TowerKind, DefenderRig>> = {
  astro: {
    sourceWidth: 192, sourceHeight: 179, jointX: 102, jointY: 96,
    partBounds: [82, 63, 90, 62],
    polygon: [[104, 67], [153, 63], [172, 81], [168, 100], [124, 111], [101, 122], [82, 103]],
    maxDegrees: 8,
  },
  zeus: {
    sourceWidth: 192, sourceHeight: 171, jointX: 90, jointY: 74,
    partBounds: [78, 52, 112, 48],
    polygon: [[81, 59], [111, 58], [125, 53], [189, 55], [189, 98], [123, 99], [111, 86], [79, 83]],
    maxDegrees: 7,
  },
  tars: {
    sourceWidth: 170, sourceHeight: 192, jointX: 102, jointY: 94,
    partBounds: [90, 69, 80, 52],
    polygon: [[100, 71], [166, 71], [170, 104], [153, 117], [110, 114], [90, 104]],
    maxDegrees: 11,
  },
};

/** Only an actual simulation shot/recoil event articulates a defender's weapon. */
export function defenderWeaponAngle(
  remainingRecoilSeconds: number,
  maxDegrees: number,
  reducedMotion: boolean,
): number {
  if (reducedMotion || remainingRecoilSeconds <= 0) return 0;
  const progress = Math.max(0, Math.min(1, 1 - remainingRecoilSeconds / 0.12));
  return -Math.sin(progress * Math.PI) * maxDegrees;
}
