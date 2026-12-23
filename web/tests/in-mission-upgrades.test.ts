import { describe, expect, it } from "vitest";
import { TOWERS, makeSpawns } from "../src/game/content";
import { Simulation } from "../src/game/simulation";
import { upgradesFor } from "../src/game/upgrades";

describe("branching defender upgrades", () => {
  it("offers exactly two alternatives to Astro Joe and Augie", () => {
    expect(upgradesFor("astro").map((item) => item.id)).toEqual(["rapid", "precision"]);
    expect(upgradesFor("tars").map((item) => item.id)).toEqual(["suppressor", "rail"]);
    expect(upgradesFor("bush")).toEqual([]);
    expect(upgradesFor("falcon")).toEqual([]);
  });

  it("charges once, prevents stacking, preserves base stats and resets purchases", () => {
    const game = new Simulation();
    game.start();
    expect(game.place("astro", 0, 0).ok).toBe(true);
    const before = game.snapshot().credits;
    expect(game.upgrade(0, 0, "rapid").ok).toBe(true);
    expect(game.snapshot().credits).toBe(before - 65);
    expect(game.snapshot().economy.spent).toBe(50 + 65);
    expect(game.snapshot().towers[0].upgrade).toBe("rapid");
    expect(game.upgrade(0, 0, "precision").ok).toBe(false);
    expect(game.snapshot().credits).toBe(before - 65);
    expect(TOWERS.astro.damage).toBe(26);
    const clone = game.snapshot().towers[0];
    clone.upgrade = "precision";
    expect(game.snapshot().towers[0].upgrade).toBe("rapid");
    game.pause();
    expect(game.upgrade(0, 0, "rapid").ok).toBe(false);
    game.restart();
    expect(game.snapshot().towers).toHaveLength(0);
    expect(game.snapshot().economy.spent).toBe(0);
  });

  it("rejects mismatched paths and preserves economic invariants across salvage", () => {
    const game = new Simulation();
    game.start();
    expect(game.place("tars", 0, 0).ok).toBe(true);
    const credits = game.snapshot().credits;
    expect(game.upgrade(0, 0, "rapid").ok).toBe(false);
    expect(game.upgrade(0, 1, "rail").ok).toBe(false);
    expect(game.snapshot().credits).toBe(credits);
    expect(game.upgrade(0, 0, "rail").ok).toBe(true);
    const s = game.snapshot();
    expect(s.towers[0].upgrade).toBe("rail");
    expect(s.credits).toBe(20);
    expect(game.remove(0, 0).ok).toBe(true);
    const end = game.snapshot();
    expect(end.credits).toBe(60); // 40% refund on original 100-credit unit.
    expect(end.economy.salvage).toBe(40);
    expect(end.economy.spent).toBe(210);
    expect(end.credits).toBe(
      230 + end.economy.supply + end.economy.growth + end.economy.bounties +
      end.economy.calls + end.economy.salvage - end.economy.spent,
    );
  });
  it("fires actual upgraded damage and penetration through the existing projectile simulation", () => {
    const lane = makeSpawns(3352019)[0].row;
    for (const [kind, branch, expected] of [
      ["astro", "precision", 48],
      ["tars", "rail", 70],
    ] as const) {
      const game = new Simulation();
      game.start();
      expect(game.place(kind, lane, 0).ok).toBe(true);
      expect(game.upgrade(lane, 0, branch).ok).toBe(true);
      game.advance(7.4);
      const shot = game.snapshot().projectiles.find((item) => item.kind === kind);
      expect(shot?.damage).toBe(expected);
      expect(shot?.armorPierce).toBe(kind === "tars" ? 1 : 0);
    }
  });

});
