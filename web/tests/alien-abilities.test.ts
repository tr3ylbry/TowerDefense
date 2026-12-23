import { describe, expect, it } from "vitest";
import { gargantuaSlamCharging, shelteredByManhunter } from "../src/game/alien-abilities";
import type { Enemy } from "../src/game/simulation";

const alien = (id: number, kind: Enemy["kind"], row: number, x: number, health = 200): Enemy => ({
  id, kind, row, x, previousX: x, health, cooldown: 1, attacking: false,
});

describe("authored alien tactical abilities", () => {
  it("shields only nearby same-lane allies inside escort radius", () => {
    const manhunter = alien(1, "manhunter", 2, 4);
    const protectedGrunt = alien(2, "grunt", 2, 4.6);
    const distant = alien(3, "grunt", 2, 5.5);
    const differentLane = alien(4, "scout", 3, 4);
    expect(shelteredByManhunter([manhunter, protectedGrunt], protectedGrunt)).toBe(true);
    expect(shelteredByManhunter([manhunter, protectedGrunt], manhunter)).toBe(false);
    expect(shelteredByManhunter([manhunter, distant], distant)).toBe(false);
    expect(shelteredByManhunter([manhunter, differentLane], differentLane)).toBe(false);
    expect(shelteredByManhunter([{ ...manhunter, health: 0 }, protectedGrunt], protectedGrunt)).toBe(false);
  });

  it("telegraphs only the next third heavy contact on the simulation cooldown", () => {
    expect(gargantuaSlamCharging(0, 0.2, true)).toBe(false);
    expect(gargantuaSlamCharging(1, 0.2, true)).toBe(false);
    expect(gargantuaSlamCharging(2, 0.85, true)).toBe(false);
    expect(gargantuaSlamCharging(2, 0.75, true)).toBe(true);
    expect(gargantuaSlamCharging(2, 0.25, true)).toBe(true);
    expect(gargantuaSlamCharging(2, 0, true)).toBe(false);
    expect(gargantuaSlamCharging(2, 0.2, false)).toBe(false);
    expect(gargantuaSlamCharging(3, 0.2, true)).toBe(false);
    expect(gargantuaSlamCharging(5, 0.2, true)).toBe(true);
  });
});
