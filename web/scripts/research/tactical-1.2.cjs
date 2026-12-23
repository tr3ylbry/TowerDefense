/* Deterministic diagnostic policies using public commands, not human findings. */
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const assert = require("node:assert/strict"), crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const web = path.resolve(__dirname, "../..");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "ava12-tactics-"));
try {
  fs.cpSync(path.join(web, "src/game"), path.join(temp, "src/game"), { recursive: true });
  execFileSync(process.execPath, [path.join(web, "node_modules/typescript/bin/tsc"),
    "--ignoreConfig", "--module", "node16", "--target", "es2022", "--strict",
    "--skipLibCheck", "--outDir", path.join(temp, "compiled"),
    path.join(temp, "src/game/simulation.ts")]);
  const { Simulation } = require(path.join(temp, "compiled/simulation.js"));
  const { MISSIONS } = require(path.join(temp, "compiled/missions.js"));
  const { TOWERS, isBlocked, STEP } = require(path.join(temp, "compiled/content.js"));
  const runs = [];
  for (const mission of Object.values(MISSIONS)) {
    const modes = ["normal", "no-growth", "lean-start", "blitz",
      ...(mission.id === "first-contact" ? ["hard"] : [])];
    for (const difficulty of modes)
      for (const policy of ["cheap-once", "piercing", "mixed"])
        for (const tactics of ["none", "rapid-field", "heavy-field"])
          for (const seed of [3352019, 3352020, 3352021]) {
            const game = new Simulation(seed);
            assert(game.chooseMission(mission.id).ok);
            assert(game.chooseDifficulty(difficulty).ok);
            game.start();
            const ranks = policy === "cheap-once" ? ["astro", "astro"]
              : policy === "piercing" ? ["astro", "tars"] : ["astro", "zeus", "tars"];
            const slots = ranks.flatMap((kind, rank) => Array.from({ length: 6 }, (_, row) => ({
              kind, row, col: Array.from({ length: 9 }, (_, c) => c)
                .filter((c) => !isBlocked(mission.environment, row, c))[rank],
            })));
            const deployed = new Set();
            let warnings = 0, slams = 0, activations = 0, upgrades = 0;
            for (let tick = 0; tick < 12000 && game.snapshot().phase === "playing"; tick++) {
              let state = game.snapshot();
              for (const slot of slots) {
                const key = `${slot.row}:${slot.col}`;
                if (state.towers.some((t) => t.row === slot.row && t.col === slot.col) ||
                    (policy === "cheap-once" && deployed.has(key))) continue;
                if (game.place(slot.kind, slot.row, slot.col).ok) deployed.add(key);
              }
              state = game.snapshot();
              if (tactics !== "none" && state.towers.filter((t) => TOWERS[t.kind].damage).length >= 6) {
                for (const tower of state.towers) {
                  if (tower.upgrade) continue;
                  const branch = tower.kind === "astro" ? (tactics === "rapid-field" ? "rapid" : "precision")
                    : tower.kind === "tars" ? (tactics === "rapid-field" ? "suppressor" : "rail") : null;
                  if (branch && game.snapshot().credits >= 160 && game.upgrade(tower.row, tower.col, branch).ok) upgrades++;
                }
              }
              const tool = game.environmentAction();
              if (tactics !== "none" && tool?.available && state.enemies.some((e) =>
                mission.environment === "bridge" ? !e.attacking : isBlocked("nest", e.row, Math.floor(e.x)))) {
                if (game.activateEnvironment().ok) activations++;
              }
              if (state.enemies.length === 0 && state.nextWave?.canLaunch) game.launchNextWave();
              game.advance(STEP);
              const events = game.drainEvents();
              warnings += events.filter((e) => e.type === "boss-warning").length;
              slams += events.filter((e) => e.type === "boss-slam").length;
            }
            const s = game.snapshot(), e = s.economy, report = game.tacticalReport();
            assert.notEqual(s.phase, "playing", "Diagnostic policy timed out");
            assert.equal(s.credits, game.startingCredits + e.supply + e.growth + e.bounties + e.calls + e.salvage - e.spent);
            assert.equal(report.reduce((n, r) => n + r.spent, 0) + game.extraSpending().terrain, e.spent);
            assert.equal(report.reduce((n, r) => n + r.income, 0), e.growth);
            assert.equal(report.reduce((n, r) => n + r.lost, 0), e.losses);
            assert(report.reduce((n, r) => n + r.finishingBlows, 0) <= s.kills);
            assert(warnings >= slams, "A slam escaped its telegraph");
            runs.push({ mission: mission.id, difficulty, policy, tactics, seed, outcome: s.phase,
              shields: s.integrity, duration: s.elapsed, kills: s.kills, credits: s.credits,
              upgrades, activations, warnings, slams, economy: e });
          }
  }
  const summary = [];
  for (const key of new Set(runs.map((r) => `${r.mission}/${r.difficulty}/${r.tactics}`))) {
    const rows = runs.filter((r) => `${r.mission}/${r.difficulty}/${r.tactics}` === key);
    summary.push({ key, runs: rows.length, wins: rows.filter((r) => r.outcome === "won").length,
      losses: rows.filter((r) => r.outcome === "lost").length,
      minShields: Math.min(...rows.map((r) => r.shields)), maxShields: Math.max(...rows.map((r) => r.shields)) });
  }
  const sources = Object.fromEntries(fs.readdirSync(path.join(web, "src/game")).filter((f) => f.endsWith(".ts"))
    .sort().map((f) => [`src/game/${f}`, crypto.createHash("sha256").update(fs.readFileSync(path.join(web, "src/game", f))).digest("hex")]));
  const out = path.join(web, "reports/expedition-1.2/research/tactical-balance.json");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ method: "Three deterministic public-command policies, three seeds, every campaign variant; no human testing or skill model. Clear-field early calls. Tactics spend only earned credits after six guns, preserving a reserve. Three tactics: no extras, rapid upgrades plus field, heavy upgrades plus field. Cheap-once never replaces units. Mixed has plasma but no income plants, so every challenge is comparable. This diagnoses viability and degenerate strategies, not subjective difficulty.",
    sourceSha256: sources, invariantRuns: runs.length, summary, runs }, null, 2) + "\n");
  console.log(JSON.stringify({ runs: runs.length, wins: runs.filter((r) => r.outcome === "won").length,
    losses: runs.filter((r) => r.outcome === "lost").length, upgrades: runs.reduce((n, r) => n + r.upgrades, 0),
    activations: runs.reduce((n, r) => n + r.activations, 0), warnings: runs.reduce((n, r) => n + r.warnings, 0), slams: runs.reduce((n, r) => n + r.slams, 0) }));
} finally { fs.rmSync(temp, { recursive: true, force: true }); }
