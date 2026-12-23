# Expedition 1.2 — Six tactical expansion pilots

## Delivery boundary

This work lives on the isolated `feat/tactical-expansion-six-features` branch, based on the verified Augie RC.2 revision `d890e976c6c3d74e057c2e8a377aad8ef4f7f586`. It is **not** merged into `modernization`, approved as the next release candidate, or publicly deployed.

These are six owner-requested expansion prototypes. Existing RC.2 remains the safe distribution baseline. Validate the complete set in CI, inspect visually, and complete actual player/balance QA before promoting any part to a release.

## Implemented feature slices

### 1. Optional tactical challenge variants

Campaign Mission Control offers:

- **No-growers:** No Money Bush/Tree deployment, while normal outpost supply and bounties remain.
- **Lean launch:** 180 starting credits instead of 230.
- **Blitz:** Later wave starts are scaled to 75% of their baseline distance from the first wave.
- **Hard** remains the original First Contact-only formation prototype.

Variants do not save or award Normal campaign stars or unlock new missions. Normal and Original standalone rules are unchanged. The 1×/2× control remains speed, not difficulty.

### 2. Interactive environments

Two existing authored missions gain paid, deterministic field tools via a visible button and **G**:

- Bridge Under Siege: 55 credits to slow advancing aliens by 45% for six game seconds, then 23-second cooldown.
- Heart of the Swarm: 45 credits to pulse the existing acid tiles for 65 damage to aliens crossing them, then 20-second cooldown.

Both tools consume earned credits, share the fixed-step rules clock, stop while paused, and reset with the mission. Original standalone maps and their acid coordinates are unaffected. The mission economy receipt separately itemizes field-tool spending.

### 3. Defender articulation pilots

Existing Astro Joe and Augie paintings have reviewed source-coordinate weapon masks, split into a preserved torso/body and independently rotating arm/tool component. Movement is driven by actual release/recoil timing; it has no gameplay clock and consumes no new network images. Original art remains unchanged. The new composite needs real in-battlefield animation/edge inspection before being accepted as polished artwork.

### 4. Alien abilities and heavy contact

Bridge Under Siege ManHunters grant nearby same-lane allies 25% damage shelter. Heart of the Swarm Gargantuas prepare a visible charge before every third close-contact strike; the resulting shockwave hits nearby defenders in adjacent lanes for 45 damage. Both use the existing authoritative simulation and mission-specific briefings rather than modifying all baseline enemies.

### 5. Two-way in-mission upgrades

Placing Astro Joe or Augie and then selecting the deployed unit exposes one permanent-for-this-mission specialization, bought with earned credits:

| Defender | Branch | Cost | Effect |
| --- | --- | ---: | --- |
| Astro Joe | Rapid Cadence | 65 | 26 damage every 0.60s |
| Astro Joe | Precision Barrel | 90 | 48 damage every 1.15s |
| Augie | Rapid Penetrator | 80 | 32 plating-bypassing damage every 0.58s |
| Augie | Heavy Rail | 110 | 70 plating-bypassing damage every 1.30s |

A defender can buy only one branch; base units remain unchanged until chosen. Salvaging returns 40% of original unit price, not of the upgrade price. Purchases are separately reconciled in the existing economy ledger; original campaign saves remain version 1.

### 6. Tactical mission report

The optional Combat Analysis panel extends the existing outcome terminal with per-defender-kind:

- deployments, losses, salvage count, total spent,
- effective direct/splash damage without overkill,
- effective damage dealt to plated enemies,
- finishing blows and income credited.

Stats include units removed earlier in the mission. The table supports horizontal scrolling, keyboard focus and reduced-motion UX without changing combat.

## Validation and remaining work

Focused rule checks were added for challenge restrictions, environment controls, purchased upgrade isolation, copied performance reports, enemy shield/telegraph geometry and source-paint articulation definitions. Browser checks cover challenge choices, purchased upgrades, Bridge activation, and report rendering. Historical three-map standalone parity and all original animation/art assets must continue to pass.

**Status of checks:** Source committed to an isolated feature branch; do not claim the full expansion tested or production-ready until an exact-head TypeScript build, complete Vitest matrix, Chromium/Firefox/WebKit suites, frozen original parity and real gameplay/visual reviews have passed. The original RC.2 release candidate remains the verified publication target.

Specific QA risks: encounter balancing in the two authored missions, weapon mask seams, real touch upgrade discoverability, challenge/future wave interaction, and stable economic reporting after combined abilities.

## Release protection

Do not overwrite the RC.2 package or historical school files. Keep the existing Original comparison and Expedition-only build routes separate. These gameplay changes require an explicit new release decision, updated source-acceptance evidence, and full test verification. External rights/player/device/accessibility decisions remain outstanding.
