# Initial public release plan

**Publication is pending.** The original November 10, 2026 plan defined the minimum game for Treydmark Labs. The development build is [Expedition 1.3](EXPEDITION_1_3.md). Before recruiting players, choose the exact revision to evaluate and record its distribution identifier and source revision from `build-info.json`.

## Which build to test

| Revision | What it contains | Evidence |
| --- | --- | --- |
| [Expedition 1.1 / RC.2](https://github.com/tr3ylbry/astronauts-vs-aliens/tree/d890e976c6c3d74e057c2e8a377aad8ef4f7f586) | Original release scope with Augie and optional First Contact Hard | [Finalization report](RELEASE_FINALIZATION.md) and [November checks](#november-10-verification) |
| [Expedition 1.2 integration](https://github.com/tr3ylbry/astronauts-vs-aliens/tree/3c14dc66b09bb14316ebc079a528f28d5ec2d62c) | [Tactical expansion](EXPEDITION_1_2.md), labeled `prototype-1.2` | [Post-merge run #68](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51272874517) passed 262 rule tests and 486 browser checks across Chromium, Firefox and WebKit. [Repair notes](EXPEDITION_1_2_REPAIR.md) explain the regressions. |

For 1.3, select `prototype-1.3` and follow the [updated player handoff](../playtest/RELEASE_HANDOFF.md).

Building [modernization](https://github.com/tr3ylbry/astronauts-vs-aliens/tree/modernization) includes the tactical features in both configurations. Choosing Expedition-only changes the artwork and distribution inventory. To evaluate RC.2, use its preserved archive or build the pinned revision separately. Keep the RC.1 and RC.2 receipts with their original artifacts.

Use [the Expedition-only build](../README.md#builds-and-packaging) in `web/dist-release/` for release testing. The comparison build in `web/dist/` retains historical school art. Keep the repository, Java coursework and source-resolution art out of the hosted site.

## Gameplay acceptance

The core scope is implemented. Verify the following on the chosen build. No new maps, units, accounts, multiplayer, cloud saves, editor, framework rewrite or additional Hard missions are required.

| Area | What to verify |
| --- | --- |
| Opening and complete game | Standalone opens by default with Campaign visible. First-time players can find instructions, place crew on the six-lane, nine-column field, understand shields, finish four waves, recognize victory or defeat and restart. |
| Roster and economy | All three standalone destinations support nine defenders and six alien types. Check income, bounties, cooldowns, acid tiles, Augie’s plating bypass, 40% base-price salvage and the final ledger. |
| Campaign and storage | Six Normal missions unlock in sequence. One to three surviving shields earn matching stars, up to 18. Replay and losses preserve best results. Verify version-1 reload, multi-tab updates, blocked storage, corrupt data recovery and confirmed reset without affecting unrelated settings. |
| Pacing and challenge isolation | Check pause, 1×/2× speed, early-wave rewards, restart and background interruptions. Standalone and optional First Contact Hard leave Normal progress unchanged. |
| Input and accessibility | Test keys 1–9, arrows, Enter/Space, X, focus recovery, touch placement, crew scrolling, Enlarge/Overview, Field Guide and Unit Stats. Check enlarged text and actual spoken navigation. |
| Audio and motion | Music and FX start off with independent 65% volumes. Check Mix pause ownership, seamless looping, explicit interruption recovery and system reduced-motion preferences. |
| Presentation and credits | Confirm the Expedition roster, team and dependency notices, self-hosted resources and missing-asset recovery. Verify the output omits Original comparison controls and school rasters. |

If evaluating **1.2 or later**, also check that No-growers, Lean launch and Blitz preserve Normal progress. Observe whether players find Astro Joe and Augie upgrades, understand escort protection and slam warnings, and can use the two mission-specific field tools. Compare actual spending with Mission economy and Combat Analysis. Check defender motion with and without reduced motion.

## Ordered release work

1. **Select and observe.** Use the [release handoff](../playtest/RELEASE_HANDOFF.md) and [existing five-player kit](../playtest/README.md) on the same revision. All five independent sessions remain pending. Keep anonymous observations private, separate prompted tasks from first impressions and record tasks never reached. Test an extended iPhone Safari session in portrait and landscape, touch, enlarged text, Mix and app interruptions. Record what a live screen reader actually says.
2. **Address observed blockers.** Separate reproducible defects from preferences. Add focused regressions for any required fixes. Measure startup on the target device and network. Earlier measurements recorded 914,097 initial imagery bytes against a 900,000-byte budget and about 7.66 seconds under constrained conditions. Document whether to accept or address the budget gap.
3. **Resolve rights and verify the package.** Start the [rights review](../reports/release-finalization/RIGHTS.md) alongside step 1. Confirm contributor redistribution scope, design and generation terms, dependency notices and the separate decision about public historical materials. Follow the [owner checklist](RELEASE_FINALIZATION.md#owner-checklist). Run [both browser suites and build checks](../README.md#verify), parity, preservation and asset audits on the selected clean revision. Verify the ZIP inventory, SHA-256 and reproducible rebuild. The 1.2 integration audit counted 41 files and excluded 67 school rasters.
4. **Rehearse hosting and rollback.** Test the extracted `site/` under the intended trailing-slash subsection. Check HTTPS, security headers, media types, cache rules, asset retries, audio and local storage. Keep a known-good rollback package. Explain browser-local saves, storage clearing, origin changes and any host access logs. Gameplay needs no account, backend or analytics.
5. **Authorize publication separately.** Match the Labs copy, recording, credits and manifest to the approved package. Confirm the path and handoff to Treydmark Tech. After authorized publication, verify game startup, assets and error monitoring on the live path.

## November 10 verification

The original scope review used an isolated checkout of `d890e97`, Node 24.14.1 and existing locked dependencies. It passed 230 rule tests, strict TypeScript, both builds and 11 targeted Chromium production checks covering opening modes, campaign and reset, storage recovery, keyboard and phone layouts, placement, salvage, pause, credits, guide and audio independence.

The RC.2 output contained 41 files totaling 3,484,262 bytes, including 25 rasters, six atlases and 661,544 audio bytes. It excluded 79 raster files, including 67 school derivatives. Vite emitted compatibility warnings. The review did not repeat the full three-engine suite, network installation, packaging, provenance audit, real-phone sessions, spoken navigation or participant study. These figures describe that revision only.
