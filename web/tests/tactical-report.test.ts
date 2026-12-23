import { expect, it } from "vitest";
import { makeSpawns, STEP } from "../src/game/content";
import { Simulation } from "../src/game/simulation";

it("records purchased, producing and salvaged defenders without leaking report objects", () => {
  const game = new Simulation();
  game.start();
  expect(game.place("bush", 0, 0).ok).toBe(true);
  game.advance(6);
  let bush = game.tacticalReport().find((entry) => entry.kind === "bush")!;
  expect(bush).toMatchObject({ deployed: 1, income: 25, salvaged: 0, effectiveDamage: 0 });
  bush.income = 999999;
  expect(game.tacticalReport().find((entry) => entry.kind === "bush")?.income).toBe(25);
  game.pause();
  game.advance(100);
  expect(game.tacticalReport().find((entry) => entry.kind === "bush")?.income).toBe(25);
  game.resume();
  expect(game.remove(0, 0).ok).toBe(true);
  bush = game.tacticalReport().find((entry) => entry.kind === "bush")!;
  expect(bush).toMatchObject({ deployed: 1, income: 25, salvaged: 1 });
  game.advance(6);
  expect(game.tacticalReport().find((entry) => entry.kind === "bush")?.income).toBe(25);
  game.restart();
  expect(game.tacticalReport().every((entry) =>
    entry.deployed === 0 && entry.income === 0 && entry.effectiveDamage === 0 &&
    entry.finishingBlows === 0 && entry.lost === 0 && entry.salvaged === 0
  )).toBe(true);
});

it("attributes actual kills and effective direct damage without changing mission accounting", () => {
  const game = new Simulation();
  game.start();
  const lane = makeSpawns(3352019)[0].row;
  expect(game.place("astro", lane, 0).ok).toBe(true);
  game.advance(20);
  const astro = game.tacticalReport().find((entry) => entry.kind === "astro")!;
  expect(astro.effectiveDamage).toBeGreaterThan(0);
  expect(astro.finishingBlows).toBeGreaterThan(0);
  expect(astro.finishingBlows).toBeLessThanOrEqual(game.snapshot().kills);
  expect(astro.armoredDamage).toBe(0);
  const economy = game.snapshot().economy;
  expect(game.snapshot().credits).toBe(
    230 + economy.supply + economy.growth + economy.bounties +
    economy.calls + economy.salvage - economy.spent,
  );
  game.pause();
  const frozen = game.tacticalReport();
  game.advance(20 * STEP);
  expect(game.tacticalReport()).toEqual(frozen);
});
