// Counts finished checks, failed checks and failed links per NZ day and per
// bio link, with nothing in a record that could point back to a person: the
// day, the tag and what failed are the whole story, and all live in the file
// name. Checks started is finished plus failed.
// No imports, so `node --test` can load it directly.

export const SOURCES = ["ig", "tt", "yt", "none"] as const;
export type Source = (typeof SOURCES)[number];

// "check" is a check that didn't finish; the others are links we couldn't
// pull the listing from
export const FAILURES = ["check", "trademe", "facebook"] as const;
export type Failure = (typeof FAILURES)[number];

// Failures weren't counted before this NZ day, so earlier days leave them
// out rather than claim there were none
export const FAILURES_SINCE = "2026-12-23";

export const CHECKS_PREFIX = "checks/";
// Long enough for a quarterly view. The privacy page promises this number.
export const CHECKS_TTL_DAYS = 90;
export const MAX_RANGE_DAYS = 92;

const DAY_MS = 24 * 60 * 60 * 1000;

// The tag arrives from the browser, so anything off the list is just "none"
export function parseSource(value: unknown): Source {
  return value === "ig" || value === "tt" || value === "yt" ? value : "none";
}

export function sourceFromPath(pathname: string): Source {
  return parseSource(pathname.slice(1));
}

export function checkPathname(day: string, source: Source, id: string): string {
  return `${CHECKS_PREFIX}${day}/${source}-${id}`;
}

// Same folder as finished checks, so one list call reads both and the daily
// purge covers both. The prefix keeps them out of tallyPathnames.
export function failurePathname(day: string, failure: Failure, source: Source, id: string): string {
  return `${CHECKS_PREFIX}${day}/failed_${failure}_${source}-${id}`;
}

const noCounts = (): Record<Source, number> => ({ ig: 0, tt: 0, yt: 0, none: 0 });

export function tallyPathnames(pathnames: string[]): Record<Source, number> {
  const counts = noCounts();
  for (const pathname of pathnames) {
    const match = /^checks\/[^/]+\/(ig|tt|yt|none)-[^/]+$/.exec(pathname);
    if (match) counts[match[1] as Source] += 1;
  }
  return counts;
}

export function tallyFailures(pathnames: string[]): Record<Failure, Record<Source, number>> {
  const counts = { check: noCounts(), trademe: noCounts(), facebook: noCounts() };
  for (const pathname of pathnames) {
    const match = /^checks\/[^/]+\/failed_(check|trademe|facebook)_(ig|tt|yt|none)-[^/]+$/.exec(pathname);
    if (match) counts[match[1] as Failure][match[2] as Source] += 1;
  }
  return counts;
}

// One day of /api/stats
export function tallyDay(day: string, pathnames: string[]) {
  const finished = tallyPathnames(pathnames);
  return day < FAILURES_SINCE ? finished : { ...finished, failed: tallyFailures(pathnames) };
}

function dayToMs(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const ms = Date.parse(`${value}T00:00:00Z`);
  // Some engines roll 30 February over into March rather than refuse it
  if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== value) return null;
  return ms;
}

// Both ends included. Steps in UTC, where every day is 24 hours, so daylight
// saving can't add or drop one.
export function parseRange(from: unknown, to: unknown): { days: string[] } | null {
  const start = dayToMs(from);
  const end = dayToMs(to);
  if (start === null || end === null || end < start) return null;
  const count = (end - start) / DAY_MS + 1;
  if (count > MAX_RANGE_DAYS) return null;
  return {
    days: Array.from({ length: count }, (_, i) => new Date(start + i * DAY_MS).toISOString().slice(0, 10)),
  };
}

// Blob lists come back 1000 at a time
export async function collectPages(
  fetchPage: (cursor: string | undefined) => Promise<{ pathnames: string[]; next: string | undefined }>
): Promise<string[]> {
  const all: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await fetchPage(cursor);
    all.push(...page.pathnames);
    cursor = page.next;
  } while (cursor);
  return all;
}
