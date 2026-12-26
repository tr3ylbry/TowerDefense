# Expedition 1.3 · Tactical prototype

Built on 195b35b. Both configurations share one simulation. The Expedition-only distribution is `expedition-only-prototype-1.3`. Prior release records, standalone schedules, the school project and Normal campaign save version 1 remain intact.

## Battlefield

Start Campaign opens the first briefing. Continue Campaign uses the next unlocked, unfinished mission and opens the sector overview after the final win. Quick Play starts the selected standalone destination. At 1280 × 800 the focused field measures about 730 × 446 CSS pixels, up from 491 × 300. The wave panel sits alongside it. On narrow screens the field keeps its proportions, Crew jumps to the roster in landscape and rotation brings the selected card back into view. Deliberately paging does not select a new card.

Select a deployed specialist to inspect its paths. Purchase one per deployment. Salvage still returns 40% of base price. Dismissible lessons cover upgrades, armor counters and paid field tools. Bridge Under Siege shows moving enemies and slows movement by 45% for 6 seconds (55 credits, 23s cooldown). Heart of the Swarm previews the live target count and rounded, health-capped damage on acid (65 per target, 45 credits, 20s cooldown). The simulation resolves targets at activation.

| Defender | Path | Credits | Effect |
| --- | --- | ---: | --- |
| Astro Joe | Rapid Cadence | 65 | 26 every 0.6s |
| Astro Joe | Precision Barrel | 90 | 48 every 1.15s, 72 before armor against ManHunter, Tank and Gargantua |
| Augie | Rapid Penetrator | 80 | 32 every 0.58s, full penetration |
| Augie | Heavy Rail | 110 | 70 every 1.3s, 35 to the next target behind it |
| Moon Zeus | Nova Field | 95 | 65 every 1.5s, 1.4-tile splash radius |
| Moon Zeus | Ion Lance | 85 | 105 every 1.5s, full penetration, single target |
| Asteroid | Iron Core | 45 | 40% less direct bite damage |
| Asteroid | Frost Shell | 40 | 25% longer bite cycle, half movement for three seconds after contact |

## Encounter and motion

The final wave retains its start and all 18 enemies. Two seeded lanes each get two Tanks, two ManHunters, a Gargantua and a Sprinter. The second column starts two seconds later. The other four lanes receive the remaining six aliens. The preview identifies both lanes before the early call.

Each Gargantua has a lane-specific health meter. The third close-range strike in Heart of the Swarm marks the adjacent impact tiles for 0.8 game seconds. The crosses and text remain in reduced motion. Arrival rings, a contracting warning ring, debris, a defeat burst, plasma impacts, field pulses and Moon Zeus cannon recoil use the existing Phaser presentation. No new art requests or camera movement are required.

## Balance study

Run `node scripts/research/expedition-1.3.cjs` from web. Thirty seeds per response, Normal Heart of the Swarm. Buy one unit every two seconds when affordable, six Astro Joes then six Augies in the first two legal columns. Respond once in each boss lane four seconds after its boss enters. The acid strategy instead activates once when a boss crosses acid. No replacements, early calls or salvage. Every strategy won all 30 trials. The original passive strategy kept every shield in all 30 trials before this change.

| Response | Three shields / 30 | Slams across runs | Defender losses across runs |
| --- | ---: | ---: | ---: |
| Hold | 0 | 120 | 120 |
| Rapid Cadence | 30 | 60 | 60 |
| Precision Barrel | 30 | 5 | 5 |
| Rapid Penetrator | 25 | 65 | 65 |
| Heavy Rail | 30 | 5 | 5 |
| Moon Zeus | 30 | 0 | 0 |
| Nova Field | 30 | 0 | 0 |
| Ion Lance | 30 | 0 | 28 |
| Asteroid | 25 | 152 | 93 |
| Iron Core | 30 | 187 | 56 |
| Frost Shell | 30 | 118 | 88 |
| Acid pulse alone | 0 | 106 | 106 |

The encounter rewards reacting without requiring one purchase. Concentrated fire gives up crowd control. A plain Moon Zeus already solves this particular cluster, so these outcomes alone give no reason to buy Nova here. The pulse helps but cannot replace sustained defense. These are deterministic strategy checks. Player difficulty and enjoyment remain open questions.

## Progress and debrief

The illustrated route jumps between sectors. Normal wins prioritize the next unlocked mission. Challenge wins earn one badge per mission and mode under `ava-challenge-badges-v1`. Badges grant no Normal stars or unlocks. Reset clears both records. Storage failures leave session-only changes and a warning.

Combat Analysis ranks defender types by effective damage after protection and overkill, with damage share and damage per gross credit spent including upgrades. Arrivals measure lane pressure. Breach records retain time, enemy and surviving plating coverage at that instant. The credit graph samples cumulative inflows including refunds and cumulative purchases every 15 game seconds plus the outcome. Starting credits are separate. Analysis resets on restart and never enters saved progress.

## Verification and human review

Use [the testing guide](TESTING_AND_CI.md) for both builds, standalone parity, preservation and full browser journeys. The [playtest handoff](../playtest/RELEASE_HANDOFF.md) includes separate unassisted and late-game tasks. Five independent sessions, physical phone validation and live screen reader checks still require real observations. Publication and distribution approval remain separate.
