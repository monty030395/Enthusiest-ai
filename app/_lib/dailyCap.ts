// Soft daily cap on checks per person, resetting at NZ midnight. Each check
// costs real OpenAI money, so once the reels bring traffic, one person or a
// script shouldn't be able to run hundreds. Roasts make two model calls, so
// they get a smaller allowance inside the total.
//
// Held in memory like rateLimit.ts, so counts are per server instance: a
// speed bump, not a wall. Keys are the salted IP hash from clientKey.ts.
// Only checks that finish are recorded, so a failed check isn't charged.
// No imports, so `node --test` can load it directly.

const PRUNE_ABOVE = 5_000;
const NZ_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Pacific/Auckland",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function nzDay(now: number): string {
  return NZ_DATE.format(now); // en-CA formats as YYYY-MM-DD
}

export type CapResult = { ok: true } | { ok: false; reason: "checks" | "roasts" };

export function createDailyCap(limits: { checks: number; roasts: number }) {
  const counts = new Map<string, { day: string; checks: number; roasts: number }>();

  function current(key: string, day: string) {
    const entry = counts.get(key);
    return entry && entry.day === day ? entry : { day, checks: 0, roasts: 0 };
  }

  return {
    check(key: string, roast: boolean, now: number = Date.now()): CapResult {
      const entry = current(key, nzDay(now));
      if (entry.checks >= limits.checks) return { ok: false, reason: "checks" };
      if (roast && entry.roasts >= limits.roasts) return { ok: false, reason: "roasts" };
      return { ok: true };
    },

    record(key: string, roast: boolean, now: number = Date.now()) {
      const day = nzDay(now);
      if (counts.size > PRUNE_ABOVE) {
        for (const [k, v] of counts) if (v.day !== day) counts.delete(k);
      }
      const entry = current(key, day);
      entry.checks += 1;
      if (roast) entry.roasts += 1;
      counts.set(key, entry);
    },
  };
}
