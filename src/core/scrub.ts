// Removes secrets from anything that is printed or written.
import { isCi, maskedValues } from "./ci-mode.ts";

const MARK = "[redacted]";

/** Names of environment variables whose values are secrets. */
export function secretVariables(env: NodeJS.ProcessEnv = process.env): string[] {
  return Object.keys(env).filter((k) => /PASSWORD|TOKEN|SECRET|API_KEY/i.test(k) && (env[k] ?? "").length >= 4);
}

export function secretValues(env: NodeJS.ProcessEnv = process.env): string[] {
  // On a public CI runner the MediBook and QuorumQA addresses are secrets too, in every written form.
  const hosts = isCi(env) ? maskedValues(env) : [];
  return [...secretVariables(env).map((k) => env[k] as string), ...hosts].sort((a, b) => b.length - a.length);
}

export function scrub(text: string, env: NodeJS.ProcessEnv = process.env): string {
  let out = text;
  for (const v of secretValues(env)) out = out.split(v).join(MARK);
  return out
    .replace(/(medibook_sid=)[^;\s"']+/gi, `$1${MARK}`)
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/g, `$1${MARK}`)
    .replace(/("password"\s*:\s*")[^"]*(")/gi, `$1${MARK}$2`);
}
