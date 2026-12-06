import { test } from "node:test";
import assert from "node:assert/strict";
import { cuesToAss } from "../scripts/reel/ass.mjs";

const cues = [
  { index: 1, startSec: 0, endSec: 2, text: "Seller says \"MINT\".\nLet's ask." },
  { index: 2, startSec: 15.5, endSec: 61.25, text: "Price {not} bad" },
];

test("lays captions out on a real 1080x1920 canvas", () => {
  const ass = cuesToAss(cues);
  assert.match(ass, /^PlayResX: 1080$/m);
  assert.match(ass, /^PlayResY: 1920$/m);
});

test("defines one top-centre boxed style", () => {
  const style = cuesToAss(cues).split(/\r?\n/).find((l) => l.startsWith("Style: Reel,"));
  assert.ok(style);
  const fields = style.slice("Style: ".length).split(",");
  // ASS v4+ Style fields: ..., BorderStyle(15), Outline(16), Shadow(17), Alignment(18), ...
  assert.equal(fields[15], "3");
  assert.equal(fields[18], "8");
});

test("writes one Dialogue per cue with ASS times and \\N line breaks", () => {
  const lines = cuesToAss(cues).split(/\r?\n/).filter((l) => l.startsWith("Dialogue:"));
  assert.equal(lines.length, 2);
  assert.equal(lines[0], "Dialogue: 0,0:00:00.00,0:00:02.00,Reel,,0,0,0,,Seller says \"MINT\".\\NLet's ask.");
  assert.ok(lines[1].startsWith("Dialogue: 0,0:00:15.50,0:01:01.25,Reel,"));
});

test("neutralises override braces in caption text", () => {
  const line = cuesToAss(cues).split(/\r?\n/).find((l) => l.includes("Price"));
  assert.ok(!line.includes("{not}"));
  assert.ok(line.includes("Price (not) bad"));
});
