// What changes when the runner is started by GitHub Actions. This repository is public, so a CI log
// must never show the MediBook host; and nobody is there to type "yes", so the host itself must prove
// it is the one the owner allowed.

// isCi, urlForms and maskedValues live in src/core/ci-mode.ts (src/ must not import from scripts/).
import { isCi } from "../src/core/ci-mode.ts";

export { isCi, urlForms, maskedValues } from "../src/core/ci-mode.ts";

export interface HostDecision {
  allowed: boolean;
  /** A plain reason; never contains a host. */
  reason: string;
}

/**
 * In CI the "yes" prompt is skipped only when GITHUB_ACTIONS is true AND the host of MEDIBOOK_BASE_URL equals
 * the repository variable MEDIBOOK_ALLOWED_HOST (host or host:port, compared case-insensitively).
 */
export function decideHost(baseUrl: string, env: NodeJS.ProcessEnv = process.env): HostDecision {
  if (!isCi(env)) return { allowed: false, reason: "not a GitHub Actions run" };
  const allowed = (env.MEDIBOOK_ALLOWED_HOST ?? "").trim().toLowerCase();
  if (!allowed) return { allowed: false, reason: "MEDIBOOK_ALLOWED_HOST is not set" };
  let host: string;
  try {
    host = new URL(baseUrl).host.toLowerCase();
  } catch {
    return { allowed: false, reason: "MEDIBOOK_BASE_URL is not a valid URL" };
  }
  if (host !== allowed) return { allowed: false, reason: "the MediBook host is not the one in MEDIBOOK_ALLOWED_HOST" };
  return { allowed: true, reason: "the MediBook host matches MEDIBOOK_ALLOWED_HOST" };
}

/** Only these characters may reach Playwright from a workflow input. */
export function safeGrep(value: string): boolean {
  return /^[A-Za-z0-9 _.:-]{0,100}$/.test(value);
}

export function safeSpecPath(value: string): boolean {
  return /^[A-Za-z0-9_./-]{1,200}$/.test(value) && !value.split("/").includes("..") && !value.startsWith("/");
}
