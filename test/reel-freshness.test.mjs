import { test } from "node:test";
import assert from "node:assert/strict";
import { captionsOutdated, unsafeReelsDir } from "../scripts/reel/guards.mjs";

test("captions written before the latest recording are outdated", () => {
  assert.equal(captionsOutdated(1000, 2000), true);
});

test("captions written after the recording are fine", () => {
  assert.equal(captionsOutdated(3000, 2000), false);
});

test("rejects a reels folder with an apostrophe", () => {
  assert.equal(unsafeReelsDir("C:\Users\monty\it's reels"), true);
  assert.equal(unsafeReelsDir("C:\Users\monty\motormind reels"), false);
});
