// The framework hash: one SHA-256 over the framework core files (framework-files.json), so QuorumQA
// and the automation repository can tell whether they hold the same framework.
//   node scripts/framework-hash.ts            print the hash
//   node scripts/framework-hash.ts --write    write it to FRAMEWORK_HASH
//   node scripts/framework-hash.ts --check    exit 1 if FRAMEWORK_HASH is out of date
// backend/packages/shared/framework_hash.py computes the same value; both are tested against the file.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(here, "..");
export const HASH_FILE = join(ROOT, "FRAMEWORK_HASH");

interface Files {
  include: string[];
  exclude: string[];
  packageJson: string;
  packageJsonKeys: string[];
}

function walk(root: string, dir: string, out: string[]): void {
  for (const name of readdirSync(join(root, dir)).sort()) {
    const rel = `${dir}/${name}`;
    if (statSync(join(root, rel)).isDirectory()) walk(root, rel, out);
    else out.push(rel);
  }
}

/** The core files, as forward-slash paths relative to the package, sorted. */
export function coreFiles(root = ROOT): string[] {
  const spec = JSON.parse(readFileSync(join(root, "framework-files.json"), "utf8")) as Files;
  const found = new Set<string>();
  for (const pattern of spec.include) {
    if (pattern.endsWith("/**")) {
      const dir = pattern.slice(0, -3);
      if (existsSync(join(root, dir))) {
        const list: string[] = [];
        walk(root, dir, list);
        list.forEach((f) => found.add(f));
      }
    } else if (existsSync(join(root, pattern))) {
      found.add(pattern);
    }
  }
  spec.exclude.forEach((f) => found.delete(f));
  return [...found].sort();
}

const sha = (data: Buffer | string) => createHash("sha256").update(data).digest("hex");

/** The text of one file with LF line endings (a Windows checkout may hold CRLF). */
const lf = (buf: Buffer): Buffer => Buffer.from(buf.toString("latin1").replace(/\r\n/g, "\n"), "latin1");

/** The canonical form of package.json: the listed keys, sorted, as compact JSON. */
export function packageSummary(root: string, spec: Files): string {
  const pkg = JSON.parse(readFileSync(join(root, spec.packageJson), "utf8")) as Record<string, unknown>;
  const sorted = (v: unknown): unknown =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, sorted((v as Record<string, unknown>)[k])]))
      : v;
  const picked: Record<string, unknown> = {};
  for (const k of [...spec.packageJsonKeys].sort()) if (k in pkg) picked[k] = sorted(pkg[k]);
  return JSON.stringify(picked);
}

export function computeFrameworkHash(root = ROOT): string {
  const spec = JSON.parse(readFileSync(join(root, "framework-files.json"), "utf8")) as Files;
  const lines = coreFiles(root).map((f) => `${f}\0${sha(lf(readFileSync(join(root, f))))}\n`);
  lines.push(`${spec.packageJson}\0${sha(packageSummary(root, spec))}\n`);
  return sha(lines.join(""));
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const now = computeFrameworkHash();
  if (process.argv.includes("--write")) {
    writeFileSync(HASH_FILE, now + "\n", "utf8");
    console.log(`FRAMEWORK_HASH written: ${now}`);
  } else if (process.argv.includes("--check")) {
    const have = existsSync(HASH_FILE) ? readFileSync(HASH_FILE, "utf8").trim() : "";
    if (have !== now) {
      console.error("FRAMEWORK_HASH is out of date. Run: npm run framework-hash -- --write");
      process.exit(1);
    }
    console.log("FRAMEWORK_HASH is up to date.");
  } else {
    console.log(now);
  }
}
