// npm run reel:record -- <slug> [--force]
//
// Films Motormind roasting an approved, made-up listing in a phone-sized
// browser and saves raw.mp4, result.json and timeline.json into
// REELS_DIR/<slug>/. Needs a local production build running:
//   npm run build && npm run start
// See docs/agents/reel-producer.md for the whole reel workflow.
import { chromium } from "playwright";
import { existsSync } from "node:fs";
import { readFile, writeFile, rename, rm, mkdtemp } from "node:fs/promises";
import { spawn } from "node:child_process";
import ffmpegPath from "ffmpeg-static";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scrollPlan } from "./reel/scroll.mjs";
import { frameDurations } from "./reel/timing.mjs";
import { unsafeReelsDir } from "./reel/guards.mjs";

const REELS_DIR = process.env.REELS_DIR ?? "C:\\Users\\monty\\Documents\\motormind-reels";
const BASE_URL = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const RESULT_TIMEOUT_MS = 90_000;
const TYPE_DELAY_MS = 25; // ~40 chars/s
const MAX_TYPED_CHARS = 240; // ~6 s of visible typing, then the rest goes in at once
const WAIT_SEC = 3; // the ~35 s roast wait plays back in this long

function fail(message) {
  console.error(`reel:record — ${message}`);
  process.exit(1);
}

const args = process.argv.slice(2);
const force = args.includes("--force");
const slug = args.find((a) => !a.startsWith("--"));
if (!slug) fail("usage: npm run reel:record -- <slug> [--force]");

const dir = join(REELS_DIR, slug);
const listingPath = join(dir, "listing.txt");
const rawPath = join(dir, "raw.mp4");
// Built here first and only moved over raw.mp4 once everything succeeded,
// so a failed --force re-record never destroys the previous good take
const rawPartPath = join(dir, "raw.part.mp4");

if (unsafeReelsDir(dir)) fail(`the reels folder path can't contain an apostrophe: ${dir}`);

if (!existsSync(listingPath)) {
  fail(`no listing.txt in ${dir}. Approve the draft by renaming listing.draft.txt to listing.txt.`);
}
if (existsSync(rawPath) && !force) fail(`${slug} is already recorded (raw.mp4 exists). Use --force to redo it.`);

try {
  await fetch(BASE_URL, { signal: AbortSignal.timeout(5000) });
} catch {
  fail(`Motormind isn't running at ${BASE_URL}. Start it with: npm run build && npm run start`);
}

const listing = (await readFile(listingPath, "utf8")).trim();
if (!listing) fail("listing.txt is empty.");

// Playwright's built-in video records CSS pixels (360x640 here), so it would
// fill only a third of a 1080x1920 frame. Chrome's screencast sends frames
// at device pixels (3x = 1080x1920) instead; they're stitched with FFmpeg.
const videoDir = await mkdtemp(join(tmpdir(), "motormind-reel-"));
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 360, height: 640 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
});
await context.addInitScript(() => {
  window.localStorage.setItem("motormind.roastMode", "1");
});

const page = await context.newPage();
const frames = []; // { file, at } — at = seconds since epoch, from Chrome
const cdp = await context.newCDPSession(page);
const frameWrites = []; // awaited before stitching, so FFmpeg never reads a half-written frame
cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
  const file = join(videoDir, `f${String(frames.length).padStart(6, "0")}.jpg`);
  frames.push({ file, at: metadata.timestamp });
  cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  frameWrites.push(writeFile(file, Buffer.from(data, "base64")));
});
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: 1080, maxHeight: 1920 });
let apiError = null;
page.on("response", (res) => {
  if (res.url().includes("/api/analyze") && res.status() >= 400) apiError = `the check failed (HTTP ${res.status()})`;
});

// Variable-frame-rate frames → constant 30 fps H.264, holding each frame
// until the next one arrived (Chrome only sends frames when pixels change).
// The loading wait is squeezed to WAIT_SEC (see reel/timing.mjs).
async function stitch(frameList, endAt, outPath, squeeze) {
  const { durations } = frameDurations(frameList, endAt, squeeze);
  const lines = [];
  frameList.forEach((f, i) => {
    lines.push(`file '${f.file.replace(/\\/g, "/")}'`, `duration ${durations[i].toFixed(3)}`);
  });
  lines.push(`file '${frameList.at(-1).file.replace(/\\/g, "/")}'`);
  const listPath = join(videoDir, "frames.txt");
  await writeFile(listPath, lines.join("\n"));
  const code = await new Promise((resolve) => {
    const proc = spawn(ffmpegPath, [
      "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listPath,
      "-vf", "fps=30,scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2",
      "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-y", outPath,
    ], { stdio: "inherit" });
    proc.on("close", resolve);
  });
  if (code !== 0) await abort(`FFmpeg couldn't stitch the frames (exit ${code}).`);
}

async function abort(message) {
  await context.close().catch(() => {});
  await browser.close().catch(() => {});
  await rm(videoDir, { recursive: true, force: true });
  await rm(rawPartPath, { force: true });
  fail(message);
}

try {
  await page.goto(`${BASE_URL}/?rec=1`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);

  const box = page.getByPlaceholder(/Paste a listing link/i);
  await box.click();
  await box.pressSequentially(listing.slice(0, MAX_TYPED_CHARS), { delay: TYPE_DELAY_MS });
  if (listing.length > MAX_TYPED_CHARS) await box.fill(listing);
  await page.waitForTimeout(600);

  await page.getByRole("button", { name: /start/i }).click();
  const startedAt = Date.now() / 1000;

  const share = page.getByRole("button", { name: /share the verdict/i }).last();
  const deadline = Date.now() + RESULT_TIMEOUT_MS;
  while (!(await share.isVisible().catch(() => false))) {
    if (apiError) await abort(apiError);
    if (Date.now() > deadline) await abort(`no result after ${RESULT_TIMEOUT_MS / 1000}s.`);
    await page.waitForTimeout(500);
  }
  const resultsAt = Date.now() / 1000;

  // Let the app's own smooth scroll to the results finish first
  await page.waitForTimeout(1500);
  const { startY, endY, viewportHeight } = await share.evaluate((el) => ({
    startY: window.scrollY,
    endY: el.getBoundingClientRect().bottom + window.scrollY + 40,
    viewportHeight: window.innerHeight,
  }));
  const plan = scrollPlan({ startY, endY, viewportHeight });
  // Paced by the clock, not by summing waits: each scroll call has its own
  // overhead, which would otherwise stretch a 60 s glide well past 70 s
  const scrollStart = Date.now();
  for (const [i, y] of plan.steps.entries()) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    const due = scrollStart + (i + 1) * plan.stepMs;
    const wait = due - Date.now();
    if (wait > 0) await page.waitForTimeout(wait);
  }
  await page.waitForTimeout(2000);

  const analysis = await page.evaluate(() => {
    const checks = JSON.parse(window.localStorage.getItem("motormind.garage.v1") ?? "[]");
    const newest = checks.reduce((a, b) => (!a || b.savedAt > a.savedAt ? b : a), null);
    return newest?.analysis ?? null;
  });
  if (!analysis) await abort("the check finished but nothing was saved to the Garage.");

  const endAt = Date.now() / 1000;
  await cdp.send("Page.stopScreencast");
  await page.waitForTimeout(300); // frames still in flight from Chrome
  await context.close();
  await browser.close();
  await Promise.all(frameWrites);

  if (frames.length < 2) await abort("the screencast captured no frames.");
  // Squeeze from 1 s after Start to 1 s before the result, so both moments stay visible
  const squeeze = { from: startedAt + 1, to: resultsAt - 1, targetSec: WAIT_SEC };
  const { map } = frameDurations(frames, endAt, squeeze);
  await stitch(frames, endAt, rawPartPath, squeeze);
  await rm(videoDir, { recursive: true, force: true });
  // Times are relative to the first frame, i.e. the start of raw.mp4
  const durationSec = Math.round((map(endAt) - map(frames[0].at)) * 10) / 10;
  const resultsAtSec = map(resultsAt) - map(frames[0].at);
  await writeFile(join(dir, "result.json"), JSON.stringify(analysis, null, 2));
  await writeFile(
    join(dir, "timeline.json"),
    JSON.stringify({ resultsAtSec: Math.round(resultsAtSec * 10) / 10, durationSec }, null, 2),
  );
  await rename(rawPartPath, rawPath);

  console.log(`reel:record — saved ${rawPath} (${durationSec}s, results at ${resultsAtSec.toFixed(1)}s)`);
} catch (err) {
  await abort(err instanceof Error ? err.message : String(err));
}
