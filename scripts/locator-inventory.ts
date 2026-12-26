// Builds the locator inventory from the MediBook screen specs.
// Only `data-testid` values that are written in the specs are listed. Nothing is invented.
import { readFileSync } from "node:fs";

export interface Locator {
  testid: string;
  meaning: string;
  /** "table" = the data-testid column of a table row; "text" = a value written in prose. */
  source: "table" | "text";
}
export interface Screen {
  screen: string;
  name: string;
  locators: Locator[];
}
export interface Inventory {
  generated_from: string;
  screens: Screen[];
}

// A documented id: lower-case words joined by hyphens, optional `_`, optional <id> placeholder.
const ID = /^[a-z][a-z0-9]*(?:-(?:[a-z0-9_]+|<[a-z]+>))+$/;

function clean(s: string): string {
  return s
    .replace(/\\_/g, "_")
    .replace(/\\</g, "<")
    .replace(/\\>/g, ">")
    .replace(/\*\*/g, "")
    .trim();
}

function cells(row: string): string[] {
  return row
    .replace(/^\|/, "")
    .replace(/\|\s*$/, "")
    .split(/(?<!\\)\|/)
    .map((c) => clean(c));
}

function idsIn(text: string): string[] {
  const out: string[] = [];
  const t = clean(text).replace(/`/g, "");
  for (const part of t.split(/[;/,]|\bor\b/)) {
    const v = part.trim();
    if (ID.test(v) && !NOT_TESTIDS.has(v)) out.push(v);
  }
  return out;
}

// Hyphenated words in the specs that look like ids but are not test ids.
// `appt-patient` is the id the older phases used for the patient cell; the specs replaced it with `link-patient`.
// `aria-*` are attributes, not ids.
const NOT_TESTIDS = new Set(["general-medicine", "appt-patient", "aria-expanded", "aria-sort", "aria-current"]);

/** A short meaning for an id written in prose: the few words that name it, without other ids. */
function nameBefore(before: string): string {
  const t = before
    .replace(/`[^`]*`/g, " ")
    .replace(/\([^()]*\)/g, " ")
    .replace(/\($/, " ")
    .replace(/[“”"]/g, "");
  const seg = t.split(/[,;:·→]|\band\b|\bwith\b|\bis\b/).map((x) => x.trim()).filter(Boolean);
  const last = seg.length ? seg[seg.length - 1] : "";
  return last.split(/\s+/).slice(-6).join(" ");
}

function oneLine(s: string, max = 110): string {
  const t = s.replace(/\s+/g, " ").replace(/`/g, "").trim();
  return t.length <= max ? t : t.slice(0, max - 1).trimEnd() + "…";
}

export function buildInventory(markdown: string, source = "backend/seed/medibook/screen-specs.md"): Inventory {
  const lines = markdown.split(/\r?\n/);
  const screens: Screen[] = [];
  let cur: Screen | null = null;
  let tidCol = -1;
  let labelCol = 0;
  const seen = new Set<string>();

  const add = (testid: string, meaning: string, src: Locator["source"]) => {
    if (!cur) return;
    const key = cur.screen + "|" + testid;
    if (seen.has(key)) return;
    seen.add(key);
    cur.locators.push({ testid, meaning: oneLine(meaning), source: src });
  };

  for (const raw of lines) {
    const line = raw;
    const h = /^## (SCR-\d\d) (.+)$/.exec(line);
    if (h) {
      cur = { screen: h[1], name: clean(h[2]), locators: [] };
      screens.push(cur);
      tidCol = -1;
      continue;
    }
    if (line.startsWith("## ")) {
      cur = null;
      continue;
    }
    if (!cur) continue;

    if (line.startsWith("|")) {
      const c = cells(line);
      if (c.every((x) => /^:?-+:?$/.test(x))) continue;
      const hi = c.findIndex((x) => /^data-testid$/i.test(x) || /^Items shown \(data-testid\)$/i.test(x));
      if (hi >= 0) {
        tidCol = hi;
        labelCol = 0;
        continue;
      }
      if (c[0] === "Element" || c[0] === "Field" || c[0] === "Kind" || c[0] === "Trigger" || c[0] === "Appointment") {
        // a header row of a table without a testid column
        tidCol = -1;
        continue;
      }
      if (tidCol >= 0 && c.length > tidCol) {
        const label = c[labelCol] || "";
        const cellText = c[tidCol];
        const ids = idsIn(cellText);
        if (/\(\s*[a-z][a-z0-9-]*\s*\)/.test(cellText) && ids.length === 0) {
          // "Reschedule (action-reschedule), Cancel appointment (action-cancel)"
          for (const m of cellText.matchAll(/([^,(]+?)\s*\(\s*([a-z][a-z0-9-]*)\s*\)/g)) {
            if (ID.test(m[2])) add(m[2], m[1].trim(), "table");
          }
        }
        const isToast = /^(Success|Error|Warning|Info)/.test(label) && tidCol === 1;
        for (const id of ids) add(id, isToast ? `${label} toast` : label, "table");
        // ids written in backticks in the other cells (for example the calendar day buttons)
        c.forEach((cell, i) => {
          if (i === tidCol) return;
          for (const m of (raw.split(/(?<!\\)\|/)[i + 1] ?? "").matchAll(/`([^`]+)`/g)) {
            const v = clean(m[1]);
            if (ID.test(v) && !NOT_TESTIDS.has(v)) {
              const b = (raw.split(/(?<!\\)\|/)[i + 1] ?? "").slice(0, m.index ?? 0);
              add(v, nameBefore(clean(b)) || label, "text");
            }
          }
        });
      } else if (tidCol === -1) {
        // Tables without a testid column can still hold ids in backticks (error tables of the dialogs).
        for (const m of line.matchAll(/`([^`]+)`/g)) {
          const v = clean(m[1]);
          if (ID.test(v) && !NOT_TESTIDS.has(v)) add(v, `Shown when: ${c[0]}`, "text");
        }
      }
      continue;
    }

    tidCol = -1;
    for (const m of line.matchAll(/`([^`]+)`/g)) {
      const v = clean(m[1]);
      if (!ID.test(v) || NOT_TESTIDS.has(v)) continue;
      const i = m.index ?? 0;
      const before = clean(line.slice(0, i));
      const root = /(page|dialog) testid\s*$/.exec(before);
      const label = root
        ? `${root[1] === "dialog" ? "Dialog" : "Page"} root of ${cur.name}`
        : nameBefore(before) || cur.name;
      add(v, label, "text");
    }
  }
  return { generated_from: source, screens };
}

export function allTestids(inv: Inventory): Set<string> {
  const s = new Set<string>();
  for (const sc of inv.screens) for (const l of sc.locators) s.add(l.testid);
  return s;
}

export function readInventorySource(path: string): string {
  return readFileSync(path, "utf8");
}
