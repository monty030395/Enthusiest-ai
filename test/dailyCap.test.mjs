import { test } from "node:test";
import assert from "node:assert/strict";
import { createDailyCap, nzDay } from "../app/_lib/dailyCap.ts";

// 2026-12-07 13:00 NZDT = 00:00 UTC
const NOON_ISH = Date.UTC(2026, 11, 7, 0, 0);
const HOUR = 3_600_000;

test("allows the daily limit, then refuses", () => {
  const cap = createDailyCap({ checks: 3, roasts: 1 });
  for (let i = 0; i < 3; i++) {
    assert.equal(cap.check("a", false, NOON_ISH).ok, true);
    cap.record("a", false, NOON_ISH);
  }
  assert.deepEqual(cap.check("a", false, NOON_ISH), { ok: false, reason: "checks" });
});

test("only recorded checks count, so a failed check isn't charged", () => {
  const cap = createDailyCap({ checks: 1, roasts: 1 });
  assert.equal(cap.check("a", false, NOON_ISH).ok, true);
  assert.equal(cap.check("a", false, NOON_ISH).ok, true);
});

test("roasts have their own smaller limit inside the total", () => {
  const cap = createDailyCap({ checks: 5, roasts: 2 });
  cap.record("a", true, NOON_ISH);
  cap.record("a", true, NOON_ISH);
  assert.deepEqual(cap.check("a", true, NOON_ISH), { ok: false, reason: "roasts" });
  assert.equal(cap.check("a", false, NOON_ISH).ok, true);
});

test("a roast counts towards the total too", () => {
  const cap = createDailyCap({ checks: 2, roasts: 2 });
  cap.record("a", true, NOON_ISH);
  cap.record("a", false, NOON_ISH);
  assert.deepEqual(cap.check("a", false, NOON_ISH), { ok: false, reason: "checks" });
});

test("resets at NZ midnight, not UTC midnight", () => {
  const cap = createDailyCap({ checks: 1, roasts: 1 });
  cap.record("a", false, NOON_ISH);
  // 10 hours later is 11pm NZ, same NZ day
  assert.equal(cap.check("a", false, NOON_ISH + 10 * HOUR).ok, false);
  // 11 hours later is midnight NZ, a new day
  assert.equal(cap.check("a", false, NOON_ISH + 11 * HOUR).ok, true);
});

test("people are counted separately", () => {
  const cap = createDailyCap({ checks: 1, roasts: 1 });
  cap.record("a", false, NOON_ISH);
  assert.equal(cap.check("b", false, NOON_ISH).ok, true);
});

test("nzDay follows daylight saving", () => {
  assert.equal(nzDay(Date.UTC(2026, 11, 7, 10, 59)), "2026-12-07"); // 11:59pm NZDT
  assert.equal(nzDay(Date.UTC(2026, 11, 7, 11, 0)), "2026-12-08");
  assert.equal(nzDay(Date.UTC(2026, 5, 7, 11, 59)), "2026-06-07"); // 11:59pm NZST
  assert.equal(nzDay(Date.UTC(2026, 5, 7, 12, 0)), "2026-06-08");
});
