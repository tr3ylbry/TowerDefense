import { defineConfig, devices } from "@playwright/test";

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
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
});
