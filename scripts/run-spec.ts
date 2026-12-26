// Runs one spec file or a folder of specs against the MediBook named by MEDIBOOK_BASE_URL.
//   npm run run-spec -- specs/tc-mb-22-01.spec.ts
//   npm run run-spec -- specs
// Prints a JSON array of { spec, case_id, status, duration_ms, error_first_line, trace_path } and writes the same
// to test-results/run-result.json. Passwords and tokens are scrubbed from everything printed or written.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { ConfigError, isExpectedHost, loadConfig } from "../src/core/config.ts";
import { scrub } from "../src/core/scrub.ts";
import { decideHost, isCi, safeGrep, safeSpecPath } from "./ci-mode.ts";
import { normalise } from "./normalise.ts";
import type { SpecResult } from "./normalise.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function fail(message: string, code = 2): never {
  console.error(scrub(message));
  process.exit(code);
}

export const ASSUME_YES_VARIABLE = "QUORUMQA_RUNNER_ASSUME_YES";
export const ASSUME_YES_VALUE = "approved";

function specFiles(target: string): string[] {
  const abs = resolve(root, target);
  let st;
  try {
    st = statSync(abs);
  } catch {
    return [];
  }
  if (st.isFile()) return [abs];
  const out: string[] = [];
  for (const name of readdirSync(abs)) {
    const p = join(abs, name);
    if (statSync(p).isDirectory()) out.push(...specFiles(relative(root, p)));
    else if (p.endsWith(".spec.ts")) out.push(p);
  }
  return out;
}

/** Counts the cases by reading the files; nothing is started to count. */
function countCases(files: string[]): number {
  let n = 0;
  for (const f of files) n += (readFileSync(f, "utf8").match(/^\s*test(?:\.only)?\s*\(\s*["'`]/gm) ?? []).length;
  return n;
}

/** Asks on the terminal. Only an explicit "yes" returns true; empty input, "no" and end of input refuse. */
function confirm(question: string): Promise<boolean> {
  return new Promise((done) => {
    const rl = createInterface({ input: process.stdin, output: process.stderr, terminal: false });
    let answered = false;
    process.stderr.write(question);
    rl.once("line", (line) => {
      answered = true;
      rl.close();
      done(line.trim().toLowerCase() === "yes");
    });
    rl.once("close", () => {
      if (!answered) done(false);
    });
  });
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith("--"));
  const configArg = args.find((a) => a.startsWith("--config="));
  if (!target) fail("Usage: npm run run-spec -- <spec file or folder> [--config=<playwright config>] [--grep=<title text>]");
  const ci = isCi();
  const grepArg = args.find((a) => a.startsWith("--grep="));
  if (grepArg && !safeGrep(grepArg.slice("--grep=".length))) fail("--grep may hold only letters, digits, spaces and _ . : -", 2);
  if (ci && !safeSpecPath(target)) fail("The spec path may hold only letters, digits and _ . / -", 2);

  let baseUrl: string;
  try {
    baseUrl = loadConfig().baseUrl;
  } catch (e) {
    if (e instanceof ConfigError) fail(`Refusing to run: ${e.message}`);
    throw e;
  }
  const host = new URL(baseUrl).host;
  if (ci) {
    console.error("host: masked");
  } else if (!isExpectedHost(baseUrl)) {
    console.error(`Warning: ${host} is not localhost and not a known Render host. Running anyway; check it is the MediBook you mean to test.`);
  } else {
    console.error(`Running against ${host}`);
  }

  const files = specFiles(target).sort();
  const cases = countCases(files);
  if (files.length === 0 || cases === 0) fail("No spec matched. Nothing was run.", 4);

  const listed = files.map((f) => `    ${relative(root, f).replace(/\\/g, "/")}`).join("\n");
  const assumeYes = args.includes("--yes") && process.env[ASSUME_YES_VARIABLE] === ASSUME_YES_VALUE;
  if (args.includes("--yes") && !assumeYes) {
    console.error(`--yes is ignored unless ${ASSUME_YES_VARIABLE}=${ASSUME_YES_VALUE} is also set. Asking.`);
  }
  console.error(`About to run Playwright.\n  Host:   ${ci ? "masked" : host}\n  Target: ${target}\n  Specs:\n${listed}\n  Cases:  ${cases}`);
  if (ci) {
    // nobody can type "yes" on a runner: the host itself must be the one the owner allowed
    const decision = decideHost(baseUrl);
    if (!decision.allowed) {
      console.error(`Not run: ${decision.reason}. Nothing was run.`);
      process.exit(5);
    }
    console.error(`Confirmation skipped (CI: ${decision.reason}).`);
  } else if (assumeYes) {
    console.error(`Confirmation skipped (${ASSUME_YES_VARIABLE} is set).`);
  } else if (!(await confirm('Type "yes" to run these cases against this host (anything else cancels): '))) {
    console.error("\nNot confirmed. Nothing was run.");
    process.exit(5);
  }

  const require = createRequire(import.meta.url);
  const cli = require.resolve("@playwright/test/cli");
  const dir = mkdtempSync(join(tmpdir(), "medibook-run-"));
  const reportFile = join(dir, "report.json");
  const configFile = configArg ? configArg.slice("--config=".length) : "playwright.config.ts";
  try {
    const run = spawnSync(
      process.execPath,
      [cli, "test", target, "-c", configFile, "--reporter=json", "--workers=1", "--retries=0", `--trace=${ci ? "off" : "retain-on-failure"}`, ...(grepArg ? [grepArg] : [])],
      { cwd: root, env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_NAME: reportFile }, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    );
    let report: unknown;
    try {
      report = JSON.parse(readFileSync(reportFile, "utf8"));
    } catch {
      const detail = scrub(`${run.stderr ?? ""}${run.stdout ?? ""}`).split(/\r?\n/).find((l) => l.trim()) ?? "no output";
      if (!ci) fail(`The run produced no report: ${detail}`, 3);
      // On CI the specs may not even load (a syntax or type error): say so for every spec, so QuorumQA hears of it.
      const broken: SpecResult[] = files.map((f) => ({
        spec: relative(root, f).replace(/\\/g, "/"),
        case_id: /\bTC-[A-Z0-9]+-\d+-\d+\b/.exec(readFileSync(f, "utf8"))?.[0] ?? null,
        status: "failed",
        duration_ms: 0,
        error_first_line: detail.slice(0, 300),
        trace_path: null,
        failure_kind: "compile_error",
      }));
      mkdirSync(join(root, "test-results"), { recursive: true });
      writeFileSync(join(root, "test-results", "run-result.json"), scrub(JSON.stringify(broken, null, 2)) + "\n", "utf8");
      console.error(`The run produced no report: ${detail}`);
      process.exit(1);
    }
    const results = normalise(report as Parameters<typeof normalise>[0]);
    const text = scrub(JSON.stringify(results, null, 2));
    mkdirSync(join(root, "test-results"), { recursive: true });
    writeFileSync(join(root, "test-results", "run-result.json"), text + "\n", "utf8");
    console.log(text);
    if (results.length === 0) fail("No spec matched. Nothing was run.", 4);
    process.exitCode = results.every((r) => r.status === "passed" || r.status === "skipped") ? 0 : 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

await main();
