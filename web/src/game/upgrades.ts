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
    description: "+50% against ManHunter, Tank and Gargantua before plating.",
    damage: 48, cooldown: 1.15, armorPierce: 0,
  },
  {
    id: "suppressor", tower: "tars", name: "Rapid Penetrator", cost: 80,
    description: "Faster armor-piercing bursts with lower damage per shot.",
    damage: 32, cooldown: 0.58, armorPierce: 1,
  },
  {
    id: "rail", tower: "tars", name: "Heavy Rail", cost: 110,
    description: "Pierces a second target behind the first for 35 damage.",
    damage: 70, cooldown: 1.3, armorPierce: 1,
  },
  {
    id: "nova", tower: "zeus", name: "Nova Field", cost: 95,
    description: "Plasma splashes across 1.4 tiles on either side.",
    damage: 65, cooldown: 1.5, armorPierce: 0.65, radius: 1.4,
  },
  {
    id: "lance", tower: "zeus", name: "Ion Lance", cost: 85,
    description: "Single target, full plating bypass. No splash.",
    damage: 105, cooldown: 1.5, armorPierce: 1, radius: 0,
  },
  {
    id: "fortify", tower: "wall", name: "Iron Core", cost: 45,
    description: "Reduces direct bite damage by 40%.",
    damage: 0, cooldown: 0, armorPierce: 0,
  },
  {
    id: "reactive", tower: "wall", name: "Frost Shell", cost: 40,
    description: "Bites take 25% longer. Attackers move at half speed for 3s after contact.",
    damage: 0, cooldown: 0, armorPierce: 0,
  },
] as const satisfies ReadonlyArray<{
  id: string; tower: TowerKind; name: string; cost: number;
  description: string; damage: number; cooldown: number; armorPierce: number; radius?: number;
}>;

export type UpgradeId = (typeof UPGRADE_DEFINITIONS)[number]["id"];
export type UpgradeDefinition = (typeof UPGRADE_DEFINITIONS)[number];

export function upgradesFor(kind: TowerKind): readonly UpgradeDefinition[] {
  return UPGRADE_DEFINITIONS.filter((item) => item.tower === kind);
}
export function upgradeFor(kind: TowerKind, id: UpgradeId): UpgradeDefinition | undefined {
  return UPGRADE_DEFINITIONS.find((item) => item.tower === kind && item.id === id);
}
