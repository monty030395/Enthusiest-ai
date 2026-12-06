# Reel Recording (Phase 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Two commands that turn an approved, made-up listing into a finished vertical reel: `npm run reel:record` films Motormind roasting it in a phone viewport, and `npm run reel:finish` burns in the Reel Producer's captions and the "Listing is fictional" tag to make a postable MP4. Plus the Reel Producer agent's instructions for StarNet.

**Architecture:** Each reel is a folder outside the repo (`REELS_DIR/<slug>/`) that both the scripts and the StarNet agent read and write — the folder *is* the post pack. Pure helpers (SRT parsing, scroll timing, FFmpeg argument building) live in `scripts/reel/` and are unit-tested; the two entry scripts are thin and verified by making one real reel.

**Tech Stack:** Node 24 ESM scripts, Playwright 1.65.2 (Chromium, video recording), ffmpeg-static 5.3.0, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-06-marketing-feedback-loop-design.md` — Phase 3 ("Recurring reels"). Phase 1 (PR #76) is merged; `/?rec=1` already hides the feedback control.

## Global Constraints

- Branch from up-to-date `main`: `feature/reel-recording`. Monty has authorised local commits for plan execution; push/PR/merge still need Monty's say-so.
- **Listings are made up** (Monty's decision): never copied from a real listing; no real names, phone numbers, plates or photos. The script records text input only.
- Every finished video carries an on-screen **"Listing is fictional"** tag for its whole length.
- Recording runs against a **local production build** (`npm run build && npm run start`) at `BASE_URL` (default `http://localhost:3000`), path `/?rec=1`, Roast Mode on.
- Output video: **1080×1920**, H.264, `yuv420p`, 30 fps, MP4, no audio track (music is added in each app at posting time).
- `REELS_DIR` env var, default `C:\Users\monty\Documents\motormind-reels`. Nothing under it is ever committed.
- **Human gate:** the Reel Producer writes `listing.draft.txt`; Monty approves by renaming it to `listing.txt`. `reel:record` refuses to run without `listing.txt`.
- FFmpeg comes from `ffmpeg-static` (no system install). Playwright's Chromium is installed once with `npx playwright install chromium`.
- Plan corrections to the spec: (a) the spec said FFmpeg is installed in Phase 2; it isn't, so this plan uses `ffmpeg-static`. (b) The spec put the post pack in StarNet's OUTBOX; here the reel folder *is* the post pack, so the scripts and the agent share one place — point StarNet's file permission at `REELS_DIR`.

### Reel folder contract

| File | Written by | Purpose |
|---|---|---|
| `listing.draft.txt` | Reel Producer | Proposed made-up listing |
| `listing.txt` | Monty (rename = approval) | Input to `reel:record` |
| `raw.webm` | `reel:record` | Screen recording |
| `result.json` | `reel:record` | The analysis Motormind produced (from the Garage) |
| `timeline.json` | `reel:record` | `{ "resultsAtSec": number, "durationSec": number }` |
| `captions.srt` | Reel Producer | Hook (0–2 s) + on-screen captions |
| `video.mp4` | `reel:finish` | Postable reel |
| `instagram.txt`, `youtube.txt`, `tiktok.txt` | Reel Producer | Post text, hashtags, motormind.nz link, "Listing is fictional" |

## Review Focus

1. **A check that fails or times out** (OpenAI 429, network) — `reel:record` exits non-zero with a clear message and leaves no `raw.webm` that looks finished.
2. **Malformed `captions.srt`** from the agent (missing index, `.` instead of `,` in times, end before start, cue past video end) — `reel:finish` refuses with the line number, never produces a half-captioned video.
3. **Windows paths with spaces or a drive colon** in `REELS_DIR` — FFmpeg's `subtitles=` filter needs them escaped; the video must still build.
4. **Running `reel:record` twice on the same folder** — refuses to overwrite `raw.webm` unless `--force`.
5. **Very long results** (big alternatives list) — scrolling still finishes within 60 s of results appearing; speed rises rather than the reel running long.

---

### Task 1: Tooling + SRT parser

**Files:**
- Modify: `package.json` — devDependencies `playwright@1.65.2`, `ffmpeg-static@5.3.0`; scripts `"reel:record": "node scripts/record-reel.mjs"`, `"reel:finish": "node scripts/finish-reel.mjs"`
- Create: `scripts/reel/srt.mjs`
- Test: `test/reel-srt.test.mjs`

**Interfaces:**
- Produces:
  ```js
  /** @returns {{ index: number, startSec: number, endSec: number, text: string }[]} */
  export function parseSrt(text, { maxSec } = {}); // throws Error("captions.srt line N: <reason>")
  ```

- [ ] **Step 1: Install** `npm install -D playwright@1.65.2 ffmpeg-static@5.3.0`, then `npx playwright install chromium`. Expected: both succeed.
- [ ] **Step 2: Write failing tests:**
  - `parses two cues` — standard SRT (`00:00:00,000 --> 00:00:02,000`, CRLF and LF both) → 2 cues with `startSec 0, endSec 2`, multi-line text joined with `\n`.
  - `rejects dot milliseconds` — `00:00:00.000` → throws matching `/line 2/`.
  - `rejects end before start` → throws `/line 2: end before start/`.
  - `rejects a cue past maxSec` — `maxSec: 10`, cue ending at 12 s → throws `/past the end of the video/`.
  - `rejects empty file` → throws `/no captions/`.
  - `rejects overlapping cues` → throws `/overlaps/`.
- [ ] **Step 3: Run** `npm test` — Expected: new tests FAIL (module missing).
- [ ] **Step 4: Implement `parseSrt`.**
- [ ] **Step 5: Run** `npm test` — Expected: all pass.
- [ ] **Step 6: Commit** `feat: reel tooling + SRT parser`.

### Task 2: Scroll timing

**Files:**
- Create: `scripts/reel/scroll.mjs`
- Test: `test/reel-scroll.test.mjs`

**Interfaces:**
- Produces:
  ```js
  /** Evenly spaced scroll targets from the top of the results to the bottom. */
  export function scrollPlan({ startY, endY, viewportHeight, pxPerSec = 120, maxSec = 60, stepMs = 50 });
  // → { steps: number[] /* absolute y per tick */, stepMs: number, durationSec: number }
  ```

- [ ] **Step 1: Write failing tests:**
  - `reading pace` — `startY 0, endY 2400+640, viewportHeight 640` → `durationSec === 20`, last step `=== 2400`, steps non-decreasing.
  - `caps long results at maxSec` — distance 20,000 px → `durationSec === 60`, last step equals the bottom.
  - `nothing to scroll` — `endY <= startY + viewportHeight` → `steps` empty, `durationSec 0`.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement `scrollPlan`.**
- [ ] **Step 4: Run** `npm test` — Expected: pass.
- [ ] **Step 5: Commit** `feat: reel scroll timing`.

### Task 3: FFmpeg arguments

**Files:**
- Create: `scripts/reel/ffmpegArgs.mjs`
- Test: `test/reel-ffmpeg.test.mjs`

**Interfaces:**
- Produces:
  ```js
  export const FICTIONAL_TAG = "Listing is fictional";
  export function escapeFilterPath(path); // for subtitles= on Windows: forward slashes, "\:" for the drive colon, "\'" for quotes
  export function finishArgs({ input, srt, output }); // → string[] for ffmpeg
  ```

- [ ] **Step 1: Write failing tests:**
  - `escapes a Windows drive path` — `C:\Users\monty\Documents\motormind reels\a\captions.srt` → `C\:/Users/monty/Documents/motormind reels/a/captions.srt`.
  - `escapes quotes` — path containing `'` → contains `\'`.
  - `finishArgs` contains, in order, `-i <input>`, a `-vf` value that includes `scale=1080:1920`, `subtitles='<escaped srt>'`, and `drawtext=` with `text='Listing is fictional'`; then `-r 30`, `-c:v libx264`, `-pix_fmt yuv420p`, `-an`, `-movflags +faststart`, `-y`, and ends with `<output>`.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement.** Tag: bottom-left, small white text on a 50% black box, present for the whole video. Subtitles styled `force_style='Fontsize=14,Alignment=8,MarginV=60'` (top-centre, clear of the app's own text). drawtext needs a `fontfile` on Windows: use `C\:/Windows/Fonts/arial.ttf`.
- [ ] **Step 4: Run** `npm test` — Expected: pass.
- [ ] **Step 5: Commit** `feat: reel FFmpeg arguments`.

### Task 4: `reel:record`

**Files:**
- Create: `scripts/record-reel.mjs`

**Interfaces:**
- Consumes: `scrollPlan` (Task 2).
- CLI: `npm run reel:record -- <slug> [--force]` → folder `REELS_DIR/<slug>`.

- [ ] **Step 1: Implement.**
  - Refuse (exit 1, message) if `listing.txt` is missing ("Approve the draft by renaming listing.draft.txt to listing.txt"), if `raw.webm` exists without `--force`, or if `BASE_URL` doesn't answer.
  - Chromium headless, context `viewport 360×640`, `deviceScaleFactor 3`, `isMobile true`, `recordVideo { dir: <tmp>, size: { width: 1080, height: 1920 } }`; `addInitScript` sets `localStorage["motormind.roastMode"] = "1"`.
  - Open `/?rec=1`, wait 1.5 s on the empty screen, type `listing.txt` into the listing textarea at a visible pace (~40 chars/s, capped at 6 s total by pasting the rest), press the start button (`getByRole("button", { name: /start/i })`).
  - Wait for the "Share the verdict" button (timeout 90 s; on timeout or an on-page error, exit 1 and delete the partial video). Record `resultsAtSec`.
  - Scroll from the top of the results to the "Share the verdict" button with `scrollPlan`, then hold 2 s.
  - Read the newest entry of `localStorage["motormind.garage.v1"]` → `result.json` (its `analysis`). Write `timeline.json`. Close the context and move the video to `raw.webm`.
- [ ] **Step 2: Verify** with a test folder `REELS_DIR/test-s2000/listing.txt` (a made-up S2000 listing) against `npm run build && npm run start`:
  - `npm run reel:record -- test-s2000` → exit 0; `raw.webm`, `result.json` (`analysis.mode === "roast"`), `timeline.json` exist.
  - Second run without `--force` → exit 1, "already recorded".
  - Folder without `listing.txt` → exit 1 with the approval hint.
  - Stop the server and run again with `--force` → exit 1 "Motormind isn't running at <BASE_URL>", no `raw.webm` left behind.
  - Watch `raw.webm`: typing is visible, Roast Mode result appears, the scroll is readable, no feedback control.
- [ ] **Step 3: Commit** `feat: reel:record — film a roast in a phone viewport`.

### Task 5: `reel:finish`

**Files:**
- Create: `scripts/finish-reel.mjs`

**Interfaces:**
- Consumes: `parseSrt` (Task 1), `finishArgs` (Task 3), `ffmpeg-static` default export (path to the binary).
- CLI: `npm run reel:finish -- <slug>`.

- [ ] **Step 1: Implement.** Require `raw.webm` and `captions.srt`; validate with `parseSrt(text, { maxSec: timeline.durationSec })` and exit 1 with its message on failure; spawn FFmpeg with `finishArgs`; write to `video.part.mp4` and rename to `video.mp4` only on exit 0.
- [ ] **Step 2: Verify** with the Task 4 folder plus a hand-written `captions.srt` (hook 0–2 s, two more cues):
  - `npm run reel:finish -- test-s2000` → exit 0; `video.mp4` plays at 1080×1920 with captions at the top and "Listing is fictional" bottom-left throughout.
  - Break the SRT (dot milliseconds) → exit 1 naming the line; no `video.mp4` written.
  - Run once with `REELS_DIR` set to a path containing a space → still builds.
- [ ] **Step 3: Commit** `feat: reel:finish — captions + fictional tag to MP4`.

### Task 6: Reel Producer agent + docs

**Files:**
- Create: `docs/agents/reel-producer.md`
- Modify: `ROADMAP.md` (Phase 3 entry)

- [ ] **Step 1: Write `docs/agents/reel-producer.md`** — the StarNet agent's instructions, copy-paste ready:
  - Role, the reel folder contract table, and the two hand-offs (draft → Monty renames; after `reel:record` → captions + post text).
  - Listing rules: invent it; typical NZ seller voice; a real make/model/year is fine, but no real person, phone, plate, address or photo; never copy a real listing; no slurs or attacks on protected characteristics; roast the car and the pitch, never a person.
  - Captions: first cue 0–2 s is the hook; total ≤ 6 cues; each ≤ 2 lines × 32 chars; all cues end before `timeline.durationSec`; use `,` milliseconds.
  - Post text per platform, plus a suggested NZ-evening posting time in `instagram.txt`: hook line, 1–2 sentences, `motormind.nz`, "Listing is fictional — the roast is real.", ≤ 8 hashtags (NZ car scene), TikTok ≤ 150 chars before hashtags.
  - Permissions: read/write `REELS_DIR` only; no posting, no repo access, no web browsing needed.
- [ ] **Step 2: Update ROADMAP.md** with a short Phase 3 entry (commands, folder contract link, one-time setup: `npx playwright install chromium`).
- [ ] **Step 3: Verify** by following the doc end-to-end once: draft → rename → record → write captions + post text from `result.json` → finish. Expected: a complete folder matching the contract.
- [ ] **Step 4: Commit** `docs: Reel Producer agent instructions + roadmap`.
