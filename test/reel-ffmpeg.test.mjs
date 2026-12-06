import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeFilterPath, finishArgs, FICTIONAL_TAG } from "../scripts/reel/ffmpegArgs.mjs";

test("escapes a Windows drive path", () => {
  assert.equal(
    escapeFilterPath("C:\\Users\\monty\\Documents\\motormind reels\\a\\captions.srt"),
    "C\\:/Users/monty/Documents/motormind reels/a/captions.srt",
  );
});

test("escapes quotes", () => {
  assert.ok(escapeFilterPath("C:\\reels\\monty's\\captions.srt").includes("\\'"));
});

test("finishArgs builds a 1080x1920 H.264 reel with captions and the fictional tag", () => {
  const args = finishArgs({
    input: "C:\\reels\\a\\raw.webm",
    subs: "C:\\reels\\a\\captions.ass",
    output: "C:\\reels\\a\\video.part.mp4",
  });
  assert.equal(FICTIONAL_TAG, "Listing is fictional");

  const at = (flag) => args.indexOf(flag);
  assert.equal(args[at("-i") + 1], "C:\\reels\\a\\raw.webm");

  const vf = args[at("-vf") + 1];
  assert.ok(vf.includes("scale=1080:1920"));
  assert.ok(vf.includes("subtitles='C\\:/reels/a/captions.ass'"));
  assert.ok(vf.includes("drawtext="));
  assert.ok(vf.includes("text='Listing is fictional'"));
  assert.ok(vf.indexOf("subtitles=") < vf.indexOf("drawtext="));

  assert.equal(args[at("-r") + 1], "30");
  assert.equal(args[at("-c:v") + 1], "libx264");
  assert.equal(args[at("-pix_fmt") + 1], "yuv420p");
  assert.ok(args.includes("-an"));
  assert.equal(args[at("-movflags") + 1], "+faststart");
  assert.ok(args.includes("-y"));
  assert.equal(args.at(-1), "C:\\reels\\a\\video.part.mp4");
  assert.ok(at("-i") < at("-vf") && at("-vf") < at("-c:v"));
});

test("leaves caption styling to the ASS file", () => {
  const args = finishArgs({ input: "in.mp4", subs: "C:\\reels\\a\\captions.ass", output: "out.mp4" });
  assert.ok(!args[args.indexOf("-vf") + 1].includes("force_style"));
});

test("keeps the fictional tag above the Reels/TikTok bottom overlay", () => {
  const vf = finishArgs({ input: "in.mp4", subs: "a.ass", output: "out.mp4" })[3];
  assert.ok(vf.includes("y=h-th-420"));
});
