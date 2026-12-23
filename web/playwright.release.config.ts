import { defineConfig } from "@playwright/test";
import full, { server } from "./playwright.config";

// Multiple defineConfig arguments concatenate servers. Start only the release preview.
export default defineConfig({
  ...full,
  metadata: { ...full.metadata, expeditionOnly: true },
  testDir: "./tests",
  testMatch: ["browser/**/*.spec.ts", "release/**/*.spec.ts"],
  grepInvert: /@dev-only/,
  outputDir: ".release-verification/test-results",
  ...server(true),
});
