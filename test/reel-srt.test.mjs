import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSrt } from "../scripts/reel/srt.mjs";

const two = [
  "1",
  "00:00:00,000 --> 00:00:02,000",
  "Mint, they said.",
  "",
  "2",
  "00:00:02,500 --> 00:00:05,250",
  "Minor rust.",
  "It's structural.",
  "",
].join("\n");

test("parses two cues", () => {
  const cues = parseSrt(two);
  assert.equal(cues.length, 2);
  assert.deepEqual(cues[0], { index: 1, startSec: 0, endSec: 2, text: "Mint, they said." });
  assert.equal(cues[1].startSec, 2.5);
  assert.equal(cues[1].endSec, 5.25);
  assert.equal(cues[1].text, "Minor rust.\nIt's structural.");
});

test("accepts CRLF line endings", () => {
  assert.equal(parseSrt(two.replace(/\n/g, "\r\n")).length, 2);
});

test("rejects dot milliseconds", () => {
  assert.throws(() => parseSrt("1\n00:00:00.000 --> 00:00:02,000\nHi\n"), /line 2/);
});

test("rejects end before start", () => {
  assert.throws(() => parseSrt("1\n00:00:03,000 --> 00:00:02,000\nHi\n"), /line 2: end before start/);
});

test("rejects a cue past maxSec", () => {
  assert.throws(
    () => parseSrt("1\n00:00:09,000 --> 00:00:12,000\nHi\n", { maxSec: 10 }),
    /past the end of the video/,
  );
});

test("rejects empty file", () => {
  assert.throws(() => parseSrt("  \n"), /no captions/);
});

test("rejects overlapping cues", () => {
  const overlap = "1\n00:00:00,000 --> 00:00:03,000\nA\n\n2\n00:00:02,000 --> 00:00:04,000\nB\n";
  assert.throws(() => parseSrt(overlap), /overlaps/);
});

test("rejects a missing index", () => {
  assert.throws(() => parseSrt("00:00:00,000 --> 00:00:02,000\nHi\n"), /line 1/);
});
