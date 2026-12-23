# Expedition 1.2 — Tactical expansion

[PR #8](https://github.com/tr3ylbry/astronauts-vs-aliens/pull/8) adds six tactical features to the browser game. The [RC.2 baseline](https://github.com/tr3ylbry/astronauts-vs-aliens/tree/d890e976c6c3d74e057c2e8a377aad8ef4f7f586) remains available for comparison. The current Expedition-only build is labeled `prototype-1.2`. Publication requires a separate decision.

## 1. Optional tactical challenge variants

Select a challenge in Mission Control before preparing a mission.

- **No-growers:** No Money Bush/Tree deployment, while normal outpost supply and bounties remain.
- **Lean launch:** 180 starting credits instead of 230.
- **Blitz:** Later wave starts are scaled to 75% of their baseline distance from the first wave.
- **Hard** remains the original First Contact-only formation prototype.

Only Normal campaign wins earn stars and unlock missions. Standalone keeps its original schedules. The 1×/2× control changes simulation speed independently of the challenge.

## 2. Interactive environments

Use the field button or press **G** in either of these missions.

- **Bridge Under Siege** costs 55 credits per activation. Moving aliens slow by 45% for six game seconds. The field recharges in 23 seconds.
- **Heart of the Swarm** costs 45 credits per pulse. Aliens on acid tiles take 65 damage. The pulse recharges in 20 seconds.

Both tools consume earned credits, share the fixed-step rules clock, stop while paused, and reset with the mission. Original standalone maps and their acid coordinates are unaffected. The mission economy receipt separately itemizes field-tool spending.

## 3. Defender articulation pilots

Existing Astro Joe and Augie paintings have reviewed source-coordinate weapon masks, split into a preserved torso/body and independently rotating arm/tool component. Movement is driven by actual release/recoil timing; it has no gameplay clock and consumes no new network images. Original art remains unchanged. The [visual review](EXPEDITION_1_2_REPAIR.md) covers recoil and reduced motion at game scale.

## 4. Alien abilities and heavy contact

Bridge Under Siege ManHunters grant nearby same-lane allies 25% damage shelter. Heart of the Swarm Gargantuas prepare a visible charge before every third close-contact strike; the resulting shockwave hits nearby defenders in adjacent lanes for 45 damage. Both use the existing authoritative simulation and mission-specific briefings rather than modifying all baseline enemies.

## 5. Two-way in-mission upgrades

Select a deployed Astro Joe or Augie to buy one specialization. The upgrade lasts until that defender leaves the battlefield or the mission ends.

| Defender | Branch | Cost | Effect |
| --- | --- | ---: | --- |
| Astro Joe | Rapid Cadence | 65 | 26 damage every 0.60s |
| Astro Joe | Precision Barrel | 90 | 48 damage every 1.15s |
| Augie | Rapid Penetrator | 80 | 32 plating-bypassing damage every 0.58s |
| Augie | Heavy Rail | 110 | 70 plating-bypassing damage every 1.30s |

A defender can buy only one branch; base units remain unchanged until chosen. Salvaging returns 40% of original unit price, not of the upgrade price. Purchases are separately reconciled in the existing economy ledger; original campaign saves remain version 1.

## 6. Tactical mission report

Open **Combat Analysis** after a win or loss to compare defender types across these measures.

- deployments, losses, salvage count, total spent,
- effective direct/splash damage without overkill,
- effective damage dealt to plated enemies,
- finishing blows and income credited.

Stats include units removed earlier in the mission. The table supports horizontal scrolling, keyboard focus and reduced-motion UX without changing combat.

## Verification and release status

The [repair report](EXPEDITION_1_2_REPAIR.md) tracks regression tests, the 675-run balance study and the limits of automated evidence. See the [browser guide](../README.md#verify) to run the tests and compare the two builds.

Player sessions should check whether people discover upgrades on touch screens, understand the field tools and recognize escort protection and slam warnings. The [owner checklist](RELEASE_FINALIZATION.md#owner-checklist) covers physical devices, spoken accessibility, rights and hosting decisions.
