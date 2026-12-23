import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkPathname,
  collectPages,
  FAILURES_SINCE,
  failurePathname,
  parseRange,
  parseSource,
  sourceFromPath,
  tallyDay,
  tallyFailures,
  tallyPathnames,
} from "../app/_lib/checkStats.ts";
import { nzDay } from "../app/_lib/dailyCap.ts";

test("parseSource keeps the three known tags and calls everything else none", () => {
  for (const tag of ["ig", "tt", "yt"]) assert.equal(parseSource(tag), tag);
  for (const bad of ["<script>", "x".repeat(10000), "IG", "ig/../c", "", undefined, null, 5, {}, ["ig"]]) {
    assert.equal(parseSource(bad), "none");
  }
});

test("sourceFromPath only tags the exact bio links", () => {
  assert.equal(sourceFromPath("/ig"), "ig");
  assert.equal(sourceFromPath("/tt"), "tt");
  assert.equal(sourceFromPath("/yt"), "yt");
  for (const other of ["/", "/igloo", "/ig/x", "/garage", "/none", ""]) {
    assert.equal(sourceFromPath(other), "none");
  }
});

test("checkPathname holds only the day, the tag and a random id", () => {
  assert.equal(checkPathname("2026-12-20", "tt", "abc123"), "checks/2026-12-20/tt-abc123");
});

test("tallyPathnames counts by tag and ignores anything unexpected", () => {
  assert.deepEqual(
    tallyPathnames([
      "checks/2026-12-20/ig-aaaaaa",
      "checks/2026-12-20/ig-bbbbbb",
      "checks/2026-12-20/ig-cccccc",
      "checks/2026-12-20/yt-dddddd",
      "checks/2026-12-20/none-eeeeee",
      "checks/2026-12-20/junk",
      "checks/2026-12-20/fb-ffffff",
    ]),
    { ig: 3, tt: 0, yt: 1, none: 1 }
  );
});

test("failures are counted by what failed and by tag, and never as finished checks", () => {
  const names = [
    checkPathname("2026-12-24", "ig", "aaaaaa"),
    failurePathname("2026-12-24", "check", "ig", "bbbbbb"),
    failurePathname("2026-12-24", "trademe", "none", "cccccc"),
    failurePathname("2026-12-24", "trademe", "none", "dddddd"),
    failurePathname("2026-12-24", "facebook", "tt", "eeeeee"),
    "checks/2026-12-24/failed_other_ig-ffffff",
  ];
  const none = { ig: 0, tt: 0, yt: 0, none: 0 };
  assert.deepEqual(tallyPathnames(names), { ...none, ig: 1 });
  assert.deepEqual(tallyFailures(names), {
    check: { ...none, ig: 1 },
    trademe: { ...none, none: 2 },
    facebook: { ...none, tt: 1 },
  });
});

test("days before failures were counted leave them out rather than say zero", () => {
  assert.equal("failed" in tallyDay("2026-12-22", []), false);
  assert.equal("failed" in tallyDay(FAILURES_SINCE, []), true);
});

test("parseRange lists every day, both ends included", () => {
  assert.deepEqual(parseRange("2026-12-30", "2027-01-02"), {
    days: ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"],
  });
  assert.equal(parseRange("2026-12-14", "2026-12-20").days.length, 7);
  assert.equal(parseRange("2026-12-20", "2026-12-20").days.length, 1);
  assert.equal(parseRange("2026-01-01", "2026-04-02").days.length, 92);
});

test("parseRange neither drops nor repeats a day over NZ daylight saving", () => {
  assert.deepEqual(parseRange("2026-04-04", "2026-04-06").days, ["2026-04-04", "2026-04-05", "2026-04-06"]);
  assert.deepEqual(parseRange("2026-09-26", "2026-09-28").days, ["2026-09-26", "2026-09-27", "2026-09-28"]);
});

test("parseRange refuses missing, malformed, impossible, reversed and over-long ranges", () => {
  for (const [from, to] of [
    [undefined, undefined],
    [null, "2026-12-20"],
    ["20-12-2026", "2026-12-20"],
    ["2026-02-30", "2026-03-02"],
    ["2026-13-01", "2026-13-02"],
    ["2026-12-20", "2026-12-14"],
    ["2026-01-01", "2026-04-03"],
    ["2026-12-01", "2027-03-31"],
  ]) {
    assert.equal(parseRange(from, to), null, `${from} to ${to}`);
  }
});

test("checks either side of NZ midnight land on different days, in summer and winter time", () => {
  // NZDT is UTC+13, NZST is UTC+12
  assert.equal(nzDay(Date.parse("2026-12-20T10:59:00Z")), "2026-12-20");
  assert.equal(nzDay(Date.parse("2026-12-20T11:01:00Z")), "2026-12-21");
  assert.equal(nzDay(Date.parse("2026-07-20T11:59:00Z")), "2026-07-20");
  assert.equal(nzDay(Date.parse("2026-07-20T12:01:00Z")), "2026-07-21");
});

test("collectPages keeps going past the first 1000", async () => {
  const all = Array.from({ length: 2300 }, (_, i) => `checks/2026-12-20/ig-${i}`);
  const names = await collectPages(async (cursor) => {
    const start = Number(cursor ?? 0);
    const end = start + 1000;
    return { pathnames: all.slice(start, end), next: end < all.length ? String(end) : undefined };
  });
  assert.equal(names.length, 2300);
});
