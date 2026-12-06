import { test } from "node:test";
import assert from "node:assert/strict";
import { frameDurations } from "../scripts/reel/timing.mjs";

// Frames at 0,1,...,10 s; video ends at 11 s
const frames = Array.from({ length: 11 }, (_, i) => ({ at: i }));

test("without a squeeze, each frame lasts until the next", () => {
  const { durations, map } = frameDurations(frames, 11);
  assert.deepEqual(durations, Array(11).fill(1));
  assert.equal(map(5), 5);
  assert.equal(map(11), 11);
});

test("squeezes the wait to the target length", () => {
  // 8 s of waiting (2..10) becomes 2 s
  const { durations, map } = frameDurations(frames, 11, { from: 2, to: 10, targetSec: 2 });
  const total = durations.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(total - 5) < 1e-9); // 2 before + 2 squeezed + 1 after
  assert.equal(map(2), 2);
  assert.equal(map(10), 4);
  assert.equal(map(10.5), 4.5);
  assert.equal(map(1), 1);
});

test("leaves a short wait alone", () => {
  const { durations } = frameDurations(frames, 11, { from: 2, to: 4, targetSec: 3 });
  assert.deepEqual(durations, Array(11).fill(1));
});

test("never gives a frame zero duration", () => {
  const { durations } = frameDurations(frames, 11, { from: 0, to: 11, targetSec: 0.001 });
  assert.ok(durations.every((d) => d > 0));
});
