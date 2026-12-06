// npm run reel:finish -- <slug>
//
// Burns the Reel Producer's captions.srt and the "Listing is fictional" tag
// into raw.mp4, producing the postable video.mp4 in REELS_DIR/<slug>/.
// See docs/agents/reel-producer.md for the whole reel workflow.
import { existsSync, statSync } from "node:fs";
import { readFile, writeFile, rename, rm } from "node:fs/promises";
import { spawn } from "node:child_process";
import { join } from "node:path";
import ffmpegPath from "ffmpeg-static";
import { parseSrt } from "./reel/srt.mjs";
import { finishArgs } from "./reel/ffmpegArgs.mjs";
import { cuesToAss } from "./reel/ass.mjs";
import { captionsOutdated, unsafeReelsDir } from "./reel/guards.mjs";

const REELS_DIR = process.env.REELS_DIR ?? "C:\\Users\\monty\\Documents\\motormind-reels";

function fail(message) {
  console.error(`reel:finish — ${message}`);
  process.exit(1);
}

const slug = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (!slug) fail("usage: npm run reel:finish -- <slug>");

const dir = join(REELS_DIR, slug);
const raw = join(dir, "raw.mp4");
const srt = join(dir, "captions.srt");
const timelinePath = join(dir, "timeline.json");
const ass = join(dir, "captions.ass");
const part = join(dir, "video.part.mp4");
const output = join(dir, "video.mp4");

if (unsafeReelsDir(dir)) fail(`the reels folder path can't contain an apostrophe: ${dir}`);

for (const [path, hint] of [
  [raw, "run npm run reel:record first"],
  [timelinePath, "run npm run reel:record first"],
  [srt, "the Reel Producer writes it from result.json"],
]) {
  if (!existsSync(path)) fail(`missing ${path} (${hint}).`);
}

if (captionsOutdated(statSync(srt).mtimeMs, statSync(timelinePath).mtimeMs)) {
  fail("captions.srt is older than the latest recording — rewrite it for this take (see result.json and timeline.json).");
}

const { durationSec } = JSON.parse(await readFile(timelinePath, "utf8"));
let cues;
try {
  cues = parseSrt(await readFile(srt, "utf8"), { maxSec: durationSec });
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}
// Burned from ASS so captions are laid out on the real 1080x1920 canvas
await writeFile(ass, cuesToAss(cues));

const code = await new Promise((resolve) => {
  const proc = spawn(ffmpegPath, ["-loglevel", "error", ...finishArgs({ input: raw, subs: ass, output: part })], {
    stdio: "inherit",
  });
  proc.on("close", resolve);
});

if (code !== 0) {
  await rm(part, { force: true });
  fail(`FFmpeg failed (exit ${code}); no video.mp4 written.`);
}
await rename(part, output);
console.log(`reel:finish — ${output} is ready to post.`);
