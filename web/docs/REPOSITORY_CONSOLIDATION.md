# One game source

[astronauts-vs-aliens](https://github.com/tr3ylbry/astronauts-vs-aliens) owns the game, tests, art, packaging and release evidence. Use a feature branch from `modernization`, review the diff and require the full [browser workflow](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/workflows/browser.yml) before merging. Labs owns portfolio copy, case studies and approved play links. The studio owns hosting and public navigation. No publishing is authorized by this change.

## History and patch decisions

GitHub renamed TowerDefense in place. Repository ID 270844089, public visibility, the six open issues, default branch and all 14 pre-integration branch tips were retained. `master` and the annotated `school-project-2019` tag still resolve to `d5ba2c76aa7cf287b4b89b10ff35cc15a24d09fb`. Existing checkouts should set origin to `https://github.com/tr3ylbry/astronauts-vs-aliens.git`.

The integration starts at `07bca679536728df319f2283a0380efafddce12a` after [PR #8](https://github.com/tr3ylbry/astronauts-vs-aliens/pull/8). The separate Expedition source at `141ea3972f04ddc2453545e72ee144b6c83dc7d3` diverged at [RC.2](https://github.com/tr3ylbry/astronauts-vs-aliens/tree/d890e976c6c3d74e057c2e8a377aad8ef4f7f586). Its 12 commits touched ten files. Five also changed here. We applied focused patches and resolved the overlaps manually.

| Source changes | Decision |
| --- | --- |
| 5449a21, f956dae, f352f89, bbfbe0e | Port paging, range announcements, supply spacing and focused shortcuts. Keep 1.2 grid focus, terrain commands and upgrade dismissal. Paging leaves specialization choices intact. |
| 409c28d, d2a2f2d | Adapt the return link and zoom wrapping. Drop the fixed host-relative route and RC.3/4 identities. The existing archive smoke check already reads the configured version. |
| d1790cf, 334a18c, 3e87f31, 141ea39 | Retain field actions, phone detail space, font allowances and focused desktop fit. Keep the newer Salvage sizing. Sample both audio boundaries and wait for real wave timing. |
| 19ce80c, bb330a7 | Port compact shortcut tests to both configurations. Keep the canonical version-driven badge. |

No private source tree, deployment configuration or media was imported wholesale. Dated source and recovery tags preserve the separate RC.4 export. Offline rebuilding reproduced its ZIP and verified all 42 served files including the host configuration. No ongoing game work belongs in that repository.

## Distribution contract

The browser package is `1.2.0-prototype`. [candidate.json](../scripts/release/candidate.json) drives the visible edition and `prototype-1.2` distribution ID. Full builds retain Original comparison. Expedition-only builds use the same simulation and exclude school rasters. Keep earlier release evidence at its own revision.

Follow the [build guide](../README.md#builds-and-packaging) on a clean, immutable revision. Check the commit, web tree, relative base and optional return URL in `build-info.json`, then verify the inventory, ZIP hash and extracted `site/` under a trailing-slash subpath. Release tests require a free preview port or explicit `AVA_TEST_URL`. Supply the same return configuration for builds and tests.

Labs review at `c8890bbc4c280459955da5dfc9c1f003b838d2d0` pins RC.2. Keep that pin until a separately approved package, checksum and rollback point exist. An opted-in build accepts `?from=labs` to show the canonical HTTPS return link outside active play. Never infer a return destination from the game host or a visitor URL. Keep the studio navigation and sitemap independent.

## Verification and remaining work

Local checks passed 267 rule tests, strict TypeScript, both builds, 36 parity comparisons, four animation tooling tests, 248 illustrated poses and 419 historical frames. The release audit found 41 files and excluded all 67 historical school rasters. Thirty targeted Chromium/WebKit regressions passed, plus ten configured release checks covering paging, upgrades, return navigation and field keys. The complete matrix includes 95 full and 81 Expedition-only checks per engine. Use the PR checks for the exact revision and outcome.

Visual review covered 1280×800, 768×1024, 390×844, 667×375, reduced motion, combat frames and enlarged text. At 320 px with 150% zoom, the first pager layout covered supply text. The pager now wraps as a unit and a regression checks the heading and button bounds. All 32 focused layout and interaction checks passed after the wrap change. Landscape keeps six lanes visible together and scrolls to the crew. These are browser viewports, not device observations.

[Run 71](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51290817675) caught card text overflow in Firefox and WebKit. The phone roster now retains the original 124 px slots and pages horizontally. Keyboard selection measures the card after the details update. The comparison test verifies the selected index on every key in both art modes and the geometry test also covers 320 px. The corrected interaction suite passed 52 local checks over two Chromium and WebKit passes.

The [675 deterministic runs](../reports/expedition-1.2/research/tactical-balance.json) reproduced 479 wins, 196 losses, 2,424 upgrades and 603 field activations. Every mission variant had a winning policy. Piercing and mixed each won 225/225, cheap-once won 29/225. Strong defenses can bypass boss attacks, so retain the dedicated encounter tests. This suggests a balance question for human testing. Normal rules and saves are unchanged.

Before publication, complete the [owner checklist](RELEASE_FINALIZATION.md#owner-checklist), first-time playtests, physical phone and spoken screen-reader checks. Approve the exact game scope, media, rights, host and navigation separately.
