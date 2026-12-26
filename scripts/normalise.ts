// Turns a Playwright JSON report into the runner's result shape.
import { scrub } from "../src/core/scrub.ts";

export interface SpecResult {
  spec: string;
  case_id: string | null;
  status: "passed" | "failed" | "skipped" | "timed_out";
  duration_ms: number;
  error_first_line: string | null;
  trace_path: string | null;
  /** The case step ("Step N: ...") that failed; only present for a failed run that names one. */
  failing_step?: number;
  /** Set only by the runner when the specs could not even be loaded (a syntax or type error). */
  failure_kind?: "compile_error";
}

interface PwStep {
  title: string;
  error?: unknown;
  steps?: PwStep[];
}
interface PwResult {
  steps?: PwStep[];
  status: string;
  duration: number;
  error?: { message?: string };
  errors?: Array<{ message?: string }>;
  attachments?: Array<{ name: string; path?: string }>;
}
interface PwTest {
  results: PwResult[];
  status?: string;
}
interface PwSpec {
  title: string;
  file: string;
  tests: PwTest[];
}
interface PwSuite {
  title?: string;
  file?: string;
  specs?: PwSpec[];
  suites?: PwSuite[];
}

// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;]*m/g;
const CASE_ID = /\bTC-[A-Z0-9]+-\d+-\d+\b/;

export function firstLine(message: string | undefined, env: NodeJS.ProcessEnv = process.env): string | null {
  if (!message) return null;
  const line = message
    .replace(ANSI, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length > 0);
  return line ? scrub(line, env).slice(0, 300) : null;
}

/** The number of the first `test.step("Step N: ...")` that failed, or null. */
export function failingStep(steps: PwStep[] | undefined): number | null {
  for (const s of steps ?? []) {
    if (s.error) {
      const m = /^Step (\d+):/.exec(s.title);
      if (m) return Number(m[1]);
    }
    const inner = failingStep(s.steps);
    if (inner !== null) return inner;
  }
  return null;
}

function* walk(s: PwSuite): Generator<PwSpec> {
  for (const sp of s.specs ?? []) yield sp;
  for (const c of s.suites ?? []) yield* walk(c);
}

export function normalise(report: { suites?: PwSuite[] }, env: NodeJS.ProcessEnv = process.env): SpecResult[] {
  const out: SpecResult[] = [];
  for (const top of report.suites ?? []) {
    for (const sp of walk(top)) {
      for (const t of sp.tests) {
        const last = t.results[t.results.length - 1];
        const raw = last?.status ?? "skipped";
        const status: SpecResult["status"] =
          raw === "passed" ? "passed" : raw === "skipped" ? "skipped" : raw === "timedOut" ? "timed_out" : "failed";
        const message = last?.error?.message ?? last?.errors?.[0]?.message;
        const trace = status === "passed" || status === "skipped" ? undefined : last?.attachments?.find((a) => a.name === "trace")?.path;
        const step = status === "passed" || status === "skipped" ? null : failingStep(last?.steps);
        out.push({
          spec: sp.file.replace(/\\/g, "/"),
          case_id: CASE_ID.exec(sp.title)?.[0] ?? null,
          status,
          duration_ms: Math.round(t.results.reduce((n, r) => n + r.duration, 0)),
          error_first_line: status === "passed" ? null : firstLine(message, env),
          trace_path: trace ? trace.replace(/\\/g, "/") : null,
          ...(step !== null ? { failing_step: step } : {}),
        });
      }
    }
  }
  return out;
}
