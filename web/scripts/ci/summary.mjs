import { appendFileSync, readFileSync } from "node:fs";
const report = JSON.parse(readFileSync(process.argv[2]));
const { expected, unexpected, skipped, flaky, duration } = report.stats;
function results(suite) {
  return [...(suite.suites ?? []).flatMap(results), ...(suite.specs ?? []).flatMap(spec =>
    spec.tests.map(test => ({
      title: spec.title.replace(/[<>|\r\n]/g, " "),
      ms: test.results.reduce((sum, result) => sum + result.duration, 0),
    })))];
}
const slowest = report.suites.flatMap(results).sort((a,b) => b.ms - a.ms).slice(0, 5);
appendFileSync(process.env.GITHUB_STEP_SUMMARY, [
  `### Browser results in ${(duration / 1000).toFixed(1)}s`,
  `${expected} passed · ${unexpected} failed · ${skipped} skipped · ${flaky} flaky`,
  "", "| Seconds | Slowest scenarios |", "| ---: | --- |",
  ...slowest.map(t => `| ${(t.ms / 1000).toFixed(1)} | ${t.title} |`), "",
].join("\n"));
