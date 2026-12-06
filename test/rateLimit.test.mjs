import { test } from "node:test";
import assert from "node:assert/strict";
import { createRateLimiter } from "../app/_lib/rateLimit.ts";

test("allows up to limit then blocks", () => {
  const limiter = createRateLimiter({ limit: 3, windowMs: 60_000 });
  assert.equal(limiter.allow("a", 0), true);
  assert.equal(limiter.allow("a", 0), true);
  assert.equal(limiter.allow("a", 0), true);
  assert.equal(limiter.allow("a", 0), false);
});

test("keys are independent", () => {
  const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 });
  assert.equal(limiter.allow("a", 0), true);
  assert.equal(limiter.allow("a", 0), false);
  assert.equal(limiter.allow("b", 0), true);
});

test("window resets", () => {
  const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 });
  assert.equal(limiter.allow("a", 0), true);
  assert.equal(limiter.allow("a", 0), false);
  assert.equal(limiter.allow("a", 60_001), true);
});

test("copes with many distinct keys", () => {
  const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 });
  const started = Date.now();
  for (let i = 0; i < 10_000; i++) limiter.allow(`k${i}`, 0);
  assert.equal(limiter.allow("fresh", 120_000), true);
  // An old key's window has long expired, so it's allowed again
  assert.equal(limiter.allow("k1", 120_000), true);
  assert.ok(Date.now() - started < 1000);
});
