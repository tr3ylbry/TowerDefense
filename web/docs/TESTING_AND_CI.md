# Testing and CI

Start in `web/` with Node 22.12 or later (CI uses 24) and `npm ci`. Local checks are opt-in. No hooks run when editing or committing. The original Java project has its own historical instructions.

## Choose the smallest check that answers your question

| Tier | Command | Scope |
| --- | --- | --- |
| Edit | `npm test` | Vitest rules, simulations and saves without a browser |
| Quick | `npm run check:quick` | All rules, strict TypeScript, comparison build and Chromium smoke tests |
| Regression | `npm run test:regression` | Development regression and smoke scenarios on all three engines |
| Complete | `npm run verify:full` | Both builds, asset, provenance, parity and preservation checks and both complete browser suites |

Install just Chromium for quick checks with `npx playwright install chromium`. For full verification use `npx playwright install chromium firefox webkit`, working audio output, a clean checkout with full Git history and Python 3 with Pillow on PATH. Make sure `AVA_TEST_URL` is unset when testing both builds. Run these commands individually as needed.

```sh
npm run test:watch
npm test -- tests/campaign.test.ts -t 'completes the whole chapter'
npm run typecheck
npm run check
npm run test:smoke
npm run test:e2e -- crew-paging.spec.ts --project=webkit
npm run test:e2e -- --project=chromium -g 'keyboard crew selection'
npm run test:e2e -- --grep @combat --project=firefox
npm run test:campaign -- --project=chromium
npm run verify:builds
npm run test:release -- --grep '@smoke|@regression'
npm run verify:release
npm run test:e2e -- --list
npm run test:release -- --list
```

`check` skips browsers. Watch mode only runs rules. `test:release` serves the existing `dist-release/`, so build first. `verify:release` runs shared checks then all production scenarios. For a candidate run the complete tier at the exact intended revision, then `npm run package:release` and verify the extracted archive following the [browser guide](../README.md). Dispatch **Browser game** manually on that ref for full hosted evidence. Standard CI checks the ordinary distribution. For the configured Labs variant set the same approved `AVA_LABS_RETURN_URL` during builds and tests. Packaging never publishes.

## Local browser troubleshooting

- The comparison suite needs Vite development fixtures. Release tests use the audited Expedition-only preview. Playwright starts and stops its own loopback server and refuses a busy port. Override 4173 or 4181 with e.g. `AVA_TEST_PORT=48719 npm run test:smoke`. Use `AVA_TEST_URL` only to explicitly supply a matching external server for one suite. Run suites sequentially to avoid collisions.
- Use `--workers=1` when rendering competes for resources. Apple silicon can opt into Metal with `AVA_TEST_NATIVE_GPU=1`.
- On macOS, Playwright Firefox uses a temporary home for each worker. The normal profile can be inaccessible even when Playwright passes a fresh profile directory. Changing only `TMPDIR` or `HOME` did not resolve “Could not find profile folder” on the test Mac. The Firefox subprocess also gets `CFFIXED_USER_HOME` pointing to the same isolated directory. Precreating the standard subdirectories avoids macOS adding delete restrictions. No access to personal profiles or changes to system settings are required.
- Verify Firefox with `npm run test:regression -- --project=firefox`. After building the distribution, run `npm run test:release -- --project=firefox --grep '@smoke|@regression'`. Check for cleanup warnings as well as test failures. The configuration applies to Playwright Test, not historical standalone launch probes.
- For audio failures check the output device and autoplay state. Keep real time for loop boundaries, interruption, cooldowns and paused economy. Browser emulation does not validate physical Safari or spoken output.
- Run `npm run test:e2e -- --project=chromium --grep @smoke --reporter=html`, then `npx playwright show-report`. Open a retained failure with `npx playwright show-trace path/to/trace.zip`. Local failures go in `test-results/` or `.release-verification/test-results/`. Keep generated output out of Git.

## Selection and campaign coverage

Add scenarios under `tests/browser/` (shared by default) or `tests/release/` (production only). Untagged tests automatically run in the complete tier. Use `@dev-only` for historical comparison and Vite fixtures. Never exclude by title. `@smoke` is for short essential interactions including recovery. `@regression` adds representative gameplay, mobile and desktop controls, audio, saved progress and real defeat. `@distribution` marks the production integration subset. `@combat` selects extended battles for local investigation. Use `@journey` for complete campaign playthroughs. Keep the short sets small. Check both discovery lists after changing tags.

Vitest exercises the entire unlock chain deterministically. Regression browser tests use validated progress fixtures, check navigation and recovery and play a real loss. Full runs additionally play all six missions from scratch, earn three stars each, inspect results, advance, reload and lose a replay. Each mission buys two income units and 18 defenders at 1× before switching to 2×. Accelerating purchases makes success depend on driver latency. No clock injection or production shortcuts are needed.

## GitHub Actions

[Browser game](../../.github/workflows/browser.yml) runs for PRs into and pushes to `modernization`. A new update supersedes the same PR or push ref. Manual runs have independent groups. No schedule runs while idle. The historical tactical check targets only its old feature branch or a manual request.

- [Change classification](../scripts/ci/plan.mjs) inspects the actual base-to-checkout diff including both sides of renames. Allowlisted Markdown gets a patch check. Runtime manifests, unknown files and mixed high-risk changes default to full. Draft PRs use regression for early feedback. Marking ready re-evaluates risk. Selected UI and rule-test edits use regression even when ready. Changes to campaign, audio, simulation, build tooling, browser tests or the workflow require full verification when ready.
- Shared preparation installs locked npm packages, runs rules and TypeScript once, builds twice and verifies assets, source, animation and parity. Full preparation also exercises packaging. Browser jobs start only after success. They use fresh checkouts and npm download caching, one worker and a virtual PulseAudio sink. Development runs Vite. Production downloads the exact artifact ID from preparation and checks the embedded SHA. All three engines use the same digest-pinned Playwright image with preinstalled browsers and system libraries. Only virtual audio needs extra Ubuntu packages. No local Docker installation is required.
- Regression runs smoke plus regression on both builds in Chromium, Firefox and WebKit. Full runs pair the expensive campaign with the short subset and send its exact complement to a second job per engine and build. Read job summaries for counts and five slowest cases. Download JSON timings and release evidence for 14 days or failure traces and screenshots for seven. Installation failures have separate steps. There are no automatic test retries.
- A successful PR records its number, tier, base and Git tree in a final job name. The push must match the merged PR, head workflow, previous base, tested tree and sufficient tier before it can use integration verification. It still rebuilds and audits the actual squash revision and exercises both builds in Chromium. Missing evidence, concurrent changes or direct pushes use normal change-based coverage. Never reuse a PR package as a release from another SHA.

## Measurement notes

At baseline `b152f44`, the unfiltered lists contained 95 development and 81 distribution cases per engine. After replacing title exclusions, sorted scenario identities matched both lists. For a snapshot of the split, run the two list commands with `--project=chromium` and the desired `--grep` from the workflow. At introduction, quick ran eight cases, regression ran 37 + 38 per engine, full ran 38 + 57 development and 39 + 42 release per engine, and verified merges ran 8 + 13 Chromium cases.

The Mac quick check took 20.9, 21.3 and 22.6 seconds with installed dependencies and fresh servers (rule portion 1.54–1.65 seconds). The preceding seven-case check took 20.2 seconds. These are warm-install samples. A single-worker Chromium regression took 2.9 minutes. Two WebKit passes over six previously sensitive cases took 53.7 seconds together.

The table uses GitHub timestamps. Elapsed includes queue and rerun gaps. Runner time sums job seconds across attempts, counting carried-forward jobs only once. These are occupancy estimates, not billing records.

| Earlier run | Outcome | Elapsed minutes | Runner minutes |
| --- | --- | ---: | ---: |
| [51301822990](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51301822990) | Push, three attempts | 104.1 | 324.2 |
| [51296432095](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51296432095) | PR, first pass | 27.4 | 209.3 |
| [51290817675](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51290817675) | Cancelled | 30.0 | 225.6 |
| [51290159502](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51290159502) | Cancelled | 3.9 | 44.8 |
| [51279190720](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51279190720) | Push, two attempts | 48.5 | 228.3 |

The clean PR spent 11,816 job-seconds on browser scenarios, 260 installing browsers and libraries, 60 on audio setup, 35 on npm installs, 83 on repeated rule/type/build checks, 10 on release builds and seven uploading evidence. First job start lag was 21 seconds. The slowest job lasted 26m52s. The later push spent 104.4 runner-minutes in unsuccessful jobs including a WebKit install stall and a Chromium timeout. Late deployment now budgets the 30-second credit wait separately from UI interactions. Paused economy and real loop checks retain elapsed-time assertions.

Approximate mean seconds between consecutive single-worker test headers in that push's successful jobs include fixture and rendering overhead. The heaviest cases explain why equal counts were misleading.

| Scenario | Seconds |
| --- | ---: |
| Full campaign plus lost replay | 765 |
| Hard win, loss and Normal isolation | 115 |
| Nest mixed deployment / release Normal | 94 / 92 |
| Bridge mixed deployment / release Normal | 86 / 85 |
| Nest boss warning and acid | 72 |
| Canyon release Hard / development / release Normal | 69 / 69 / 66 |
| Live illustrated roster combat | 68 |
| Sprinter combat / mission receipts | 40 / 40 |
| Dialog layout | 36 |
| Two real music boundaries | 34 |
| Campaign reset | 33 |
| Live breach and replay | 30 |
| Phone navigation / desktop wave controls / landscape wave controls | 28 / 28 / 28 |

The [first regression run](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51394659931) passed 225 cases in 8m25s, including 64 seconds of preparation. Total job occupancy was 2,098 seconds (35.0 minutes). The slowest browser job took 6m54s. Browser installation still varied from 23 to 190 seconds. The three production artifact downloads took five seconds combined. Compared with the earlier complete PR, this smaller tier saved 174.3 runner-minutes. It does not measure a speedup of the same 528 cases. Check the [implementation PR](https://github.com/tr3ylbry/astronauts-vs-aliens/pull/10) for the full run on the reviewed revision.

### Browser installation findings

Across 48 distinct browser setup attempts on Ubuntu 26.04 in [the earlier PR](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51296432095), [its merge](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51301822990), [regression](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51394659931), [full verification](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51396657024) and [integration](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51407034031), two WebKit setups timed out fetching Ubuntu packages. Neither reached the browser download. The 46 completed browser and FFmpeg downloads took 2.5–8.7 seconds each, measured from first download to last completion in the logs.

- [Slow Firefox setup](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51394659931/job/158798865238) spent 172 seconds fetching 54.7 MB of packages. The browser and FFmpeg took 2.7 seconds.
- [WebKit setup](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51396657024/job/158805551683) stalled fetching part of a 140 MB package set. The same package set took three seconds on a fresh runner. Browser caching would miss this delay.

### Hosted browser setup comparison

Fresh GitHub x64 runners ran the same three scenarios for keyboard play, FX/music recovery and two real music loop boundaries. Setup seconds run from job start to test start, including checkout, npm, any container initialization and virtual audio. Job seconds include the tests and teardown. Samples came from [Ubuntu 26.04](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51414833626), [Playwright 1.64.1 Noble](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51415107531) and [the corrected Firefox container](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51415401900).

| Engine | Host setup / job (s) | Container setup / job (s) |
| --- | --- | --- |
| Chromium | 44 / 106 | 46 / 103 |
| Firefox | 49 / 95 | 41 / 86 |
| WebKit | 72 / 132, 61 / 113, [library timeout](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51414833626/job/158868083294) / 507 | 45 / 103, 59 / 111, 49 / 101 |

The first container trials failed before testing because PulseAudio could not use the mounted home. A private audio directory fixed WebKit and Chromium. Firefox also needed the private home during browser launch. The table uses the corrected container runs. All jobs that reached the three scenarios with corrected setup passed.

WebKit had the strongest evidence for switching, with a variable 140 MB system package install. The first integrated trial used containers for WebKit only. All four WebKit setups took 41–58 seconds, while [one native Chromium job](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51416717494/job/158875120827) spent 157 seconds downloading 39.7 MB for audio. In the next trial [native Firefox](https://github.com/tr3ylbry/astronauts-vs-aliens/actions/runs/51423146678/job/158897205737) timed out after six minutes fetching libraries. Slow transfers can keep a connection active without hitting an idle timeout.

Use the pinned image across all three engines to remove those large per-job Ubuntu downloads and keep one setup path. It still needs registry access, package indexes and about 2.2 MB of audio packages. This reduces exposure to slow mirrors. The small sample does not establish a long-term failure rate or a consistent speedup for every browser.

When updating Playwright, update the image tag and digest in `browser.yml` together. CI compares the image driver version to the installed package before running tests. Exercise both builds and the audio scenarios after updates. Ubuntu package downloads allow two retries with a 20-second idle timeout. Step limits bound slow transfers. Test retries remain off. Check the failed step before rerunning an affected infrastructure job.
