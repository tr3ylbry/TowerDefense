import { describe, expect, it } from "vitest";
import { ENEMIES, STEP, TOWERS, isBlocked } from "../src/game/content";
import { Simulation } from "../src/game/simulation";
import type { Enemy, Projectile, Tower } from "../src/game/simulation";
import type { MissionId } from "../src/game/missions";

// Arrange isolated contacts without waiting for a whole seeded mission. Only tests
// can access these internals; commands, collisions and clocks use production code.
function contact(mission: MissionId = "heart-of-the-swarm") {
  const game = new Simulation();
  game.chooseMission(mission);
  game.start();
  const arena = game as unknown as {
    enemies: Enemy[]; towers: Tower[]; projectiles: Projectile[];
    bossStrikes: Map<number, number>;
  };
  const wall = (id: number, row: number, col = 3, health = 1000): Tower => ({
    id, kind: "wall", row, col, health, cooldown: 0, incomeClock: 0,
    windup: 0, lastHitAt: -1000,
  });
  const boss: Enemy = {
    id: 100, kind: "gargantua", row: 2, x: 3.5, previousX: 3.5,
    health: 1200, cooldown: 0.85, attacking: true,
  };
  arena.enemies = [boss];
  arena.towers = [wall(1, 2), wall(2, 1), wall(3, 3), wall(4, 0), wall(5, 1, 0)];
  arena.bossStrikes.set(boss.id, 2);
  return { game, arena, boss };
}

describe("integrated tactical contacts", () => {
  it("warns once before a third strike, freezes on pause and damages only adjacent nearby defenders", () => {
    const { game, arena, boss } = contact();
    const events = [];
    for (let i = 0; i < 3; i++) {
      game.advance(STEP);
      events.push(...game.drainEvents());
    }
    expect(events.filter((e) => e.type === "boss-warning")).toHaveLength(1);
    expect(events.some((e) => e.type === "boss-slam")).toBe(false);
    expect(game.bossCharging(boss.id)).toBe(true);
    game.pause();
    const frozen = game.snapshot();
    game.advance(30);
    expect(game.snapshot()).toEqual(frozen);
    game.resume();
    game.setSpeed(2);
    game.advance(0.45);
    const strike = game.drainEvents();
    expect(strike.filter((e) => e.type === "boss-slam")).toHaveLength(1);
    expect(strike.some((e) => e.type === "boss-warning")).toBe(false);
    expect(arena.towers.map((t) => t.health)).toEqual([
      1000 - ENEMIES.gargantua.damage, 955, 955, 1000, 1000,
    ]);
    expect(game.bossCharging(boss.id)).toBe(false);
  });

  it("gives a full warning when contact resumes after the third-strike cooldown expired", () => {
    const { game, arena, boss } = contact();
    boss.cooldown = 0;
    boss.attacking = false;
    game.advance(STEP);
    expect(game.drainEvents().map((e) => e.type)).toEqual(["boss-warning"]);
    expect(arena.towers.every((t) => t.health === 1000)).toBe(true);
    expect(game.bossCharging(boss.id)).toBe(true);
    game.advance(0.75);
    expect(game.drainEvents().some((e) => e.type === "boss-slam")).toBe(false);
    game.advance(STEP);
    expect(game.drainEvents().filter((e) => e.type === "boss-slam")).toHaveLength(1);
  });

  it("cancels charging on lost contact or death and resets it on restart", () => {
    const { game, arena, boss } = contact();
    game.advance(0.1);
    expect(game.drainEvents().filter((e) => e.type === "boss-warning")).toHaveLength(1);
    const towers = arena.towers;
    arena.towers = [];
    game.advance(1);
    expect(game.bossCharging(boss.id)).toBe(false);
    boss.x = 3.5;
    arena.towers = towers;
    game.advance(STEP);
    expect(game.drainEvents().filter((e) => e.type === "boss-warning")).toHaveLength(1);
    boss.health = 0;
    game.advance(STEP);
    expect(game.drainEvents().some((e) => e.type === "boss-slam")).toBe(false);
    expect(game.bossCharging(boss.id)).toBe(false);
    game.restart();
    expect(game.snapshot().enemies).toHaveLength(0);
    expect(game.bossCharging(boss.id)).toBe(false);
  });

  it("applies ManHunter shelter only in the authored Bridge mission", () => {
    for (const mission of ["bridge-under-siege", "broken-ground"] as const) {
      const { game, arena, boss } = contact(mission);
      const target: Enemy = { ...boss, kind: "grunt", row: 0, x: 4, health: 200 };
      arena.enemies = [target, { ...target, id: 101, kind: "manhunter", x: 4.6 }];
      arena.towers = [];
      arena.projectiles = [{ id: 200, kind: "astro", ammo: TOWERS.astro.ammo[0],
        offset: 0, row: 0, x: 3.9, previousX: 3.9, damage: 40 }];
      game.advance(STEP);
      expect(target.health).toBe(mission === "bridge-under-siege" ? 170 : 160);
      expect(game.tacticalReport().find((s) => s.kind === "astro")?.effectiveDamage)
        .toBe(mission === "bridge-under-siege" ? 30 : 40);
      expect(game.drainEvents().find((e) => e.type === "hit")).toMatchObject({
        armored: false, resisted: mission === "bridge-under-siege",
      });
    }
  });

  it.each([true, false])("resolves one blast against pre-hit shelter, escort first = %s", (escortFirst) => {
    const { game, arena, boss } = contact("bridge-under-siege");
    const target: Enemy = { ...boss, kind: "grunt", row: 0, x: 4, health: 200 };
    const escort: Enemy = { ...target, id: 101, kind: "manhunter", x: 4.6, health: 5 };
    arena.enemies = escortFirst ? [escort, target] : [target, escort];
    arena.towers = [];
    arena.projectiles = [
      { id: 200, kind: "explosive", ammo: "explosive", offset: 0, row: 0,
        x: 3.9, previousX: 3.9, damage: 40 },
      { id: 201, kind: "astro", ammo: "astro", offset: 0, row: 0,
        x: 3.9, previousX: 3.9, damage: 40 },
    ];
    game.advance(STEP);
    expect(target.health).toBe(130);
    expect(game.drainEvents().filter((e) => e.type === "hit")).toMatchObject([
      { amount: 30, resisted: true }, { amount: 40, resisted: false },
    ]);
    expect(game.tacticalReport().find((s) => s.kind === "explosive")).toMatchObject({
      effectiveDamage: 35, finishingBlows: 1,
    });
  });

  it("attributes Augie's resisted hit on a sheltered Tank to the escort", () => {
    const { game, arena, boss } = contact("bridge-under-siege");
    const target: Enemy = { ...boss, kind: "tank", row: 0, x: 4, health: 200 };
    arena.enemies = [target, { ...target, id: 101, kind: "manhunter", x: 4.6 }];
    arena.towers = [];
    arena.projectiles = [{ id: 200, kind: "tars", ammo: "tars", offset: 0, row: 0,
      x: 3.9, previousX: 3.9, damage: 48 }];
    game.advance(STEP);
    expect(game.drainEvents().find((e) => e.type === "hit")).toMatchObject({
      amount: 36, armored: true, resisted: true, sheltered: true,
    });
  });

  it("keeps Rapid Penetrator at 0.58s on average without banking unused shots", () => {
    const { game, arena, boss } = contact("first-contact");
    arena.towers = [];
    expect(game.place("tars", 0, 0).ok).toBe(true);
    expect(game.upgrade(0, 0, "suppressor").ok).toBe(true);
    arena.enemies = [];
    game.advance(2);
    arena.enemies = [{ ...boss, kind: "tank", row: 0, x: 7, health: 650 }];
    const shots: number[] = [];
    for (let tick = 1; tick <= 65; tick++) {
      game.advance(STEP);
      if (game.drainEvents().some((e) => e.type === "shot")) shots.push(tick);
    }
    // The simulation runs at 20 Hz. Each shot lands on the first legal tick.
    expect(shots).toEqual([4, 16, 28, 39, 51, 62]);
  });

  it("ends the Bridge slow after exactly 120 movement ticks and recharges after 460", () => {
    const { game, arena, boss } = contact("bridge-under-siege");
    arena.towers = [];
    boss.x = 8;
    expect(game.activateEnvironment().ok).toBe(true);
    game.advance(6);
    expect(boss.x).toBeCloseTo(8 - ENEMIES.gargantua.speed * 6 * 0.55, 8);
    expect(game.environmentAction()).toMatchObject({ activeFor: 0, cooldown: 17 });
    game.advance(STEP);
    expect(boss.x).toBeCloseTo(8 - ENEMIES.gargantua.speed * (6 * 0.55 + STEP), 8);
    game.advance(17 - 2 * STEP);
    expect(game.environmentAction()?.available).toBe(false);
    game.advance(STEP);
    expect(game.environmentAction()).toMatchObject({ available: true, cooldown: 0 });
  });

  it("counts splash overkill, armored damage and finishing blows once even after salvage", () => {
    const { game, arena, boss } = contact("first-contact");
    arena.towers = [];
    expect(game.place("explosive", 0, 0).ok).toBe(true);
    expect(game.remove(0, 0).ok).toBe(true);
    arena.enemies = [
      { ...boss, kind: "grunt", row: 0, x: 4, health: 10 },
      { ...boss, id: 101, kind: "tank", row: 0, x: 4.3, health: 5 },
      { ...boss, id: 102, kind: "grunt", row: 1, x: 4, health: 200 },
    ];
    arena.projectiles = [{ id: 200, kind: "explosive", ammo: TOWERS.explosive.ammo[0],
      offset: 0, row: 0, x: 3.9, previousX: 3.9, damage: 100 }];
    game.advance(STEP);
    const tally = game.tacticalReport().find((s) => s.kind === "explosive")!;
    expect(tally).toMatchObject({ deployed: 1, salvaged: 1, effectiveDamage: 15,
      armoredDamage: 5, finishingBlows: 2, spent: 85 });
    expect(game.snapshot().enemies).toHaveLength(1);
    expect(game.snapshot().enemies[0].health).toBe(200);
    game.advance(STEP);
    expect(game.tacticalReport().find((s) => s.kind === "explosive")).toEqual(tally);
  });

  it("pulses only fixed acid cells and does not credit a defender with terrain finishing blows", () => {
    const { game, arena, boss } = contact();
    const row = 0;
    const acid = Array.from({ length: 9 }, (_, c) => c).find((c) => isBlocked("nest", row, c))!;
    const clear = Array.from({ length: 9 }, (_, c) => c).find((c) => !isBlocked("nest", row, c))!;
    arena.towers = [];
    arena.enemies = [
      { ...boss, kind: "grunt", row, x: acid + 0.5, health: 20 },
      { ...boss, id: 101, kind: "grunt", row, x: clear + 0.5, health: 200 },
    ];
    expect(game.activateEnvironment().ok).toBe(true);
    expect(game.activateEnvironment().ok).toBe(false);
    expect(game.snapshot().credits).toBe(185);
    game.advance(STEP);
    expect(game.snapshot().kills).toBe(1);
    expect(game.snapshot().enemies[0].health).toBe(200);
    expect(game.tacticalReport().every((s) => s.finishingBlows === 0)).toBe(true);
    expect(game.snapshot().credits).toBe(185 + ENEMIES.grunt.reward);
    expect(game.extraSpending()).toEqual({ upgrades: 0, terrain: 45 });
  });
});
