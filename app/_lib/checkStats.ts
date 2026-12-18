// Counts finished checks per NZ day and per bio link, with nothing in a
// record that could point back to a person: the day and the tag are the
// whole story, and both live in the file name.
// No imports, so `node --test` can load it directly.

export const SOURCES = ["ig", "tt", "yt", "none"] as const;
export type Source = (typeof SOURCES)[number];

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

export function tallyPathnames(pathnames: string[]): Record<Source, number> {
  const counts: Record<Source, number> = { ig: 0, tt: 0, yt: 0, none: 0 };
  for (const pathname of pathnames) {
    const match = /^checks\/[^/]+\/(ig|tt|yt|none)-[^/]+$/.exec(pathname);
    if (match) counts[match[1] as Source] += 1;
  }
  return counts;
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
