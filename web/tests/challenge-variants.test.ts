import { describe, expect, it } from "vitest";
import { DIFFICULTY_DETAILS, blitzWaves } from "../src/game/challenges";
import { MISSIONS } from "../src/game/missions";
import { Simulation } from "../src/game/simulation";

describe("opt-in campaign challenges", () => {
  it("keeps Normal mode unchanged and preserves challenge choice through restarts", () => {
    const game = new Simulation();
    expect(game.difficulty).toBe("normal");
    const baseline = game.waves.map((wave) => wave.start);
    expect(game.chooseDifficulty("blitz").ok).toBe(true);
    expect(game.waves[0].start).toBe(baseline[0]);
    expect(game.waves[1].start).toBeLessThan(baseline[1]);
    expect(game.waves.flatMap((wave) => wave.enemies)).toEqual(
      MISSIONS["first-contact"].waves.flatMap((wave) => wave.enemies),
    );
    game.start();
    game.advance(1);
    game.restart();
    expect(game.difficulty).toBe("blitz");
    expect(game.snapshot().elapsed).toBe(0);
    expect(game.chooseDifficulty("normal").ok).toBe(true);
    expect(game.waves.map((wave) => wave.start)).toEqual(baseline);
  });

  it("disallows income plants only in the no-growers challenge", () => {
    const game = new Simulation();
    expect(game.chooseDifficulty("no-growth").ok).toBe(true);
    game.start();
    const before = game.snapshot().credits;
    expect(game.place("bush", 0, 0)).toMatchObject({ ok: false });
    expect(game.place("tree", 0, 1)).toMatchObject({ ok: false });
    expect(game.snapshot().credits).toBe(before);
    expect(game.place("astro", 0, 0).ok).toBe(true);
    expect(game.chooseDifficulty("normal").ok).toBe(false);
    game.restart();
    expect(game.chooseDifficulty("normal").ok).toBe(true);
    game.start();
    expect(game.place("bush", 0, 0).ok).toBe(true);
  });

  it("reduces only the challenge's initial budget and restores default on new mission", () => {
    const game = new Simulation();
    expect(game.chooseDifficulty("lean-start").ok).toBe(true);
    expect(game.snapshot().credits).toBe(180);
    game.start();
    game.advance(5);
    expect(game.snapshot().credits).toBe(210);
    game.restart();
    expect(game.snapshot().credits).toBe(180);
    expect(game.chooseMission("canyon-escalation").ok).toBe(true);
    expect(game.difficulty).toBe("normal");
    expect(game.snapshot().credits).toBe(230);
  });

  it("never edits authored Normal wave arrays", () => {
    const before = MISSIONS["broken-ground"].waves.map((wave) => wave.start);
    const shifted = blitzWaves(MISSIONS["broken-ground"].waves);
    expect(shifted[1].start).toBeLessThan(before[1]);
    expect(MISSIONS["broken-ground"].waves.map((wave) => wave.start)).toEqual(before);
    expect(shifted.map((wave) => wave.enemies)).toEqual(
      MISSIONS["broken-ground"].waves.map((wave) => wave.enemies),
    );
  });

  it("keeps explicit challenge guidance and Hard limited to First Contact", () => {
    for (const id of ["no-growth", "lean-start", "blitz"] as const)
      expect(DIFFICULTY_DETAILS[id].length).toBeGreaterThan(30);
    const game = new Simulation();
    expect(game.chooseMission("bridge-under-siege").ok).toBe(true);
    expect(game.chooseDifficulty("hard").ok).toBe(false);
    expect(game.chooseDifficulty("blitz").ok).toBe(true);
  });
});
