# Astronauts vs Aliens — browser edition

**Expedition 1.2** is a playable tactical prototype on `modernization`. Trey Bryant maintains this TypeScript, Phaser and Vite continuation of the CSC 335 project by Adrian Bao, Mauricio Herrera, Trey Bryant and Tim Lukau.

[Play](#play) · [Tactical features](docs/EXPEDITION_1_2.md) · [Verification evidence](docs/EXPEDITION_1_2_REPAIR.md) · [Builds and packaging](#builds-and-packaging)

The [Expedition 1.1 report](docs/EXPEDITION_1_1.md) and [RC.2 finalization record](docs/RELEASE_FINALIZATION.md) document the earlier baseline. The current package identifier is [`prototype-1.2`](scripts/release/candidate.json). The [initial public release plan](docs/INITIAL-PUBLIC-RELEASE.md) tracks the original scope, build selection, acceptance checks and remaining work for Treydmark Labs. Publication is pending.

## Run locally

Use Node.js 22.12 or newer. CI runs Node.js 24.

```sh
cd web
npm ci
npm run dev
```

Open the Local URL printed by Vite. No API keys, account, database, or backend service are needed.

## Play

**Standalone** is the default. Choose **Change Destination** to play The Canyon, Sky Bridge or The Nest without affecting campaign progress. Each mission has six lanes, nine columns and four waves. Each breach costs one shield. Finish with at least one shield to win.

Choose **Campaign** to open Mission Control. Select an unlocked mission and begin on **Normal** to earn one star per surviving shield and unlock the next mission. The board records your best result for each mission, up to 18 stars. Replays and losses preserve your best results. Progress is local to the browser. The game saves completed missions only. Resetting progress requires confirmation and leaves other settings intact.

Each campaign mission also offers **No-growers** (no income plants), **Lean launch** (180 starting credits) and **Blitz** (shorter waits after the first wave). First Contact also offers **Hard** with more Sprinters and Tanks. Challenges leave Normal stars and unlocks unchanged. Restart keeps your choice. Reviewing a mission resets the selector to Normal.

| Mission               | Environment | Identity                                        |
| --------------------- | ----------- | ----------------------------------------------- |
| 01 First Contact      | The Canyon  | Original open-terrain mission                   |
| 02 Canyon Escalation  | The Canyon  | Runner sweeps and a plated pincer               |
| 03 Broken Ground      | Sky Bridge  | Original twelve-acid-cell crossing              |
| 04 Bridge Under Siege | Sky Bridge  | Clustered mixed assaults and escorts            |
| 05 Into the Nest      | The Nest    | Original sixteen-acid-cell paired relays        |
| 06 Heart of the Swarm | The Nest    | Heavy anchors, escorts and a three-stage finale |

### Crew and controls

The table lists base prices. Select a card or press its number, then choose an empty tile. **Unit Stats** shows the selected defender’s abilities.

| Key | Defender            | Cost | Browser role                                  |
| --- | ------------------- | ---- | --------------------------------------------- |
| 1   | Astro Joe           | 50   | Steady single-target fire                     |
| 2   | Money Bush          | 60   | 25 credits every 6 seconds                    |
| 3   | Asteroid            | 35   | Durable barrier                               |
| 4   | Moon Zeus           | 125  | Heavy plasma; small splash radius             |
| 5   | Astro Joe X         | 85   | Slower shells; wider splash radius             |
| 6   | Startrell Cluggins  | 75   | Rapid fire and fast projectiles               |
| 7   | Augie                | 100  | Piercing rounds ignore Tank plating           |
| 8   | Money Tree          | 150  | 60 credits every 8 seconds                    |
| 9   | Frontier Flagship   | 250  | Three ammunition types per volley in one lane |

Sky Bridge has 12 restricted acid tiles; The Nest has 16. Their positions match the original Java maps. Defenders cannot be placed there, and aliens cross them normally. A mid-mission destination change explains that it will reset progress; closing the selector resumes the existing mission. Restart keeps the chosen map.

- Starting a mission enters a focused control deck. The Focus switch returns to the full page. In the full build, the art switch compares the Expedition prototype with the original school artwork without changing combat rules.
- Select a deployed Astro Joe or Augie to compare two upgrades. Pick one per deployment. Escape returns focus to the grid. Salvage refunds 40% of the base price only.
- Press **G** on Bridge Under Siege to slow advancing aliens or on Heart of the Swarm to pulse the acid tiles. See [field tool costs, cooldowns and upgrade stats](docs/EXPEDITION_1_2.md).
- At mission end, open **Mission economy** for credits and **Combat Analysis** for damage, finishing blows and income by defender type.
- Tab to the battlefield. Arrow keys move between tiles and Enter or Space deploys. Single-key shortcuts (1–9, G, N, X, P) work with a tile focused. P also works on Resume mission.
- P pauses/resumes the entire simulation. Changing tabs automatically pauses it.
- N or **Call next wave** advances an eligible wave with a three-game-second lead. The button shows its exact reward, approximate time saved, waiting alternative and overlap risk; the first wave keeps its preparation time.
- X selects salvage. Escape clears selection.
- The speed control switches between 1× and 2× while preserving cooldowns and schedules.
- Mix pauses an active mission and resumes it only if Mix caused the pause. FX and Music are separate and off by default, with independent 65% Volume sliders in Mix. Music loads the original 15-second, 128 BPM synth loop only after you enable it and repeats continuously on the sample clock. Interrupted audio offers Resume; canceled playback never restarts itself. Music pauses when the page is hidden and requires an explicit Resume music tap. Reduced motion defaults to the OS preference and can be changed and saved locally.
- The entire battlefield fits narrow screens. **Enlarge field** provides a pannable closer view; **Overview** restores the whole board. Swipe the roster or use Previous and Next defenders to page without changing selection. Keys 1–9 bring the selected card into view.

Tanks have 650 health, move at 0.26 tiles/second, and absorb 80% of ordinary projectile damage. Augie ignores plating; Moon Zeus bypasses 65% of it, Astro Joe X 40%, and the Frontier Flagship 75%. This is per-impact penetration, not a lasting debuff. The wave briefing lists the next group and flags armored arrivals. Standalone Canyon waves start at 7, 29, 56, and 87 game seconds. Bridge’s schedule and every original acid coordinate remain unchanged. Standalone Nest waves 3–4 pair existing enemies across three seeded lanes before shifting to the other three; its briefing and lane warnings describe the actual schedule.

Calling a wave saves `scheduled next start − current game time − 3` seconds and awards `min(40, 2 × floor(seconds saved))` credits once. It becomes available after every current-wave entry has spawned, with at least a whole second to save. All remaining spawns shift by the same amount, preserving lane order and spacing. Living enemies remain on the field. Pause blocks calls and freezes the adjusted schedule; restart/destination changes restore the baseline. Lane warnings derive from actual arrivals within five game seconds, including rescheduled entries.

### Firing lines and income

Fresh shots travel right. A lane containing guns can still have a hostile that has passed all their direct firing lines. The amber marker and contextual advice suggest a legal left-side firing tile or a salvage/breach decision. Farther-right placements remain legal for future arrivals; splash and in-flight shots may still help. This feedback does not change collision or damage.

You start with 230 credits, or 180 in Lean launch. The outpost supplies 30 every five game seconds. Each active Money Bush generates 25 every six game seconds and each Money Tree generates 60 every eight; selling or losing it stops that income immediately. Defeated aliens award additional credits.

## Verify

Run these commands from `web/` after installing dependencies. Full release verification also needs Git history, Python 3 and Pillow. Use a working audio output for browser tests.

```sh
npm run check
npx playwright install chromium firefox webkit
npm run test:e2e -- --workers=1
npm run verify:release
```

| Command | Coverage |
| --- | --- |
| `npm run check` | 262 rule tests, strict TypeScript and the full production build |
| `npm run test:e2e` | 89 full-build scenarios per engine, including Original comparison and animation fixtures |
| `npm run verify:release` | Repeats `check`, builds the Expedition-only site, audits assets and provenance, checks 36 standalone parity runs, 248 poses and 419 Original frames, then runs 73 production scenarios per engine |

[Browser game CI](../.github/workflows/browser.yml) runs both suites in Chromium, Firefox and WebKit for **486 browser checks**. Each engine and build uses two jobs with one worker each. A newer run cancels an earlier one for the same event and Git ref. Pull requests, branch pushes and manual runs are independent.

To test an existing Expedition-only preview, set `AVA_TEST_URL` to its base URL and run `npm run test:release`. Leave the variable unset for the default local servers. The full suite needs development fixtures. Browser emulation covers layout and interaction. Physical Safari and spoken screen-reader checks remain separate.

## Structure

```text
src/game/environments.ts Reusable terrain, environment IDs and geometry
src/game/missions.ts     Six authored missions and stable campaign order
src/game/content.ts      Typed units, seeded spawns and original MAPS compatibility
src/game/validate-content.ts Lightweight content authoring checks
src/campaign/            Progression, result integrity, isolated saves and campaign board
src/game/challenges.ts   Optional campaign variants and First Contact Hard
src/game/upgrades.ts     Per-deployment choices, costs and firing stats
src/game/alien-abilities.ts Escort protection and heavy contact rules
src/game/defender-rig.ts Astro Joe and Augie articulation
src/game/alien-animation.ts Pure simulation-driven six-alien state/frame selection
src/game/simulation.ts   Fixed-step rules and mutable wave timeline; no browser/Phaser
src/game/waves.ts        Early-call reward and short-horizon warning rules
src/game/combat.ts       Shared preserved aim/muzzle/collision geometry
src/game/threats.ts      Pure direct-fire coverage and legal placement advice
src/game/art.ts          Cutout dimensions, foot anchors, and biome palette
src/assets.ts            Pure required map/style asset plans
src/guidance.ts          Contextual coverage, economy, and refund descriptions
src/battlefield.ts       Phaser loading/cache, sprites, health bars, and effects
src/main.ts              Accessible HTML controls and mission lifecycle
src/audio.ts             Opt-in synthesized sound effects
src/music.ts             Deferred, gesture-started ambient music
src/crew-inspector.ts    Nonmodal structured unit stats
public/art/              Optimized school art and Expedition prototype
art-source/              Full-resolution generated originals (excluded from builds)
scripts/prepare-assets.py  Reproducible conversion from the original assets
tests/                   Rule tests and browser interaction tests
```

All spawning, income, movement, attacks, and win/loss checks follow one simulation clock. Rendering reads snapshots; screen coordinates do not determine game rules. Enemy and projectile positions interpolate between 20 Hz rule updates. Attack wind-ups, shot releases, and impacts use the same simulation clock; pausing never leaves a pending shot running. Fire animations restart on actual releases and fit within cooldowns. All six illustrated aliens use offline-baked articulated pose atlases selected from simulation state. Illustrated defenders retain event-driven recoil; Original sprites retain their school animation frames with alpha-union registration inside lane tiles. No animation changes combat outcomes. Critical income/breach tones have separate throttles from gunfire.

The interface has a real HTML keyboard-accessible grid over the Phaser canvas.

## Builds and packaging

| Use | Build | Local preview | Output |
| --- | --- | --- | --- |
| Development and artwork comparison | `npm run build` | `npm run preview` | `dist/` includes historical school art |
| Expedition-only prototype | `npm run build:release` | `npm run preview:release` | `dist-release/` excludes school rasters and the comparison control |

Both builds share gameplay, campaign saves and audio. The Expedition-only build keeps all three standalone maps. It uses replacement projectiles and retains historical credits. Full-resolution art stays outside both builds.

After verifying a clean Git revision, run `npm run package:release` from `web/` to create a deterministic ZIP, file inventory and SHA-256 checksum in `release-artifacts/`. Packaging rejects uncommitted changes and stale builds. The scripts create local artifacts only.

If publication is approved, serve only the ZIP’s `site/` contents. Preserve the relative paths, notices, credits and manifests. Use a trailing slash for a subsection, correct MIME types for JS, CSS, SVG, WebP and WAV, and allow same-origin resources and blob image decoding. Revalidate HTML, build info, manifests and unhashed media. Reserve immutable caching for hashed chunks. A new origin has separate browser-local progress.

For an approved Labs integration, build with `AVA_LABS_RETURN_URL=https://www.treydmarktech.com/labs npm run build:release`. Supply the same environment to the release browser tests. Other destinations fail the build. Only visits with a single `from=labs` query value show **Back to Labs** before play, on pause and at results. The ordinary build omits the link. The configured ZIP has a separate `-labs` suffix. See the [integration contract](docs/REPOSITORY_CONSOLIDATION.md).

### Release decisions and references

- Review the [owner checklist](docs/RELEASE_FINALIZATION.md#owner-checklist), [rights assessment](reports/release-finalization/RIGHTS.md) and [asset credits](ASSET_CREDITS.md) before distribution. Contributor permissions, generated artwork terms and Treydmark hosting approval remain open.
- Use the [existing playtest kit](playtest/README.md) and [device and accessibility handoff](playtest/RELEASE_HANDOFF.md) for independent sessions, physical iPhone testing and spoken navigation.
- See [animation architecture](docs/ANIMATION_ARCHITECTURE.md), [campaign saves](docs/CAMPAIGN_ARCHITECTURE.md) and [1.1 performance measurements](reports/expedition-1.1/performance/README.md) for background.

## Original version and content

The original Java source, assets, generated documentation, and school presentation remain unchanged in the repository. The original commit is preserved by the annotated `school-project-2019` tag and the `master` comparison branch. Browser work belongs to `modernization`.

All original defenders, alien types, and maps are playable. This is a browser adaptation: the existing nine-column browser field remains, statistics and wave schedules are balanced for its simulation clock, splash damage is explicit, and the Frontier Flagship retains its original three ammunition types. It does not reproduce the Java timer/collision bugs or claim exact numerical parity. The original Double Cost mode, drag-and-drop interaction, menu art, and recorded music have not been ported. See [asset credits](ASSET_CREDITS.md) before publishing reused artwork.

To rebuild the school comparison art, run the following from the repository root with Python and Pillow.

```sh
python3 -m venv /tmp/ava-art-tools
/tmp/ava-art-tools/bin/pip install Pillow==12.2.0
/tmp/ava-art-tools/bin/python web/scripts/prepare-assets.py
```

The generated files are checked in, so only the offline art and release checks need Python. The conversion script keeps the original source files intact.
