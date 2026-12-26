// Tells QuorumQA how a CI run went. Runs at the end of the workflow, whatever happened before.
//   npm run ci-report                      reads test-results/run-result.json (written by run-spec)
//   npm run ci-report -- --file=<path>     reads another file (tests)
//
// This repository is public, so the report is a small, fixed shape and nothing else: for each spec the
// spec path, the case id, the status, the duration, the first error line, the failing step number and
// the failure kind, plus the commit, the pull request number, the workflow run address and the attempt.
// It never sends a trace, a screenshot, an HTML report, a page body, or anything about the MediBook host.
// It never fails the job: a report that cannot be sent is a message, not a red run.
//
// QuorumQA runs on a free service that sleeps when idle, so a report is tried up to 4 times, with pauses
// of 15 s, 30 s and 60 s, but only for a failure that can pass: a network error or timeout, 429, 502 or
// 503. A 400, 401, 403 or 413 is final (a retry cannot change it), and so is any other answer.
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

export const MAX_ATTEMPTS = 4;
export const DEFAULT_PAUSES_MS = [15_000, 30_000, 60_000];
const RETRY_STATUSES = new Set([429, 502, 503]);

/** The pauses between attempts. CI_REPORT_PAUSES_MS ("0,0,0") lets a test skip the waiting; anything else is ignored. */
export function pausesFrom(env: NodeJS.ProcessEnv = process.env): number[] {
  const raw = (env.CI_REPORT_PAUSES_MS ?? "").trim();
  if (!/^\d{1,5}(,\d{1,5}){0,2}$/.test(raw)) return DEFAULT_PAUSES_MS;
  return raw.split(",").map((n) => Math.min(Number(n), 60_000));
}

export interface SendOptions {
  /** One POST; resolves with the HTTP status, rejects on a network error or timeout. */
  post: (body: string) => Promise<number>;
  pausesMs?: number[];
  /** Waits between attempts (a test passes a spy so it does not wait). */
  pause?: (ms: number) => Promise<void>;
  log?: (line: string) => void;
}

/** Send the report, retrying only what can pass. Resolves true when QuorumQA accepted it. Never throws. */
export async function sendWithRetry(report: Report, opts: SendOptions): Promise<boolean> {
  const pauses = opts.pausesMs ?? DEFAULT_PAUSES_MS;
  // eslint-disable-next-line no-restricted-syntax -- the pause between report attempts, not a wait in a test
  const pause = opts.pause ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const log = opts.log ?? ((line: string) => console.log(line));
  const body = JSON.stringify(report);
  for (let n = 1; n <= MAX_ATTEMPTS; n++) {
    let status: number | null = null; // null: no answer (network error or timeout)
    try {
      status = await opts.post(body);
    } catch {
      status = null;
    }
    if (status !== null && status >= 200 && status < 300) {
      log(`ci-report: report attempt ${n} of ${MAX_ATTEMPTS}: sent`);
      return true;
    }
    const canRetry = status === null || RETRY_STATUSES.has(status);
    if (!canRetry || n === MAX_ATTEMPTS) {
      log(`ci-report: report attempt ${n} of ${MAX_ATTEMPTS}: gave up`);
      return false;
    }
    log(`ci-report: report attempt ${n} of ${MAX_ATTEMPTS}: will retry`);
    await pause(pauses[Math.min(n - 1, pauses.length - 1)] ?? 0);
  }
  return false;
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
  await sendWithRetry(report, {
    pausesMs: pausesFrom(),
    post: async (body) => {
      const res = await fetch(`${base}/scripts/ci-results`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-ci-key": key },
        body,
        signal: AbortSignal.timeout(20_000),
      });
      return res.status;
    },
  });
}

// Run only when started as a command, not when a test imports the functions.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // No process.exit(): leaving while a connection is still closing crashes Node on Windows. The exit
  // code is always 0; the process ends by itself once the last socket is closed.
  process.exitCode = 0;
  main().catch(() => {
    console.log("ci-report: the report failed; the job is not marked failed because of it.");
  });
}
