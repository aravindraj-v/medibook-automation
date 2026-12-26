// Tells QuorumQA how a CI run went. Runs at the end of the workflow, whatever happened before.
//   npm run ci-report                      reads test-results/run-result.json (written by run-spec)
//   npm run ci-report -- --file=<path>     reads another file (tests)
//
// This repository is public, so the report is a small, fixed shape and nothing else: for each spec the
// spec path, the case id, the status, the duration, the first error line, the failing step number and
// the failure kind, plus the commit, the pull request number, the workflow run address and the attempt.
// It never sends a trace, a screenshot, an HTML report, a page body, or anything about the MediBook host.
// It never fails the job: a report that cannot be sent is a message, not a red run.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { scrub } from "../src/core/scrub.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export interface ReportResult {
  spec: string;
  case_id: string | null;
  status: "passed" | "failed" | "skipped" | "timed_out";
  duration_ms: number;
  error_first_line: string | null;
  failing_step: number | null;
  failure_kind: "compile_error" | null;
}

export interface Report {
  commit_sha: string | null;
  pr_number: number | null;
  workflow_url: string | null;
  attempt: number;
  results: ReportResult[];
}

const STATUSES = new Set(["passed", "failed", "skipped", "timed_out"]);

/** Text that is safe on a public page: secrets, tokens, e-mail addresses and every URL removed. */
export function publicText(text: string, env: NodeJS.ProcessEnv = process.env): string {
  return scrub(text, env)
    .replace(/https?:\/\/\S+/gi, "[url]")
    .replace(/\b(?:gh[pousr]|github_pat)_[A-Za-z0-9_]{10,}/g, "[redacted]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]")
    .replace(/\b[A-Za-z0-9_-]{40,}\b/g, "[redacted]");
}

/** The address of this workflow run on github.com, built from the variables GitHub sets. */
export function workflowUrl(env: NodeJS.ProcessEnv = process.env): string | null {
  const repo = env.GITHUB_REPOSITORY ?? "";
  const run = env.GITHUB_RUN_ID ?? "";
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !/^\d+$/.test(run)) return null;
  return `https://github.com/${repo}/actions/runs/${run}`;
}

export function buildReport(raw: unknown, env: NodeJS.ProcessEnv = process.env): Report {
  if (!Array.isArray(raw)) throw new Error("the result file is not a list");
  const results: ReportResult[] = [];
  for (const item of raw.slice(0, 500)) {
    if (typeof item !== "object" || item === null) continue;
    const r = item as Record<string, unknown>;
    const status = typeof r.status === "string" && STATUSES.has(r.status) ? (r.status as ReportResult["status"]) : "failed";
    const caseId = typeof r.case_id === "string" && /^TC-[A-Z0-9]+-\d+-\d+$/.test(r.case_id) ? r.case_id : null;
    const line = typeof r.error_first_line === "string" && status !== "passed" ? publicText(r.error_first_line, env).slice(0, 300) : null;
    results.push({
      spec: typeof r.spec === "string" ? publicText(r.spec, env).slice(0, 200) : "",
      case_id: caseId,
      status,
      duration_ms: typeof r.duration_ms === "number" && r.duration_ms >= 0 ? Math.min(Math.round(r.duration_ms), 3_600_000) : 0,
      error_first_line: line,
      failing_step: typeof r.failing_step === "number" && Number.isInteger(r.failing_step) && r.failing_step >= 0 ? r.failing_step : null,
      failure_kind: r.failure_kind === "compile_error" && status !== "passed" ? "compile_error" : null,
    });
  }
  const sha = (env.PR_HEAD_SHA ?? env.GITHUB_SHA ?? "").trim();
  const pr = Number(env.PR_NUMBER ?? "");
  const attempt = Number(env.GITHUB_RUN_ATTEMPT ?? "1");
  return {
    commit_sha: /^[0-9a-f]{40}$/i.test(sha) ? sha.toLowerCase() : null,
    pr_number: Number.isInteger(pr) && pr > 0 ? pr : null,
    workflow_url: workflowUrl(env),
    attempt: Number.isInteger(attempt) && attempt > 0 && attempt < 1000 ? attempt : 1,
    results,
  };
}

async function main(): Promise<void> {
  const fileArg = process.argv.slice(2).find((a) => a.startsWith("--file="));
  const file = fileArg ? resolve(fileArg.slice("--file=".length)) : join(root, "test-results", "run-result.json");
  const base = (process.env.QUORUMQA_API_URL ?? "").trim().replace(/\/+$/, "");
  const key = (process.env.QUORUMQA_API_KEY ?? "").trim();
  if (!base || !key) {
    console.log("ci-report: QUORUMQA_API_URL or QUORUMQA_API_KEY is not set; nothing was reported.");
    return;
  }
  let report: Report;
  try {
    report = buildReport(JSON.parse(readFileSync(file, "utf8")));
  } catch {
    console.log("ci-report: there is no result file from the run; nothing was reported.");
    return;
  }
  if (report.results.length === 0) {
    console.log("ci-report: the run produced no results; nothing was reported.");
    return;
  }
  try {
    const res = await fetch(`${base}/scripts/ci-results`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-ci-key": key },
      body: JSON.stringify(report),
      signal: AbortSignal.timeout(20_000),
    });
    console.log(`ci-report: ${report.results.length} result(s) sent; QuorumQA answered ${res.status}.`);
  } catch {
    console.log("ci-report: QuorumQA could not be reached; the results were not sent.");
  }
}

// Run only when started as a command, not when a test imports the functions.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(
    () => process.exit(0),
    () => {
      console.log("ci-report: the report failed; the job is not marked failed because of it.");
      process.exit(0);
    },
  );
}
