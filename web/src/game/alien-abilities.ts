import type { Enemy } from "./simulation";

/** Mission-only escort defense: nearby ManHunters shield other allies in their lane. */
export function shelteredByManhunter(
  enemies: readonly Enemy[],
  target: Enemy,
): boolean {
  return target.kind !== "manhunter" && enemies.some((ally) =>
    ally.id !== target.id &&
    ally.kind === "manhunter" &&
    ally.health > 0 &&
    ally.row === target.row &&
    Math.abs(ally.x - target.x) <= 0.9
  );
}

/** Announce the third hit with a short, rules-clock-driven warning. */
export function gargantuaSlamCharging(
  previousStrikes: number,
  cooldown: number,
  attacking: boolean,
): boolean {
  return attacking && previousStrikes % 3 === 2 && cooldown > 0 && cooldown <= 0.35;
}
