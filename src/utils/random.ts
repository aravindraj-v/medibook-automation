// Random-looking but safe values for test data. Never real people.
const LETTERS = "abcdefghijklmnopqrstuvwxyz";
let counter = 0;

/** Letters only (the API rejects digits in names), different on every call within a run. */
export function letters(length = 8): string {
  const seed = Date.now() * 1000 + counter++;
  let n = seed;
  let out = "";
  while (out.length < length) {
    out += LETTERS[n % 26];
    n = Math.floor(n / 26) + out.length * 7 + 3;
  }
  return out.charAt(0).toUpperCase() + out.slice(1, length);
}

/** Exactly ten digits, not starting with 0. */
export function phone(): string {
  const seed = (Date.now() * 1000 + counter++) % 1_000_000_000;
  return "9" + String(seed).padStart(9, "0");
}

/** A name with a unique letter suffix, so two tests never clash on the same value. */
export function uniqueName(base: string): string {
  return `${base}${letters(4)}`;
}
