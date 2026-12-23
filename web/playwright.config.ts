import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

// Firefox consults macOS Application Support even with a disposable -profile.
// Create a private home only in workers, never when listing or importing tests.
function firefoxLaunchOptions() {
  if (process.platform !== "darwin" || !process.env.TEST_WORKER_INDEX) return;
  const home = mkdtempSync(join(tmpdir(), "ava-firefox-"));
  process.once("exit", () => {
    try {
      rmSync(home, { recursive: true, force: true });
    } catch (error) {
      // Throwing inside the exit handler can hang Playwright worker shutdown.
      console.warn("Could not remove temporary Firefox home", error);
    }
  });
  // macOS may protect these directories against deletion if Finder APIs create them.
  for (const dir of ["Library/Application Support", "Library/Caches", "Downloads", "Documents"])
    mkdirSync(join(home, dir), { recursive: true, mode: 0o700 });
  return {
    env: {
      HOME: home,
      CFFIXED_USER_HOME: home,
      PATH: process.env.PATH,
      TMPDIR: tmpdir(),
      LANG: process.env.LANG,
    },
  };
}

export function server(release: boolean) {
  const port = Number(process.env.AVA_TEST_PORT ?? (release ? 4181 : 4173));
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("AVA_TEST_PORT must be an integer from 1 to 65535");
  const url = `http://127.0.0.1:${port}`;
  return {
    use: { baseURL: process.env.AVA_TEST_URL || url, trace: "retain-on-failure" as const, screenshot: "only-on-failure" as const },
    webServer: process.env.AVA_TEST_URL ? undefined : {
      command: `npm run ${release ? "preview:release" : "dev"} -- --port ${port} --strictPort`,
      url,
      reuseExistingServer: false,
    },
  };
}

export default defineConfig({
  testDir: "./tests/browser",
  timeout: 45_000,
  expect: { timeout: 15_000 },
  // CI uses software rendering; avoid competing Phaser scenes on the same runner.
  workers: process.env.CI ? 1 : 2,
  fullyParallel: true,
  reporter: process.env.CI ? "line" : "list",
  ...server(false),
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
        // Optional native headless rendering on Apple silicon; CI keeps its
        // standard launch configuration and all viewport/assertion semantics.
        launchOptions: process.env.AVA_TEST_NATIVE_GPU === "1" && process.platform === "darwin"
          ? { args: ["--use-angle=metal"] } : undefined,
      },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"], launchOptions: firefoxLaunchOptions() },
    },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
});
