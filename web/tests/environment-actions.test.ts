import { describe, expect, it } from "vitest";
import { Simulation } from "../src/game/simulation";

describe("environment interactions", () => {
  it("never exposes field tools on original standalone missions", () => {
    for (const map of ["canyon", "bridge", "nest"] as const) {
      const game = new Simulation(3352019, map);
      expect(game.environmentAction()).toBeNull();
      game.start();
      expect(game.activateEnvironment().ok).toBe(false);
    }
  });

  it("lets Bridge Under Siege slow movement with game-time cooldown and exact spending", () => {
    const game = new Simulation();
    expect(game.chooseMission("bridge-under-siege").ok).toBe(true);
    game.start();
    const bank = game.snapshot().credits;
    expect(game.environmentAction()).toMatchObject({ label: "Engage bridge field", cost: 55, available: true });
    expect(game.activateEnvironment().ok).toBe(true);
    expect(game.snapshot().credits).toBe(bank - 55);
    expect(game.snapshot().economy.spent).toBe(55);
    expect(game.activateEnvironment().ok).toBe(false);
    expect(game.environmentAction()!.activeFor).toBe(6);
    game.advance(2);
    game.pause();
    const frozen = game.environmentAction()!;
    game.advance(100);
    expect(game.environmentAction()).toEqual(frozen);
    game.resume();
    game.setSpeed(2);
    game.advance(3);
    expect(game.environmentAction()!.activeFor).toBe(0);
    expect(game.environmentAction()!.cooldown).toBeGreaterThan(0);
    game.restart();
    expect(game.environmentAction()!.cooldown).toBe(0);
    expect(game.snapshot().economy.spent).toBe(0);
  });

  it("uses the original Nest acid restrictions for a deterministic pulse", () => {
    const game = new Simulation();
    expect(game.chooseMission("heart-of-the-swarm").ok).toBe(true);
    game.start();
    game.advance(20);
    const before = game.snapshot();
    expect(game.environmentAction()).toMatchObject({ label: "Pulse nest acid", cost: 45, available: true });
    expect(game.activateEnvironment().ok).toBe(true);
    const after = game.snapshot();
    expect(after.credits).toBe(before.credits - 45);
    expect(after.economy.spent).toBe(before.economy.spent + 45);
    expect(game.activateEnvironment().ok).toBe(false);
    game.pause();
    const snapshot = game.snapshot();
    game.advance(30);
    expect(game.snapshot()).toEqual(snapshot);
  });
});
