// Server-side only. Turns the caller's IP into an opaque rate-limit key: a
// salted SHA-256 hash. The IP itself is never stored, logged or returned —
// the privacy page relies on that.
import { createHash } from "node:crypto";

export function clientKey(req: Request): string {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) return "anon";
  const salt = process.env.RATE_LIMIT_SALT ?? "";
  return createHash("sha256").update(`${salt}${ip}`).digest("hex");
}
