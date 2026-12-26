import { afterEach, describe, expect, it, vi } from "vitest";
import { ChallengeBadges } from "../src/badges";
import {
  ENEMIES,
  STEP,
  TOWERS,
  isBlocked,
  makeMissionSpawns,
} from "../src/game/content";
import {
  Simulation,
  type Enemy,
  type Projectile,
} from "../src/game/simulation";

function enemy(id: number, x: number, row = 0): Enemy {
  return {
    id,
    kind: "manhunter",
    health: 330,
    row,
    x,
    previousX: x,
    cooldown: 0,
    attacking: false,
  };
}
function fixture() {
  const game = new Simulation();
  game.start();
  const arena = game as unknown as {
    enemies: Enemy[];
    projectiles: Projectile[];
  };
  arena.enemies = [
    enemy(100, 2),
    enemy(101, 3),
    enemy(102, 4),
    enemy(103, 2, 1),
  ];
  return { game, arena };
}

describe("Expedition 1.3 combat", () => {
  it.each([
    ["zeus", "nova", [65, 65, 0, 0]],
    ["zeus", "lance", [105, 0, 0, 0]],
    ["astro", "precision", [72, 0, 0, 0]],
    ["tars", "rail", [70, 35, 0, 0]],
  ] as const)(
    "resolves %s %s through real shots and attributes damage once",
    (kind, path, expected) => {
      const { game } = fixture();
      expect(game.place(kind, 0, 0).ok).toBe(true);
      expect(game.upgrade(0, 0, path).ok).toBe(true);
      for (let i = 0; i < 40; i++) {
        game.advance(STEP);
        if (game.drainEvents().some((e) => e.type === "hit")) break;
      }
      expect(game.snapshot().enemies.map((e) => 330 - e.health)).toEqual(
        expected,
      );
      expect(
        game.tacticalReport().find((r) => r.kind === kind)?.effectiveDamage,
      ).toBe(expected.reduce<number>((sum, n) => sum + n, 0));
    },
  );

  it.each(["fortify", "reactive"] as const)(
    "applies %s only on contact, with base-only salvage",
    (path) => {
      const { game, arena } = fixture();
      arena.enemies = [enemy(100, 2.5)];
      expect(game.place("wall", 0, 2).ok).toBe(true);
      expect(game.upgrade(0, 2, path).ok).toBe(true);
      game.advance(STEP);
      const state = game.snapshot();
      expect(state.towers[0].health).toBe(
        TOWERS.wall.health - (path === "fortify" ? 39 : 65),
      );
      expect(state.enemies[0].cooldown).toBeCloseTo(
        ENEMIES.manhunter.cooldown * (path === "reactive" ? 1.25 : 1),
      );
      game.remove(0, 2);
      expect(game.snapshot().credits - state.credits).toBe(14);
      game.advance(1);
      expect(game.snapshot().enemies[0].x).toBeCloseTo(
        2.5 - (path === "reactive" ? 0.15 : 0.3),
      );
    },
  );

  it("forecasts the two seeded columns and keeps the complete wave", () => {
    for (let seed = 1; seed <= 10; seed++) {
      const game = new Simulation(seed);
      game.chooseMission("heart-of-the-swarm");
      const spawns = makeMissionSpawns(seed, "heart-of-the-swarm").filter(
        (e) => e.wave === 4,
      );
      expect(spawns).toHaveLength(18);
      expect(new Set(game.columnLanes()).size).toBe(2);
      for (const lane of game.columnLanes())
        expect(
          spawns.filter((e) => e.row === lane - 1).map((e) => e.kind),
        ).toEqual([
          "tank",
          "tank",
          "manhunter",
          "manhunter",
          "gargantua",
          "sprinter",
        ]);
    }
  });

  it("counts only live enemies on acid and caps the preview at remaining health", () => {
    const { game, arena } = fixture();
    game.restart();
    game.chooseMission("heart-of-the-swarm");
    game.start();
    const col = Array.from({ length: 9 }, (_, c) => c).find((c) =>
      isBlocked("nest", 0, c),
    )!;
    arena.enemies = [
      enemy(100, col + 0.1),
      enemy(101, col + 0.2),
      enemy(102, 9.5),
    ];
    arena.enemies[0].health = 12;
    expect(game.environmentAction()?.preview).toBe("2 on acid · 77 damage now");
    expect(game.activateEnvironment().ok).toBe(true);
    expect(game.environmentAction()?.preview).toBe("1 on acid · 65 damage now");
    expect(arena.enemies[1].health).toBe(265);
    expect(arena.enemies[2].health).toBe(330);
  });

  it("records actual breaches and reconciles the ledger through loss and restart", () => {
    const game = new Simulation();
    game.start();
    for (let i = 0; i < 90 && game.snapshot().phase === "playing"; i++)
      game.advance(1);
    const report = game.analysis();
    expect(report.breaches).toHaveLength(3);
    expect(
      report.breaches.every((b) => report.arrivals[b.row] && !b.piercing),
    ).toBe(true);
    const last = report.ledger.at(-1)!;
    expect(game.startingCredits + last.income - last.spent).toBe(
      game.snapshot().credits,
    );
    last.spent = 123;
    expect(game.analysis().ledger.at(-1)!.spent).toBe(0);
    game.restart();
    expect(game.analysis()).toEqual({
      arrivals: [0, 0, 0, 0, 0, 0],
      breaches: [],
      ledger: [{ elapsed: 0, income: 0, spent: 0 }],
    });
  });
});

describe("isolated challenge badges", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("keeps valid badges across reloads, deduplicates, and never writes Normal progress", () => {
    const store = new Map([["ava-campaign", "original"]]);
    vi.stubGlobal("localStorage", {
      getItem: store.get.bind(store),
      setItem: store.set.bind(store),
      removeItem: store.delete.bind(store),
    });
    const badges = new ChallengeBadges();
    badges.award("first-contact", "hard");
    badges.award("first-contact", "hard");
    badges.award("first-contact", "normal");
    badges.award("broken-ground", "hard");
    const restored = new ChallengeBadges();
    expect(restored.labels("first-contact")).toEqual(["Hard"]);
    expect(restored.labels("broken-ground")).toEqual([]);
    restored.reset();
    expect([...store]).toEqual([["ava-campaign", "original"]]);
  });
  it("keeps awards in memory if storage is blocked", () => {
    vi.stubGlobal("localStorage", undefined);
    const badges = new ChallengeBadges();
    badges.award("broken-ground", "blitz");
    expect(badges.labels("broken-ground")).toEqual(["Blitz challenge"]);
    expect(badges.warning).toContain("session");
  });
});
