import assert from "node:assert/strict";
import { classify } from "./plan.mjs";

assert.equal(classify(["README.md", "web/docs/help.md", "web/reports/notes.md"]), "docs");
assert.equal(classify(["web/README.md", "web/src/style.css"]), "regression");
for (const path of ["web/art-source/prompts.md", "web/reports/manifest.json", "web/src/campaign/save.ts",
  "web/public/art/tree.webp", ".github/workflows/browser.yml", "web/scripts/release/candidate.json",
  "web/tests/fixtures/test.html", "web/src/music.ts", "unknown"]) {
  assert.equal(classify(["web/src/style.css", path]), "full", path);
}
