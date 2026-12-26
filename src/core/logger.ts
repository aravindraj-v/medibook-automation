// A tiny step logger. Every UI action and API call names itself here, so a failure report reads as a list of
// plain steps. Nothing secret is ever logged: callers pass names, never values of passwords or cookies.
import { scrub } from "./scrub.ts";

const lines: string[] = [];

/** Records one plain step name (and prints it when MEDIBOOK_LOG=1). */
export function logStep(name: string): void {
  const text = scrub(name);
  lines.push(text);
  if (process.env.MEDIBOOK_LOG === "1") console.log(`  · ${text}`);
}

/** The steps logged since the last clear (most recent last). */
export function loggedSteps(): readonly string[] {
  return lines;
}

/** Forgets the logged steps. */
export function clearSteps(): void {
  lines.length = 0;
}
