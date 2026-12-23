import type { Wave } from "./content";
import { ROBOT_NAME } from "./identity";
import { MISSIONS } from "./missions";

export type Difficulty = "normal" | "hard" | "no-growth" | "lean-start" | "blitz";
export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  normal: "Normal",
  hard: "Hard challenge",
  "no-growth": "No-growers challenge",
  "lean-start": "Lean launch challenge",
  blitz: "Blitz challenge",
};
export const DIFFICULTY_DETAILS: Record<Difficulty, string> = {
  normal: "The established campaign. Shield-based stars and unlocks are saved. Optional challenges do not change Normal progress.",
  hard: "Hard prototype: compact lane relays from wave 2, with more Sprinters and plated Tanks. Same health, damage, 230 credits and three shields. Results do not award or save campaign stars. Speed remains a separate 1×/2× control.",
  "no-growth": "No-growers: income plants cannot deploy. Supply and alien bounties remain; plan your defense carefully. No campaign stars or unlocks.",
  "lean-start": "Lean launch: start with 180 credits rather than 230. All defenders stay available. No campaign stars or unlocks.",
  blitz: "Blitz: waves 2–4 arrive at 75% of their usual wait after the first wave. All enemy stats, opening credits and counts stay the same. No campaign stars or unlocks.",
};
/** Existing wave entries and enemy roles are preserved; only later start times contract. */
export function blitzWaves(waves: readonly Wave[]): Wave[] {
  const first = waves[0]?.start ?? 0;
  return waves.map((wave, index) => ({
    ...wave,
    start: index ? Math.round((first + (wave.start - first) * 0.75) * 20) / 20 : wave.start,
  }));
}
export const HARD_DESCRIPTION =
  "Hard prototype: compact lane relays from wave 2, with more Sprinters and plated Tanks. Same health, damage, 230 credits and three shields. Results do not award or save campaign stars. Speed remains a separate 1×/2× control.";
const formations: readonly (readonly import("./content").EnemyKind[])[] = [
  MISSIONS["first-contact"].waves[0].enemies,
  [
    "sprinter",
    "grunt",
    "sprinter",
    "grunt",
    "sprinter",
    "sprinter",
    "scout",
    "grunt",
  ],
  [
    "tank",
    "manhunter",
    "tank",
    "sprinter",
    "grunt",
    "sprinter",
    "tank",
    "scout",
    "manhunter",
  ],
  [
    "tank",
    "sprinter",
    "tank",
    "manhunter",
    "sprinter",
    "gargantua",
    "tank",
    "sprinter",
    "tank",
    "manhunter",
  ],
];
/** One opt-in encounter variant. Normal authored definitions are never mutated. */
export const HARD_FIRST_CONTACT: readonly Wave[] = MISSIONS[
  "first-contact"
].waves.map((wave, i) => ({
  ...wave,
  enemies: formations[i],
  ...(i
    ? {
        entries: formations[i].map((_, j) => ({
          offset: Math.floor(j / 6) * 5 + (j % 6) * 0.8,
          laneSlot: j % 6,
        })),
        briefing:
          `Compact relay: six lanes, then reinforcements at +5s. Tanks resist ordinary fire: ${ROBOT_NAME} ignores plating; plasma and shells partly pierce it. Keep reserve fire.`,
      }
    : {}),
}));
