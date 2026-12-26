import { CAMPAIGN_ORDER, type MissionId } from "./game/missions";
import { DIFFICULTY_LABELS, type Difficulty } from "./game/challenges";

const key = "ava-challenge-badges-v1";
const modes = Object.keys(DIFFICULTY_LABELS) as Difficulty[];
function eligible(id: MissionId, mode: Difficulty) {
  return mode !== "normal" && (mode !== "hard" || id === "first-contact");
}

/** Independent of the Normal campaign record. Only accept known, playable combinations. */
export class ChallengeBadges {
  private earned = new Set<string>();
  warning = "";
  constructor() {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const stored: unknown = JSON.parse(raw);
      if (!Array.isArray(stored)) throw new Error();
      for (const id of CAMPAIGN_ORDER)
        for (const mode of modes)
          if (eligible(id, mode) && stored.includes(id + "/" + mode))
            this.earned.add(id + "/" + mode);
    } catch {
      this.warning = "Challenge badges could not be read in this browser.";
    }
  }
  labels(id: MissionId) {
    return modes.filter(mode => this.earned.has(id + "/" + mode)).map(mode => DIFFICULTY_LABELS[mode]);
  }
  award(id: MissionId, mode: Difficulty) {
    if (!eligible(id, mode)) return;
    this.earned.add(id + "/" + mode);
    this.persist();
  }
  reset() {
    this.earned.clear();
    this.persist();
  }
  private persist() {
    try {
      if (this.earned.size) localStorage.setItem(key, JSON.stringify([...this.earned]));
      else localStorage.removeItem(key);
      this.warning = "";
    } catch {
      this.warning = "Badge changes apply only to this session.";
    }
  }
}
