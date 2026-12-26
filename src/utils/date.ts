/** The date part (YYYY-MM-DD) of an ISO time written with an offset. */
export function dateOf(iso: string): string {
  return iso.slice(0, 10);
}

/** The time part (HH:mm) of an ISO time written with an offset. */
export function timeOf(iso: string): string {
  return iso.slice(11, 16);
}

const OFFSET_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** True for an ISO 8601 time with an offset (for example 2026-12-02T09:00:00+05:30). */
export const isOffsetTime = (v: unknown): boolean => typeof v === "string" && OFFSET_TIME.test(v);
/** True for YYYY-MM-DD. */
export const isDate = (v: unknown): boolean => typeof v === "string" && DATE.test(v);

/** An ISO time written with an offset, moved by a number of seconds (negative = earlier); the offset is kept. */
export function shiftSeconds(iso: string, seconds: number): string {
  const m = /([+-]\d{2}:\d{2}|Z)$/.exec(iso);
  const offset = m ? m[1] : "Z";
  const minutes = offset === "Z" ? 0 : (offset[0] === "-" ? -1 : 1) * (Number(offset.slice(1, 3)) * 60 + Number(offset.slice(4, 6)));
  const moved = new Date(Date.parse(iso) + seconds * 1000 + minutes * 60_000);
  return moved.toISOString().slice(0, 19) + offset;
}
