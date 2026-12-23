import assert from "node:assert/strict";
import { classify, matchesVerification } from "./plan.mjs";

assert.equal(classify(["README.md", "web/docs/help.md", "web/reports/notes.md"]), "docs");
assert.equal(classify(["web/README.md", "web/src/style.css"]), "regression");
for (const path of ["web/art-source/prompts.md", "web/reports/manifest.json", "web/src/campaign/save.ts",
  "web/public/art/tree.webp", ".github/workflows/browser.yml", "web/scripts/release/candidate.json",
  "web/tests/fixtures/test.html", "web/src/music.ts", "unknown"]) {
  assert.equal(classify(["web/src/style.css", path]), "full", path);
}

const full = { name: "Verified PR 10 full base tree", conclusion: "success" };
assert(matchesVerification(full, 10, "base", "tree", "regression"));
assert(matchesVerification(full, 10, "base", "tree", "full"));
assert(!matchesVerification(full, 11, "base", "tree", "full"));
assert(!matchesVerification(full, 10, "updated", "tree", "full"));
assert(!matchesVerification(full, 10, "base", "changed", "full"));
assert(!matchesVerification({ ...full, conclusion: "cancelled" }, 10, "base", "tree", "full"));
assert(!matchesVerification({ ...full, name: "Verified PR 10 regression base tree" }, 10, "base", "tree", "full"));
