import {
  AMMO,
  COLS,
  ENEMIES,
  makeMissionSpawns,
  isBlocked,
  MAPS,
  ROWS,
  STEP,
  TOWERS,
} from "./content";
import type { AmmoKind, EnemyKind, MapKind, Spawn, TowerKind } from "./content";
import { MISSIONS, STANDALONE_MISSIONS } from "./missions";
import type { MissionId } from "./missions";
import { HARD_FIRST_CONTACT, blitzWaves, DIFFICULTY_LABELS } from "./challenges";
import type { Difficulty } from "./challenges";

import { EARLY_WAVE_LEAD, earlyWaveReward, spawnWarnings } from "./waves";
import type { SpawnWarning } from "./waves";
import { canAimForward, HIT_RADIUS, MUZZLE_OFFSET } from "./combat";
import { upgradeFor } from "./upgrades";
import { gargantuaSlamCharging, shelteredByManhunter } from "./alien-abilities";
import type { UpgradeId } from "./upgrades";

export type Phase = "ready" | "playing" | "paused" | "won" | "lost";
export interface Tower {
  id: number;
  kind: TowerKind;
  row: number;
  col: number;
  health: number;
  cooldown: number;
  incomeClock: number;
  windup: number;
  lastHitAt: number;
  upgrade?: UpgradeId;
}
export interface Enemy {
  id: number;
  kind: EnemyKind;
  row: number;
  x: number;
  previousX: number;
  health: number;
  cooldown: number;
  attacking: boolean;
  chilledUntil?: number;
}
export interface Projectile {
  ammo: AmmoKind;
  offset: number;
  id: number;
  kind: TowerKind;
  row: number;
  x: number;
  previousX: number;
  damage: number;
  armorPierce?: number;
  upgrade?: UpgradeId;
}
export interface NextWave {
  number: number;
  title: string;
  startAt: number;
  enemies: EnemyKind[];
  briefing?: string;
  canLaunch: boolean;
  reward: number;
  secondsSaved: number;
  reason: string;
}
export interface MissionEconomy {
  supply: number;
  growth: number;
  bounties: number;
  calls: number;
  salvage: number;
  spent: number;
  purchases: number;
  losses: number;
  supplyIn: number;
}
/** Authoritative aggregated performance, including removed defenders. */
export interface DefenderCombatStats {
  kind: TowerKind;
  deployed: number;
  spent: number;
  lost: number;
  salvaged: number;
  effectiveDamage: number;
  armoredDamage: number;
  finishingBlows: number;
  income: number;
}
function emptyDefenderStats(): Record<TowerKind, DefenderCombatStats> {
  const stats = {} as Record<TowerKind, DefenderCombatStats>;
  for (const kind of Object.keys(TOWERS) as TowerKind[])
    stats[kind] = {
      kind, deployed: 0, spent: 0, lost: 0, salvaged: 0,
      effectiveDamage: 0, armoredDamage: 0, finishingBlows: 0, income: 0,
    };
  return stats;
}
function emptyEconomy() {
  return {
    supply: 0,
    growth: 0,
    bounties: 0,
    calls: 0,
    salvage: 0,
    spent: 0,
    purchases: 0,
    losses: 0,
  };
}
export interface Snapshot {
  map: MapKind;
  mission: MissionId;
  phase: Phase;
  elapsed: number;
  credits: number;
  integrity: number;
  kills: number;
  wave: number;
  speed: 1 | 2;
  towers: Tower[];
  enemies: Enemy[];
  projectiles: Projectile[];
  nextWaveIn: number | null;
  pendingSpawns: number;
  nextWave: NextWave | null;
  incoming: SpawnWarning[];
  earlyLaunches: number;
  economy: MissionEconomy;
}
export type GameEvent = {
  type:
    | "wave-called"
    | "terrain"
    | "boss-slam"
    | "boss-warning"
    | "upgraded"
    | "defender-hit"
    | "defender-lost"
    | "aim"
    | "shot"
    | "hit"
    | "kill"
    | "income"
    | "placed"
    | "removed"
    | "breach"
    | "wave"
    | "end";
  row: number;
  x: number;
  kind?: TowerKind;
  amount?: number;
  entityId?: number;
  armored?: boolean;
  resisted?: boolean;
  sheltered?: boolean;
  radius?: number;
  enemyKind?: EnemyKind;
};
export interface EnvironmentAction {
  preview: string;
  label: string;
  description: string;
  cost: number;
  cooldown: number;
  activeFor: number;
  available: boolean;
  reason: string;
}
export interface ActionResult {
  ok: boolean;
  message: string;
}

/** One fixed-step clock owns all gameplay. Rendering and wall-clock timers never change rules. */
export class Simulation {
  private mission: MissionId;
  private selectedDifficulty: Difficulty = "normal";
  private attempt = 0;
  private phase: Phase = "ready";
  private ticks = 0;
  private accumulator = 0;
  private credits = 230;
  private integrity = 3;
  private kills = 0;
  private speed: 1 | 2 = 1;
  private towers: Tower[] = [];
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private spawns: Spawn[];
  private waveStarts: number[];
  private calledWaves = new Set<number>();
  private spawnIndex = 0;
  // IDs stay unique across restarts so the renderer cannot reuse a previous unit's sprite.
  private nextId = 1;
  private bankClock = 0;
  private economy = emptyEconomy();
  private defenderStats = emptyDefenderStats();
  private lastDamager = new Map<number, TowerKind>();
  private terrainReadyTick = 0;
  private terrainEndTick = 0;
  private arrivals = Array<number>(ROWS).fill(0);
  private breaches: { row: number; kind: EnemyKind; elapsed: number; piercing: boolean }[] = [];
  private ledger: { elapsed: number; income: number; spent: number }[] = [];

  private balancePoint() {
    const { supply, growth, calls, salvage, bounties, spent } = this.economy;
    return { elapsed: Math.round(this.ticks * STEP), income: supply + growth + calls + salvage + bounties, spent };
  }

  analysis() {
    const end = this.balancePoint();
    return {
      arrivals: [...this.arrivals],
      breaches: this.breaches.map(event => ({ ...event })),
      ledger: [...this.ledger.filter(point => point.elapsed < end.elapsed).map(point => ({ ...point })), end],
    };
  }

  private specialSpending = { upgrades: 0, terrain: 0 };
  private bossStrikes = new Map<number, number>();
  private bossWarnings = new Set<number>();
  private wave = 0;
  private events: GameEvent[] = [];

  constructor(
    private readonly seed?: number,
    private map: MapKind = "canyon",
  ) {
    this.mission = STANDALONE_MISSIONS[map];
    this.spawns = makeMissionSpawns(
      seed ?? MISSIONS[this.mission].seed,
      this.mission,
    );
    this.waveStarts = MISSIONS[this.mission].waves.map((wave) => wave.start);
  }

  snapshot(): Snapshot {
    const elapsed = this.ticks * STEP;
    const nextWave = this.nextWave();
    return {
      map: this.map,
      mission: this.mission,
      phase: this.phase,
      elapsed,
      credits: this.credits,
      integrity: this.integrity,
      kills: this.kills,
      wave: this.wave,
      speed: this.speed,
      towers: this.towers.map((tower) => ({ ...tower })),
      enemies: this.enemies.map((enemy) => ({ ...enemy })),
      projectiles: this.projectiles.map((projectile) => ({ ...projectile })),
      nextWaveIn: nextWave
        ? Math.max(0, Math.ceil(nextWave.startAt - elapsed - 1e-9))
        : null,
      pendingSpawns: this.spawns.length - this.spawnIndex,
      nextWave,
      incoming:
        this.phase === "playing" || this.phase === "paused"
          ? spawnWarnings(this.spawns, this.spawnIndex, elapsed)
          : [],
      earlyLaunches: this.calledWaves.size,
      economy: {
        ...this.economy,
        supplyIn: Math.max(0, Math.ceil(5 - this.bankClock - 1e-9)),
      },
    };
  }

  /** Caller receives copies, never mutable simulation internals. */
  extraSpending(): { upgrades: number; terrain: number } {
    return { ...this.specialSpending };
  }
  get startingCredits(): number {
    return this.selectedDifficulty === "lean-start" ? 180 : 230;
  }
  tacticalReport(): DefenderCombatStats[] {
    return (Object.keys(TOWERS) as TowerKind[]).map((kind) => ({
      ...this.defenderStats[kind],
    }));
  }

  start(): void {
    if (this.phase === "ready") this.phase = "playing";
  }
  get attemptId(): number {
    return this.attempt;
  }
  get difficulty(): Difficulty {
    return this.selectedDifficulty;
  }
  get waves(): readonly import("./content").Wave[] {
    if (this.selectedDifficulty === "hard") return HARD_FIRST_CONTACT;
    const baseline = MISSIONS[this.mission].waves;
    return this.selectedDifficulty === "blitz" ? blitzWaves(baseline) : baseline;
  }
  chooseDifficulty(difficulty: Difficulty): ActionResult {
    if (
      !Object.hasOwn(DIFFICULTY_LABELS, difficulty) ||
      this.phase !== "ready" ||
      (difficulty === "hard" && this.mission !== "first-contact")
    )
      return {
        ok: false,
        message:
          "Choose Normal or the First Contact Hard challenge before beginning.",
      };
    this.selectedDifficulty = difficulty;
    this.restart();
    return {
      ok: true,
      message: `${DIFFICULTY_LABELS[difficulty]} prepared.`,
    };
  }
  pause(): void {
    if (this.phase === "playing") this.phase = "paused";
  }
  resume(): void {
    if (this.phase === "paused") this.phase = "playing";
  }
  togglePause(): void {
    if (this.phase === "playing") this.pause();
    else this.resume();
  }
  setSpeed(speed: 1 | 2): void {
    if (speed === 1 || speed === 2) this.speed = speed;
  }

  /** Mission selection never silently discards an active deployment. */
  chooseMap(map: MapKind): ActionResult {
    if (!Object.hasOwn(MAPS, map))
      return { ok: false, message: "Choose an available destination." };
    if (this.phase !== "ready")
      return {
        ok: false,
        message: "Restart the mission before changing destination.",
      };
    this.chooseMission(STANDALONE_MISSIONS[map]);
    return {
      ok: true,
      message: `${MAPS[map].name} selected. ${MAPS[map].description}`,
    };
  }

  chooseMission(mission: MissionId): ActionResult {
    if (!Object.hasOwn(MISSIONS, mission))
      return { ok: false, message: "Choose an available mission." };
    if (this.phase !== "ready")
      return { ok: false, message: "Restart before changing mission." };
    this.mission = mission;
    this.selectedDifficulty = "normal";
    this.map = MISSIONS[mission].environment;
    this.restart();
    return { ok: true, message: `${MISSIONS[mission].title} selected.` };
  }

  restart(): void {
    this.attempt++;
    this.phase = "ready";
    this.ticks = 0;
    this.accumulator = 0;
    this.credits = this.startingCredits;
    this.integrity = 3;
    this.kills = 0;
    this.speed = 1;
    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.spawns = makeMissionSpawns(
      this.seed ?? MISSIONS[this.mission].seed,
      this.mission,
      this.waves,
    );
    this.waveStarts = this.waves.map((wave) => wave.start);
    this.calledWaves.clear();
    this.spawnIndex = 0;
    this.bankClock = 0;
    this.economy = emptyEconomy();
    this.defenderStats = emptyDefenderStats();
    this.lastDamager.clear();
    this.terrainReadyTick = 0;
    this.terrainEndTick = 0;
    this.arrivals.fill(0);
    this.breaches = [];
    this.ledger = [];
    this.specialSpending = { upgrades: 0, terrain: 0 };
    this.bossStrikes.clear();
    this.bossWarnings.clear();
    this.wave = 0;
    this.events = [];
  }

  /** Optional authored field tools: no changes to the original standalone terrain. */
  private acidTargets() {
    return this.enemies.filter(enemy =>
      enemy.health > 0 && isBlocked(this.map, enemy.row, Math.floor(enemy.x)));
  }

  environmentAction(): EnvironmentAction | null {
    const bridge = this.mission === "bridge-under-siege";
    const nest = this.mission === "heart-of-the-swarm";
    if (!bridge && !nest) return null;
    const cost = bridge ? 55 : 45;
    const label = bridge ? "Engage bridge field" : "Pulse nest acid";
    const description = bridge
      ? "Slow moving aliens by 45% for 6 game seconds. 55 credits, 23s cooldown."
      : "Deal 65 damage to aliens currently crossing acid tiles. 45 credits, 20s cooldown.";
    const cooldown = Math.max(0, this.terrainReadyTick - this.ticks) * STEP;
    const reason = this.phase !== "playing"
      ? "Begin or resume the mission."
      : cooldown > 0
        ? `Recharging: ${Math.ceil(cooldown)}s.`
        : this.credits < cost
          ? `Need ${cost - this.credits} more credits.`
          : "Available. Activating spends credits immediately.";
    const targets = bridge
      ? this.enemies.filter(enemy => enemy.health > 0 && !enemy.attacking)
      : this.acidTargets();
    const damage = targets.reduce((sum, enemy) => sum + Math.min(65, enemy.health), 0);
    return {
      preview: bridge
        ? `${targets.length} moving now · 45% slower for 6s`
        : `${targets.length} on acid · ${Math.round(damage)} damage now`,
      label, description, cost,
      cooldown,
      activeFor: Math.max(0, this.terrainEndTick - this.ticks) * STEP,
      available: this.phase === "playing" && cooldown === 0 && this.credits >= cost,
      reason,
    };
  }
  activateEnvironment(): ActionResult {
    const action = this.environmentAction();
    if (!action || !action.available)
      return { ok: false, message: action?.reason ?? "No field mechanism at this destination." };
    this.credits -= action.cost;
    // Count field-tool purchases in the existing spending ledger so credits reconcile.
    this.economy.spent += action.cost;
    this.specialSpending.terrain += action.cost;
    if (this.mission === "bridge-under-siege") {
      this.terrainReadyTick = this.ticks + Math.round(23 / STEP);
      this.terrainEndTick = this.ticks + Math.round(6 / STEP);
    } else {
      this.terrainReadyTick = this.ticks + Math.round(20 / STEP);
      this.terrainEndTick = this.ticks + Math.round(1.2 / STEP);
      for (const enemy of this.acidTargets()) {
        enemy.health -= 65;
        this.lastDamager.delete(enemy.id);
        this.events.push({
          type: "terrain", row: enemy.row, x: enemy.x, amount: 65, entityId: enemy.id,
        });
      }
    }
    this.events.push({ type: "terrain", row: 0, x: 0, amount: action.cost });
    return { ok: true, message: `${action.label} activated for ${action.cost} credits.` };
  }

  /** A command changes the same schedule consumed by spawning and warnings. */
  launchNextWave(): ActionResult {
    const next = this.nextWave();
    if (!next?.canLaunch)
      return { ok: false, message: next?.reason ?? "No further wave to call." };
    const delta = next.secondsSaved;
    for (let index = this.wave; index < this.waveStarts.length; index++)
      this.waveStarts[index] =
        Math.round((this.waveStarts[index] - delta) / STEP) * STEP;
    for (let index = this.spawnIndex; index < this.spawns.length; index++)
      this.spawns[index].at =
        Math.round((this.spawns[index].at - delta) / STEP) * STEP;
    this.calledWaves.add(next.number);
    this.credits += next.reward;
    this.economy.calls += next.reward;
    this.events.push({
      type: "wave-called",
      row: 0,
      x: 0,
      amount: next.reward,
    });
    return {
      ok: true,
      message: `Wave ${next.number} called. +${next.reward} credits. Arrivals in ${EARLY_WAVE_LEAD} seconds; existing hostiles remain.`,
    };
  }

  private nextWave(): NextWave | null {
    const definition = this.waves[this.wave];
    if (!definition || this.phase === "won" || this.phase === "lost")
      return null;
    const startAt = this.waveStarts[this.wave];
    const secondsSaved = Math.max(
      0,
      startAt - this.ticks * STEP - EARLY_WAVE_LEAD,
    );
    const reward = earlyWaveReward(secondsSaved);
    const currentEntering = this.spawns[this.spawnIndex]?.wave === this.wave;
    const reason =
      this.phase !== "playing"
        ? "Resume or begin the mission to call a wave."
        : this.wave === 0
          ? "First contact keeps its preparation period."
          : this.calledWaves.has(this.wave + 1)
            ? "This wave has already been called."
            : currentEntering
              ? "Wait until the current wave finishes entering."
              : reward === 0
                ? "The next wave is already arriving soon."
                : "Calling overlaps any surviving hostiles. Later waves move earlier by the same amount.";
    const canLaunch =
      this.phase === "playing" &&
      this.wave > 0 &&
      !currentEntering &&
      !this.calledWaves.has(this.wave + 1) &&
      reward > 0;
    return {
      number: this.wave + 1,
      title: definition.title,
      startAt,
      enemies: [...definition.enemies],
      briefing: (definition as import("./content").Wave).briefing,
      canLaunch,
      reward: canLaunch ? reward : 0,
      secondsSaved,
      reason,
    };
  }

  place(kind: TowerKind, row: number, col: number): ActionResult {
    if (this.phase !== "playing")
      return { ok: false, message: "Begin or resume the mission to deploy." };
    if (!this.validCell(row, col))
      return { ok: false, message: "Choose a tile inside the battlefield." };
    if (isBlocked(this.map, row, col))
      return {
        ok: false,
        message: "Acid pool. Defenders cannot deploy on this tile.",
      };
    if (!Object.hasOwn(TOWERS, kind))
      return { ok: false, message: "Choose a crew member." };
    if (this.selectedDifficulty === "no-growth" && (kind === "bush" || kind === "tree"))
      return { ok: false, message: "No-growers challenge: income units are unavailable." };
    if (this.towers.some((tower) => tower.row === row && tower.col === col))
      return { ok: false, message: "That tile is already occupied." };
    const definition = TOWERS[kind];
    if (this.credits < definition.cost)
      return {
        ok: false,
        message: `Need ${definition.cost - this.credits} more credits for ${definition.name}.`,
      };
    this.credits -= definition.cost;
    this.economy.spent += definition.cost;
    this.economy.purchases++;
    this.defenderStats[kind].deployed++;
    this.defenderStats[kind].spent += definition.cost;
    this.towers.push({
      id: this.nextId++,
      kind,
      row,
      col,
      health: definition.health,
      cooldown: 0.1,
      incomeClock: 0,
      windup: 0,
      lastHitAt: -1000,
    });
    this.events.push({ type: "placed", row, x: col + 0.5, kind });
    return {
      ok: true,
      message: `${definition.name} deployed in lane ${row + 1}.`,
    };
  }

  /** Choose one tactical branch per eligible deployment. No second purchase. */
  upgrade(row: number, col: number, choice: UpgradeId): ActionResult {
    if (this.phase !== "playing")
      return { ok: false, message: "Resume the mission to upgrade." };
    if (!this.validCell(row, col))
      return { ok: false, message: "Choose a deployed defender." };
    const tower = this.towers.find((item) => item.row === row && item.col === col);
    if (!tower) return { ok: false, message: "No defender is deployed there." };
    const definition = upgradeFor(tower.kind, choice);
    if (!definition) return { ok: false, message: "That upgrade is not available to this defender." };
    if (tower.upgrade) return { ok: false, message: "This defender already has a specialization." };
    if (this.credits < definition.cost)
      return { ok: false, message: `Need ${definition.cost - this.credits} more credits for ${definition.name}.` };
    this.credits -= definition.cost;
    this.economy.spent += definition.cost;
    this.specialSpending.upgrades += definition.cost;
    this.defenderStats[tower.kind].spent += definition.cost;
    tower.upgrade = definition.id;
    this.events.push({ type: "upgraded", row, x: col + 0.5, entityId: tower.id, kind: tower.kind });
    return { ok: true, message: `${TOWERS[tower.kind].name} specialized: ${definition.name} for ${definition.cost} credits.` };
  }

  remove(row: number, col: number): ActionResult {
    if (this.phase !== "playing")
      return { ok: false, message: "Resume the mission to salvage." };
    if (!this.validCell(row, col))
      return { ok: false, message: "Choose a tile inside the battlefield." };
    const index = this.towers.findIndex(
      (tower) => tower.row === row && tower.col === col,
    );
    if (index < 0)
      return { ok: false, message: "Choose a deployed defender to salvage." };
    const [tower] = this.towers.splice(index, 1);
    this.defenderStats[tower.kind].salvaged++;
    const refund = Math.floor(TOWERS[tower.kind].cost * 0.4);
    this.credits += refund;
    this.economy.salvage += refund;
    this.events.push({ type: "removed", row, x: col + 0.5, amount: refund });
    return {
      ok: true,
      message: `Salvaged ${TOWERS[tower.kind].name} for ${refund} credits.`,
    };
  }

  /** Accepts elapsed time, not a frame count. The caller may clamp suspended-tab deltas. */
  advance(seconds: number): void {
    if (this.phase !== "playing" || !Number.isFinite(seconds) || seconds <= 0)
      return;
    this.accumulator += Math.min(seconds, 600) * this.speed;
    while (this.accumulator + 1e-9 >= STEP && this.phase === "playing") {
      this.accumulator = Math.max(0, this.accumulator - STEP);
      this.tick();
    }
  }

  /** Draw between the last two rule updates; never feed interpolated positions into combat. */
  interpolationAlpha(): number {
    return Math.min(1, Math.max(0, this.accumulator / STEP));
  }

  drainEvents(): GameEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  private validCell(row: number, col: number): boolean {
    return (
      Number.isInteger(row) &&
      Number.isInteger(col) &&
      row >= 0 &&
      row < ROWS &&
      col >= 0 &&
      col < COLS
    );
  }

  /** Bridge ManHunters shelter nearby allies from 25% of incoming damage. */
  isShielded(enemy: Enemy): boolean {
    return this.mission === "bridge-under-siege" &&
      shelteredByManhunter(this.enemies, enemy);
  }
  /** Warn about the actual shuffled lanes, including an early wave call. */
  columnLanes(): number[] {
    if (this.mission !== "heart-of-the-swarm") return [];
    return this.spawns.filter(spawn => spawn.wave === 4 && spawn.kind === "gargantua")
      .map(spawn => spawn.row + 1);
  }

  /** Show the final mission's third-contact warning before its shockwave. */
  bossCharging(enemyId: number): boolean {
    if (this.mission !== "heart-of-the-swarm") return false;
    const enemy = this.enemies.find((item) => item.id === enemyId);
    return Boolean(enemy?.kind === "gargantua" &&
      gargantuaSlamCharging(
        this.bossStrikes.get(enemyId) ?? 0,
        enemy.cooldown,
        enemy.attacking,
      ));
  }

  /** Preserve combat health results; account for only actual damage, not overkill. */
  private damageEnemy(enemy: Enemy, projectile: Projectile, sheltered: boolean): number {
    const rawDamage = damageAgainstArmor(
      projectile.damage,
      ENEMIES[enemy.kind].armor,
      projectile.armorPierce ?? TOWERS[projectile.kind].armorPierce,
    ) * (sheltered ? 0.75 : 1);
    if (enemy.health > 0) {
      const effective = Math.min(enemy.health, rawDamage);
      const tally = this.defenderStats[projectile.kind];
      tally.effectiveDamage += effective;
      if (ENEMIES[enemy.kind].armor > 0) tally.armoredDamage += effective;
      this.lastDamager.set(enemy.id, projectile.kind);
    }
    enemy.health -= rawDamage;
    return rawDamage;
  }

  private tick(): void {
    this.ticks++;
    const elapsed = this.ticks * STEP;
    this.bankClock += STEP;
    if (this.bankClock >= 5 - 1e-9) {
      this.bankClock -= 5;
      this.credits += 30;
      this.economy.supply += 30;
    }

    while (
      this.spawnIndex < this.spawns.length &&
      this.spawns[this.spawnIndex].at <= elapsed + 1e-9
    ) {
      const spawn = this.spawns[this.spawnIndex++];
      this.arrivals[spawn.row]++;
      if (spawn.wave !== this.wave) {
        this.wave = spawn.wave;
        this.events.push({ type: "wave", row: 0, x: 0, amount: this.wave });
      }
      this.enemies.push({
        id: this.nextId++,
        kind: spawn.kind,
        row: spawn.row,
        x: COLS + 0.5,
        previousX: COLS + 0.5,
        health: ENEMIES[spawn.kind].health,
        cooldown: 0,
        attacking: false,
      });
    }

    for (const tower of this.towers) {
      const definition = TOWERS[tower.kind];
      const upgrade = tower.upgrade ? upgradeFor(tower.kind, tower.upgrade) : undefined;
      if (definition.income) {
        tower.incomeClock += STEP;
        if (tower.incomeClock >= definition.incomeInterval - 1e-9) {
          tower.incomeClock -= definition.incomeInterval;
          this.credits += definition.income;
          this.economy.growth += definition.income;
          this.defenderStats[tower.kind].income += definition.income;
          this.events.push({
            type: "income",
            row: tower.row,
            x: tower.col + 0.5,
            amount: definition.income,
          });
        }
      }
      // Carry only a sub-tick overshoot into the next continuous firing cycle.
      // A ready, idle gun cannot save up firing time while waiting for a target.
      const overshoot = tower.cooldown > 1e-9 ? Math.max(0, STEP - tower.cooldown) : 0;
      tower.cooldown = Math.max(0, tower.cooldown - STEP);
      if (!definition.damage) continue;
      const hasTarget = this.enemies.some(
        (enemy) =>
          enemy.row === tower.row &&
          canAimForward(tower.col, enemy.x) &&
          enemy.health > 0,
      );
      if (tower.windup > 0) {
        tower.windup = Math.max(0, tower.windup - STEP);
        if (tower.windup < 1e-9) tower.windup = 0;
        if (tower.windup === 0 && hasTarget) {
          definition.ammo.forEach((ammo, index) => {
            const x = tower.col + MUZZLE_OFFSET;
            this.projectiles.push({
              id: this.nextId++,
              kind: tower.kind,
              ammo,
              offset: (index - (definition.ammo.length - 1) / 2) * 10,
              row: tower.row,
              x,
              previousX: x,
              damage: upgrade?.damage ?? definition.damage,
              ...(upgrade ? { armorPierce: upgrade.armorPierce, upgrade: upgrade.id } : {}),
            });
          });
          this.events.push({
            type: "shot",
            row: tower.row,
            x: tower.col + 0.5,
            kind: tower.kind,
            entityId: tower.id,
          });
        }
      } else if (definition.damage && tower.cooldown < 1e-9 && hasTarget) {
        tower.cooldown = upgrade ? upgrade.cooldown - overshoot : definition.cooldown;
        tower.windup = definition.windup;
        this.events.push({
          type: "aim",
          row: tower.row,
          x: tower.col + 0.5,
          kind: tower.kind,
          entityId: tower.id,
        });
      }
    }

    for (const projectile of this.projectiles) {
      projectile.previousX = projectile.x;
      const nextX = projectile.x + AMMO[projectile.ammo].speed * STEP;
      const target = this.enemies
        .filter(
          (enemy) =>
            enemy.health > 0 &&
            enemy.row === projectile.row &&
            enemy.x >= projectile.x - HIT_RADIUS &&
            enemy.x <= nextX + HIT_RADIUS,
        )
        .sort((a, b) => a.x - b.x)[0];
      if (target) {
        const spec = projectile.upgrade && upgradeFor(projectile.kind, projectile.upgrade);
        const radius = spec && "radius" in spec ? spec.radius : TOWERS[projectile.kind].splashRadius;
        // One explosion is simultaneous. An escort killed by this blast still
        // protects its allies from it, but cannot shield against the next shot.
        const sheltered = this.isShielded(target);
        const splash = radius > 0 ? this.enemies
          .filter((enemy) => enemy !== target && enemy.health > 0 &&
            enemy.row === projectile.row && Math.abs(enemy.x - target.x) <= radius)
          .map((enemy) => ({ enemy, sheltered: this.isShielded(enemy) })) : [];
        const through = projectile.upgrade === "rail" && this.enemies
          .filter(enemy => enemy !== target && enemy.health > 0 &&
            enemy.row === target.row && enemy.x >= target.x)
          .sort((a, b) => a.x - b.x)[0];
        const precise = projectile.upgrade === "precision" && ENEMIES[target.kind].health >= 300;
        const primaryDamage = this.damageEnemy(target,
          precise ? { ...projectile, damage: projectile.damage * 1.5 } : projectile, sheltered);
        if (through) {
          const protectedHit = this.isShielded(through);
          const amount = this.damageEnemy(through, { ...projectile, damage: projectile.damage / 2 }, protectedHit);
          this.events.push({
            type: "hit", kind: projectile.kind, entityId: through.id,
            row: through.row, x: through.x, amount, resisted: protectedHit, sheltered: protectedHit,
          });
        }
        for (const hit of splash) this.damageEnemy(hit.enemy, projectile, hit.sheltered);
        projectile.x = COLS + 2;
        this.events.push({
          type: "hit",
          row: target.row,
          x: target.x,
          kind: projectile.kind,
          entityId: target.id,
          armored: ENEMIES[target.kind].armor > 0,
          resisted:
            ENEMIES[target.kind].armor *
              (1 - (projectile.armorPierce ?? TOWERS[projectile.kind].armorPierce)) >=
            0.5 || sheltered,
          ...(sheltered ? { sheltered: true } : {}),
          radius,
          amount: primaryDamage,
        });
      } else projectile.x = nextX;
    }
    this.projectiles = this.projectiles.filter(
      (projectile) => projectile.x < COLS + 1,
    );

    for (const enemy of this.enemies) {
      enemy.previousX = enemy.x;
      if (enemy.health <= 0) {
        const last = this.lastDamager.get(enemy.id);
        if (last) this.defenderStats[last].finishingBlows++;
        this.lastDamager.delete(enemy.id);
        this.bossStrikes.delete(enemy.id);
        this.bossWarnings.delete(enemy.id);
        this.kills++;
        this.credits += ENEMIES[enemy.kind].reward;
        this.economy.bounties += ENEMIES[enemy.kind].reward;
        this.events.push({
          type: "kill",
          row: enemy.row,
          x: enemy.x,
          amount: ENEMIES[enemy.kind].reward,
          entityId: enemy.id,
          enemyKind: enemy.kind,
        });
        continue;
      }
      const definition = ENEMIES[enemy.kind];
      const blocker = this.towers
        .filter(
          (tower) =>
            tower.health > 0 &&
            tower.row === enemy.row &&
            tower.col + 0.5 <= enemy.x + 0.45 &&
            tower.col + 0.5 >= enemy.x - 0.55,
        )
        .sort((a, b) => b.col - a.col)[0];
      enemy.attacking = Boolean(blocker);
      enemy.cooldown = Math.max(0, enemy.cooldown - STEP);
      // Reacquiring a blocker after an expired cooldown must still give the
      // player the full telegraph. A lost contact cancels that warning.
      if (!blocker) this.bossWarnings.delete(enemy.id);
      if (blocker && this.mission === "heart-of-the-swarm" &&
        enemy.kind === "gargantua" &&
        (this.bossStrikes.get(enemy.id) ?? 0) % 3 === 2 &&
        enemy.cooldown <= 0.8 + 1e-9 && !this.bossWarnings.has(enemy.id)) {
        enemy.cooldown = 0.8;
        this.bossWarnings.add(enemy.id);
        this.events.push({ type: "boss-warning", row: enemy.row, x: enemy.x, entityId: enemy.id });
      }
      if (blocker) {
        if (enemy.cooldown < 1e-9) {
          const bite = definition.damage * (blocker.upgrade === "fortify" ? 0.6 : 1);
          blocker.health -= bite;
          blocker.lastHitAt = elapsed;
          this.events.push({
            type: "defender-hit",
            row: blocker.row,
            x: blocker.col + 0.5,
            entityId: blocker.id,
            kind: blocker.kind,
            amount: bite,
          });
          if (blocker.health <= 0) {
            this.economy.losses++;
            this.defenderStats[blocker.kind].lost++;
            this.events.push({
              type: "defender-lost",
              row: blocker.row,
              x: blocker.col + 0.5,
              entityId: blocker.id,
              kind: blocker.kind,
            });
          }
          if (this.mission === "heart-of-the-swarm" && enemy.kind === "gargantua") {
            const strikes = (this.bossStrikes.get(enemy.id) ?? 0) + 1;
            this.bossStrikes.set(enemy.id, strikes);
            if (strikes % 3 === 0) {
              this.bossWarnings.delete(enemy.id);
              for (const neighbor of this.towers) {
                if (neighbor.id === blocker.id || neighbor.health <= 0 ||
                    Math.abs(neighbor.row - enemy.row) !== 1 ||
                    Math.abs(neighbor.col + 0.5 - enemy.x) > 1.2) continue;
                neighbor.health -= 45;
                neighbor.lastHitAt = elapsed;
                this.events.push({
                  type: "defender-hit", row: neighbor.row, x: neighbor.col + 0.5,
                  entityId: neighbor.id, kind: neighbor.kind, amount: 45,
                });
                if (neighbor.health <= 0) {
                  this.economy.losses++;
                  this.defenderStats[neighbor.kind].lost++;
                  this.events.push({
                    type: "defender-lost", row: neighbor.row, x: neighbor.col + 0.5,
                    entityId: neighbor.id, kind: neighbor.kind,
                  });
                }
              }
              this.events.push({ type: "boss-slam", row: enemy.row, x: enemy.x, amount: 45 });
            }
          }
          enemy.cooldown = definition.cooldown * (blocker.upgrade === "reactive" ? 1.25 : 1);
        }
        if (blocker.upgrade === "reactive") enemy.chilledUntil = elapsed + 3;
      } else enemy.x -= definition.speed * STEP *
        ((enemy.chilledUntil ?? 0) > elapsed ? 0.5 : 1) *
        (this.mission === "bridge-under-siege" && this.ticks <= this.terrainEndTick ? 0.55 : 1);
      if (enemy.x <= 0) {
        if (this.integrity > 0) {
          const piercing = this.towers.some(tower => tower.row === enemy.row &&
            tower.health > 0 && TOWERS[tower.kind].armorPierce > 0);
          this.breaches.push({ row: enemy.row, kind: enemy.kind, elapsed, piercing });
        }
        this.integrity--;
        enemy.health = 0;
        this.lastDamager.delete(enemy.id);
        this.bossStrikes.delete(enemy.id);
        this.bossWarnings.delete(enemy.id);
        this.events.push({ type: "breach", row: enemy.row, x: 0 });
      }
    }
    this.enemies = this.enemies.filter((enemy) => enemy.health > 0);
    this.towers = this.towers.filter((tower) => tower.health > 0);

    if (this.ticks % Math.round(15 / STEP) === 0) this.ledger.push(this.balancePoint());

    if (this.integrity <= 0) {
      this.integrity = 0;
      this.phase = "lost";
      this.events.push({ type: "end", row: 0, x: 0 });
    } else if (
      this.spawnIndex === this.spawns.length &&
      this.enemies.length === 0
    ) {
      this.phase = "won";
      this.events.push({ type: "end", row: 0, x: 0 });
    }
  }
}

/** Piercing bypasses a fraction of plating; unarmored targets take normal damage. */
export function damageAgainstArmor(
  damage: number,
  armor: number,
  piercing: number,
): number {
  return damage * (1 - armor * (1 - piercing));
}
