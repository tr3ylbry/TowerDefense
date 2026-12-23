// Runs before npm ci. Fail closed to full coverage for unknown inputs.
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trimEnd();
const docs = /^(?:README\.md|web\/(?:README\.md|(?:docs|reports|playtest)\/.+\.md))$/;
const ordinary = /^web\/(?:src\/(?:style\.css|icons\.ts|crew-inspector\.ts|guidance\.ts)|tests\/[^/]+\.test\.ts)$/;

export function classify(files) {
  const changed = files.filter(file => !docs.test(file));
  if (!changed.length) return "docs";
  return changed.every(file => ordinary.test(file)) ? "regression" : "full";
}

// A squash rewrites HEAD. Only reuse a successful PR run that recorded this
// exact merge tree and base, on this workflow and for the merged head.
export function matchesVerification(job, number, before, tree, tier) {
  return job.conclusion === "success" && ["full", tier].some(level =>
    job.name === `Verified PR ${number} ${level} ${before} ${tree}`);
}

function verifiedMerge(before, sha, tree, tier) {
  const api = path => JSON.parse(execFileSync("gh", ["api",
    `repos/${process.env.GITHUB_REPOSITORY}/${path}`], { encoding: "utf8", timeout: 15000 }));
  try {
    const pr = api(`commits/${sha}/pulls`).find(p =>
      p.merged_at && p.merge_commit_sha === sha && p.base.ref === "modernization");
    if (!pr) return false;
    const { workflow_runs } = api(`actions/workflows/browser.yml/runs?event=pull_request&head_sha=${pr.head.sha}&status=success&per_page=5`);
    for (const run of workflow_runs) {
      const { jobs } = api(`actions/runs/${run.id}/jobs?per_page=50`);
      if (jobs.some(job => matchesVerification(job, pr.number, before, tree, tier))) return true;
    }
  } catch (error) {
    console.warn("No verifiable merge evidence. Running the full checks.", error.message);
  }
  return false;
}

function plan() {
  const { GITHUB_EVENT_NAME: event, GITHUB_EVENT_PATH, GITHUB_SHA: sha } = process.env;
  const { before, pull_request: pr } = JSON.parse(readFileSync(GITHUB_EVENT_PATH));
  const tree = git("rev-parse", "HEAD^{tree}");
  const base = pr?.base.sha ?? before;
  let tier = "full";
  if (base && !/^0+$/.test(base)) {
    try {
      const paths = git("diff", "--no-renames", "--name-only", "-z", base, sha).split("\0").filter(Boolean);
      tier = classify(paths);
    } catch {
      console.warn("Unable to compare revisions. Keeping full coverage.");
    }
    if (event === "push" && tier !== "docs") {
      tier = verifiedMerge(base, sha, tree, tier) ? "integration" : tier;
    }
    // Drafts get early cross-browser feedback. Re-evaluate on ready_for_review.
    if (pr?.draft && tier === "full") tier = "regression";
  }
  const lanes = { full: ["campaign", "remaining"], regression: ["regression"], integration: ["integration"], docs: [] };
  const browsers = tier === "integration" ? ["chromium"] : ["chromium", "firefox", "webkit"];
  const matrix = { browser: browsers, lane: lanes[tier], build: ["dev", "release"] };
  console.log("Verification tier", tier, matrix);
  appendFileSync(process.env.GITHUB_OUTPUT, `tier=${tier}\ntree=${tree}\nmatrix=${JSON.stringify(matrix)}\n`);
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${tier} verification\n\n` +
    (tier === "docs" ? "Documentation only. No builds or browsers." :
     `${browsers.join(", ")} · development and Expedition-only · ${lanes[tier].join(", ")}. ` +
     (tier === "full" ? "All scenarios." : "Full campaign runs omitted.")) + "\n");
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) plan();
