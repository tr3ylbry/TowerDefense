// From modernization/web run node scripts/research/expedition-1.3.cjs
// Diagnostic only. No production state changes or scripted input inside the browser.
const { execFileSync: exec } = require("node:child_process"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const rev = exec("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "ava13-study-"));
try {
  fs.cpSync("src/game", path.join(temp, "src/game"), { recursive: true });
  exec(process.execPath, [
    "node_modules/typescript/bin/tsc",
    "--ignoreConfig",
    "--module",
    "node16",
    "--target",
    "es2022",
    "--strict",
    "--skipLibCheck",
    "--outDir",
    path.join(temp, "out"),
    path.join(temp, "src/game/simulation.ts"),
  ]);
  const { Simulation } = require(temp + "/out/simulation.js"),
    { MISSIONS } = require(temp + "/out/missions.js"),
    { STEP, isBlocked, TOWERS } = require(temp + "/out/content.js");
  const data = [];
  const mission = MISSIONS["heart-of-the-swarm"],
    mode = "normal",
    interval = 2,
    second = "tars";
  for (const response of [
    "hold",
    "rapid",
    "precision",
    "suppressor",
    "rail",
    "zeus",
    "nova",
    "lance",
    "wall",
    "fortify",
    "reactive",
    "acid",
  ])
    for (let seed = 3352019; seed < 3352049; seed++) {
      let seen = new Set(),
        firstSeen = new Map(),
        actions = 0;
      const game = new Simulation(seed);
      assert(game.chooseMission(mission.id).ok);
      assert(game.chooseDifficulty(mode).ok);
      game.start();
      let s = game.snapshot(),
        placed = 0,
        slams = 0;
      for (let tick = 0; tick < 10000 && s.phase === "playing"; tick++) {
        // Attempt one purchase at each interval, starting at t=interval. No replacement.
        if (
          placed < 12 &&
          tick > 0 &&
          tick % Math.round(interval / STEP) === 0
        ) {
          const row = placed % 6,
            rank = Math.floor(placed / 6),
            kind = rank === 0 ? "astro" : second;
          const col = Array.from({ length: 9 }, (_, i) => i).filter(
            (c) => !isBlocked(mission.environment, row, c),
          )[rank];
          if (s.credits >= TOWERS[kind].cost) {
            assert(game.place(kind, row, col).ok);
            placed++;
          }
        }
        // Respond once per revealed boss lane. Pulse once if a boss is on acid.
        if (s.wave === 4) {
          for (const enemy of s.enemies.filter((e) => e.kind === "gargantua")) {
            const row = enemy.row;
            if (
              response === "acid" &&
              !actions &&
              isBlocked("nest", row, Math.floor(enemy.x)) &&
              game.activateEnvironment().ok
            )
              actions++;
            if (!firstSeen.has(row)) firstSeen.set(row, s.elapsed);
            if (s.elapsed - firstSeen.get(row) < 4 || seen.has(row)) continue;
            seen.add(row);
            const legal = Array.from({ length: 9 }, (_, i) => i).filter(
              (c) => !isBlocked("nest", row, c),
            );
            if (response === "suppressor" || response === "rail")
              assert(game.upgrade(row, legal[1], response).ok);
            if (response === "precision" || response === "rapid")
              assert(game.upgrade(row, legal[0], response).ok);
            if (
              ["zeus", "nova", "lance", "wall", "fortify", "reactive"].includes(
                response,
              )
            ) {
              const wall = ["wall", "fortify", "reactive"].includes(response);
              assert(game.place(wall ? "wall" : "zeus", row, legal[2]).ok);
              if (response !== "zeus" && response !== "wall")
                assert(game.upgrade(row, legal[2], response).ok);
            }
          }
        }
        game.advance(STEP);
        for (const e of game.drainEvents()) {
          if (e.type === "boss-slam") slams++;
        }
        s = game.snapshot();
      }
      assert(["won", "lost"].includes(s.phase));
      assert.equal(
        s.credits,
        230 + s.economy.supply + s.economy.bounties - s.economy.spent,
      );
      data.push({
        response,
        perfect: s.integrity === 3,
        win: s.phase === "won",
        slams,
        losses: s.economy.losses,
        spent: s.economy.spent,
      });
    }
  console.log(
    "Heart of the Swarm, Normal. Fixed placements, 30 seeds per response.",
    rev,
  );
  console.table(
    [...new Set(data.map((r) => r.response))].map((response) => {
      const rows = data.filter((r) => r.response === response);
      const sum = (key) => rows.reduce((total, r) => total + Number(r[key]), 0);
      return {
        response,
        wins: sum("win"),
        perfect: sum("perfect"),
        slams: sum("slams"),
        losses: sum("losses"),
        meanSpent: sum("spent") / rows.length,
      };
    }),
  );
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
