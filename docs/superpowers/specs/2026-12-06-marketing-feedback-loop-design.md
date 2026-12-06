# Marketing & Feedback Loop — Design

Status: draft, awaiting Monty's approval.
Approach chosen: **C — split the work** (StarNet for marketing and listening, Claude Code for code).

## Why

Motormind is polished and live, but nobody finds it unless Monty tells them,
and improvements come only from Monty's own testing. The goal is a loop that
gets Motormind in front of NZ car people, collects what they say, and turns the
useful parts into changes Monty reviews — run mostly by agents, cheaply enough
to prove itself before more money goes in. If it works, it becomes the pattern
Monty reuses for other projects.

The idea started from androo.agi's StarNet reels; this design applies that
setup to Motormind rather than copying an Etsy business.

## Goals

1. Post short, faceless, vertical reels about Motormind to Instagram, YouTube
   Shorts and TikTok at a steady cadence.
2. Collect feedback from two places: comments on those posts, and a feedback
   button inside Motormind.
3. Keep that feedback in one sorted log.
4. Turn the best items into code changes on branches, which Monty reviews and
   merges.
5. Stay within **NZ$80/month** (December 2026 onward), with a review at six
   weeks to decide whether to keep going, change course, or raise the budget
   in the new year.

## Non-goals (for this version)

- Automatic posting to any platform. Agents prepare a "post pack"; Monty posts.
- TikTok API access of any kind (its posting and comment APIs need an app
  review). TikTok comments are copied in by hand, or skipped.
- Paid ads. Unspent budget may later boost a reel that's already doing well,
  but that's a separate decision.
- Live Trade Me data or scraping Trade Me (it got the original listing
  importer blocked).
- A StarNet agent that edits Motormind's code.

## Anti-goals (this is a failure even if it "works")

- Anything merges, publishes or posts without Monty's say-so.
- Personal data (feedback text, emails, commenter names) ends up in the
  **public** Enthusiest-ai repo.
- A reel mocks a real seller as a person, or shows their name, face, phone
  number, plate or photos. Roast the car and the listing copy only — same
  rule as Roast Mode itself.
- Spend creeps past the budget without Monty noticing.
- The privacy page says something that's no longer true.

## Constraints

- **Budget:** NZ$80/month total. Hard credit limits are set at the provider,
  not just inside StarNet.
- **Hardware:** this PC — Ryzen 5 2600, 32 GB RAM, Radeon RX 6600 (8 GB).
  Fine for StarNet with cloud models. Local models aren't part of the plan.
- **Privacy page today** says Motormind collects no personal data and uses no
  analytics or tracking. Anything below that collects data must update that
  page in the same change.
- **Etsy-style platform risk** applies to social APIs too: Meta and YouTube
  can change access at any time, so nothing critical depends on them.
- **Monty's working rule:** stop for Monty's OK before commit, push or merge.
  Agents open draft PRs at most.

## Approaches considered

| | What | Trade-off | Verdict |
|---|---|---|---|
| A | Everything in StarNet, including a coding agent | One place to watch; but StarNet is v0.15 with 97 open issues, and coding is the expensive part on a pay-per-token key | Rejected — too much risk and cost on the polished codebase |
| B | Everything in Claude Code | Cheapest (inside the Claude plan) and most reliable on code; no crew/station, doesn't build StarNet experience | Rejected — misses part of why Monty wants this |
| **C** | **StarNet for marketing and listening; Claude Code for code and the launch video** | Cheap models handle the high-volume, low-risk work; code stays with the tool that already knows the repo | **Chosen** |

## The loop

```
 Roast a listing in Motormind ──► Reel Producer (StarNet) ──► post pack in OUTBOX
                                                                    │
                                                         Monty posts │
                                                                    ▼
 In-app feedback button ──┐                     Instagram · YouTube · TikTok
                          ▼                                         │
                 Feedback Sorter (StarNet) ◄──── Comment Reader (StarNet)
                          │
                          ▼
           motormind-ops/feedback/  (private repo)
                          │
           weekly, Monty runs Claude Code
                          ▼
      GitHub issue (paraphrased) + branch + draft PR ──► Monty reviews/merges
```

## Parts

### Phase 0 — Prerequisite: Roast Mode merged

Reels are built around Roast Mode, which is on `feature/roast-mode` and not
yet merged. Finish and merge it first (Monty's call on when).

### Phase 1 — In-app feedback

- A small "How did we do?" control at the end of every analysis result: a
  thumbs up/down plus an optional free-text box (max 500 characters). No
  email field.
- `POST /api/feedback` stores each item as a private JSON file in the
  existing `motormind-shares` Blob store under a `feedback/` prefix. The
  payload holds: rating, text, mode (serious/roast), the car's make/model/year
  from the analysis, a timestamp, and app version — **no** listing text,
  screenshots or anything that identifies the person.
- Rate-limited like any unauthenticated write (see the existing
  `/api/share` rate-limit backlog item; build both together). *(Claude's
  call)* The limiter keys on a salted hash of the IP held in memory/KV with a
  short TTL; IPs are never written to the feedback item or logged, so the
  privacy page can truthfully say feedback isn't linked to you.
- `GET /api/feedback/export?since=<iso>` returns items as JSON, guarded by a
  `FEEDBACK_EXPORT_TOKEN` bearer secret (Production only). This is how the
  Feedback Sorter pulls items. *(Claude's call)* Every feedback item is
  deleted **30 days after it was submitted**, exported or not, by extending
  the existing purge cron to the `feedback/` prefix. No export state is kept.
- Privacy page updated in the same PR: what's collected, why, that it's kept
  30 days, that it's not linked to you, and that it's sorted by an AI model
  through OpenRouter (see Phase 5).
- *(Claude's call)* The feedback control is hidden when the URL has
  `?rec=1`, so it doesn't appear in reel recordings.

### Phase 2 — Launch video

- Install `latent-spaces/brag` as a Claude Code plugin (MIT, ~23k stars; on
  Opus 5.5 it uses `/brag-slim`, which needs no Hyperframes).
- Run `/brag` in the Motormind repo once to make a ~20-second launch reel and
  share copy. Output goes in `brag-output/`, which is git-ignored.
- This is the first post on each platform.

### Phase 3 — Recurring reels: "Motormind roasts a listing"

- **Recording:** a Node script, `scripts/record-reel.mjs` (Playwright,
  dev-only dependency), opens a **local production build** (`next build &&
  next start`, *Claude's call* — keeps takes off the live site's rate limits;
  it still uses the real OpenAI key, which the budget line covers) at
  `/?rec=1` in a 1080×1920 phone viewport,
  pastes a listing's text, turns on Roast Mode, runs the check, scrolls
  through the result at reading pace, and saves an `.mp4`. Text-only input:
  no seller photos in reels.
- **Listing source: made-up composite listings** (Monty's decision,
  2026-12-06). The Reel Producer drafts an invented listing in typical NZ
  seller style for a chosen car (e.g. "2004 WRX, mint, minor rust, $14k
  firm, no tyre kickers") — never copied from a real listing, no real names,
  numbers, plates or photos. Monty approves the text before it's recorded.
  Every reel's post text and an on-screen tag say "Listing is fictional".
  A real listing appears only with the seller's written permission.
- **Reel Producer (StarNet agent):** drafts the composite listing (above);
  then, given the recording and the result, it
  writes on-screen captions, a hook line for the first 2 seconds, per-platform
  post text and hashtags, and suggests a posting time (NZ evening). It
  saves a post pack to the StarNet OUTBOX:
  `video.mp4`, `captions.srt`, `instagram.txt`, `youtube.txt`, `tiktok.txt`.
- **Burning captions** is done with FFmpeg (installed as part of Phase 2).
- **Music:** royalty-free tracks only (e.g. the platforms' own libraries
  chosen at posting time).
- **Cadence target:** two reels a week.

### Phase 4 — Listening

- **Comment Reader (StarNet agent), daily:**
  - YouTube: YouTube Data API v3 `commentThreads.list` with an API key
    (free quota, read-only).
  - Instagram: Instagram API **with Instagram Login** (graph.instagram.com;
    no Facebook Page needed) on Monty's Instagram Professional account, via
    a Meta app in development mode; reads comments on own media only.
    *(Claude's call)* The long-lived token lasts 60 days; Monty refreshes it
    by hand, and the Comment Reader flags it in `TOP.md` 7 days before expiry.
    No agent holds refresh capability.
  - TikTok: Monty pastes comments into a text file in the ops repo when
    there are any worth keeping.
- It pulls new comments since its last run and hands them to the sorter.
  Commenters' usernames are dropped before storage.

### Phase 5 — The feedback log

- **Where:** a new **private** GitHub repo, `motormind-ops`, cloned to
  `C:\Users\monty\Documents\motormind-ops`. Kept out of the public app repo
  because it holds people's words.
- **Feedback Sorter (StarNet agent), daily after the reader:** pulls app
  feedback from `/api/feedback/export`, merges it with new comments, and
  appends to `feedback/YYYY-MM.md`. Each item gets: source, date, a short
  quote, a category (bug · accuracy · feature · praise · noise), and a
  count if it repeats an existing item.
- Once a week it updates `feedback/TOP.md`: the five most-raised items,
  each marked `build-candidate` or `watch`.
- StarNet's file permissions are scoped to this folder only.
- *(Claude's call)* The Sorter's OpenRouter key is restricted to providers
  with zero data retention (OpenRouter's ZDR setting), and the privacy page
  says feedback text is processed by an AI model to sort it.

### Phase 6 — Acting on feedback

- Weekly, Monty opens Claude Code in the Motormind repo and asks it to work
  through `motormind-ops/feedback/TOP.md`.
- For each `build-candidate` Monty agrees with: Claude Code opens a public
  GitHub issue (paraphrased, no quotes or names), makes a branch, implements
  the change with the usual design → plan → review workflow, and opens a
  **draft** PR. Monty reviews and merges.
- Not automated on a schedule at first; a scheduled task can be added once
  the manual run has been done a few times.

## Budget (per month, NZ$)

| Item | Estimate |
|---|---|
| OpenRouter credit for StarNet (cheap, fast models for all three agents) | 20–30, hard limit 30 |
| Motormind's own OpenAI calls for reel checks (~8 checks × ~10k tokens) | under 5 |
| Claude Code work (Phases 1–3 builds, weekly feedback runs) | 0 extra — Claude plan |
| YouTube Data API, Instagram Graph API, Vercel Blob, GitHub private repo | 0 (free tiers) |
| **Held back** | ~45–55 |

## Measuring success (six-week review, mid-January 2027)

- Reels posted (target: 12).
- Followers and views per platform (from each platform's own stats).
- Feedback items collected, and how many turned into merged changes.
- Spend against budget.
- **Visits to motormind.nz** — measured with **Vercel Web Analytics**
  (Monty's decision, 2026-12-06): cookieless, no personal data, counts page
  views and referrers. Added in the Phase 1 PR (`@vercel/analytics`,
  `<Analytics />` in `app/layout.tsx`, enabled in the Vercel project). The
  privacy page's "no cookies, analytics, or tracking" line becomes "no
  cookies or tracking; we count visits anonymously with Vercel Web
  Analytics". Reel post text links to motormind.nz so referrers show which
  platform sent each visit.

## Agents' permissions in StarNet

| Agent | Tools | Can't |
|---|---|---|
| Reel Producer | read recordings folder, write OUTBOX | post, touch the repo |
| Comment Reader | HTTPS to googleapis.com and graph.instagram.com only | write anywhere except a hand-off file |
| Feedback Sorter | read hand-off file, call `/api/feedback/export`, write `motormind-ops/feedback/` | push to GitHub (Monty pushes the ops repo) |

*(Claude's call)* If StarNet v0.15 can't scope an agent to these hosts or
folders, the Comment Reader becomes a plain Node script in `motormind-ops`
(run by Windows Task Scheduler) that writes the hand-off file, and the
StarNet agents only read and write files in `motormind-ops/` — never wider
permissions.

Night Shift stays off until two weeks of clean manual runs. Telegram/Discord
off. One agent added at a time.

## Order of work

1. Merge Roast Mode (Monty).
2. Phase 1 — feedback button (Claude Code, one PR).
3. Phase 2 — `/brag` launch video; set up the three accounts; post it.
4. Phase 3 — record script + Reel Producer; first two roast reels.
5. Phase 5 then 4 — ops repo and Sorter first (works with app feedback
   alone), then the Comment Reader once there are comments to read.
6. Phase 6 — first weekly feedback run.

## Left to the builder

- Exact component placement and styling of the feedback control (follow the
  existing badge/theme system and `REDESIGN_NOTES.md`).
- Which OpenRouter models each agent uses, within the budget.
- Playwright timing details for a readable scroll.
