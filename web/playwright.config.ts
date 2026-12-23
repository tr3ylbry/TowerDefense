import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  timeout: 45_000,
  expect: { timeout: 15_000 },
  // CI uses software rendering; avoid competing Phaser scenes on the same runner.
  workers: process.env.CI ? 1 : 2,
  fullyParallel: true,
  reporter: process.env.CI ? "line" : "list",
  use: { baseURL: process.env.AVA_TEST_URL ?? "http://127.0.0.1:4173", trace: "retain-on-failure" },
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
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: process.env.AVA_TEST_URL ? undefined : {
    command: "npm run dev -- --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
  },
});
