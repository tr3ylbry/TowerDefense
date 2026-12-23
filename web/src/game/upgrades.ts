import type { TowerKind } from "./content";

/** In-mission purchases only. No permanent progression, and baseline stats are unchanged. */
export const UPGRADE_DEFINITIONS = [
  {
    id: "rapid", tower: "astro", name: "Rapid Cadence", cost: 65,
    description: "Shorter firing cycle, same damage per shot.",
    damage: 26, cooldown: 0.6, armorPierce: 0,
  },
  {
    id: "precision", tower: "astro", name: "Precision Barrel", cost: 90,
    description: "Powerful single-target shots with a slower firing cycle.",
    damage: 48, cooldown: 1.15, armorPierce: 0,
  },
  {
    id: "suppressor", tower: "tars", name: "Rapid Penetrator", cost: 80,
    description: "Faster armor-piercing bursts with lower damage per shot.",
    damage: 32, cooldown: 0.58, armorPierce: 1,
  },
  {
    id: "rail", tower: "tars", name: "Heavy Rail", cost: 110,
    description: "Harder armor-piercing shots with a slower firing cycle.",
    damage: 70, cooldown: 1.3, armorPierce: 1,
  },
] as const satisfies ReadonlyArray<{
  id: string; tower: TowerKind; name: string; cost: number;
  description: string; damage: number; cooldown: number; armorPierce: number;
}>;

export type UpgradeId = (typeof UPGRADE_DEFINITIONS)[number]["id"];
export type UpgradeDefinition = (typeof UPGRADE_DEFINITIONS)[number];

export function upgradesFor(kind: TowerKind): readonly UpgradeDefinition[] {
  return UPGRADE_DEFINITIONS.filter((item) => item.tower === kind);
}
export function upgradeFor(kind: TowerKind, id: UpgradeId): UpgradeDefinition | undefined {
  return UPGRADE_DEFINITIONS.find((item) => item.tower === kind && item.id === id);
}
