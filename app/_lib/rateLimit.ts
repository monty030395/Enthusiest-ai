// Fixed-window rate limiter held in memory. Counts are per server instance,
// so it's a speed bump rather than a wall — fine at Motormind's traffic.
// The Vercel WAF can't be used instead: Hobby allows one rate-limit rule
// per project and /api/listing already has it (see ROADMAP.md).
//
// Keys are whatever the caller passes — routes pass a salted hash of the
// IP (see clientKey.ts), never the IP itself.

const PRUNE_ABOVE = 5_000;

export function createRateLimiter(opts: { limit: number; windowMs: number }): {
  allow(key: string, now?: number): boolean;
} {
  const windows = new Map<string, { count: number; resetAt: number }>();

  function prune(now: number) {
    for (const [key, entry] of windows) {
      if (entry.resetAt <= now) windows.delete(key);
    }
  }

  return {
    allow(key: string, now: number = Date.now()): boolean {
      if (windows.size > PRUNE_ABOVE) prune(now);

      const entry = windows.get(key);
      if (!entry || entry.resetAt <= now) {
        windows.set(key, { count: 1, resetAt: now + opts.windowMs });
        return true;
      }
      if (entry.count >= opts.limit) return false;
      entry.count += 1;
      return true;
    },
  };
}
