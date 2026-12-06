import { test } from "node:test";
import assert from "node:assert/strict";
import { scrollPlan } from "../scripts/reel/scroll.mjs";

const nonDecreasing = (xs) => xs.every((x, i) => i === 0 || x >= xs[i - 1]);

test("reading pace", () => {
  const plan = scrollPlan({ startY: 0, endY: 2400 + 640, viewportHeight: 640 });
  assert.equal(plan.durationSec, 20);
  assert.equal(plan.steps.at(-1), 2400);
  assert.ok(nonDecreasing(plan.steps));
  assert.equal(plan.stepMs, 50);
});

test("caps long results at maxSec", () => {
  const plan = scrollPlan({ startY: 0, endY: 20_000 + 640, viewportHeight: 640 });
  assert.equal(plan.durationSec, 60);
  assert.equal(plan.steps.at(-1), 20_000);
  assert.ok(nonDecreasing(plan.steps));
});

test("starts from startY", () => {
  const plan = scrollPlan({ startY: 500, endY: 500 + 1200 + 640, viewportHeight: 640 });
  assert.ok(plan.steps[0] > 500);
  assert.equal(plan.steps.at(-1), 1700);
  assert.equal(plan.durationSec, 10);
});

test("nothing to scroll", () => {
  assert.deepEqual(scrollPlan({ startY: 0, endY: 600, viewportHeight: 640 }), {
    steps: [],
    stepMs: 50,
    durationSec: 0,
  });
});
