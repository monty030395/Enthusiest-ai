# Feedback Button & Analytics (Phase 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an anonymous "How did we do?" feedback control to fresh checks, a token-guarded export for the Feedback Sorter, 30-day auto-deletion, rate limiting on both public write endpoints, cookieless Vercel Web Analytics, and a privacy page that says all of this truthfully.

**Architecture:** Pure, dependency-free modules in `app/_lib/` (validation, rate limiting, auth) carry the logic and are unit-tested with Node's built-in test runner. A server-only `feedbackStore.ts` mirrors `shareStore.ts` (private Vercel Blob in production, temp-dir fallback in dev). Thin route handlers wire them together; a client component renders the control under fresh results only.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4, `@vercel/blob`, `@vercel/analytics`, `node --test` (Node 24, native type stripping).

**Spec:** `docs/superpowers/specs/2026-12-06-marketing-feedback-loop-design.md` — this plan covers **Phase 1 only**. Phases 3 (recording script) and 5 (ops repo + sorter) get their own plans; Phases 2, 4 and 6 are setup checklists, not code in this repo.

## Global Constraints

- Prerequisite: `feature/roast-mode` is merged to `main` (this plan uses `Analysis.mode?: "roast"`). Branch from `main`: `feature/feedback-and-analytics`.
- Read `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md` before writing route handlers (AGENTS.md: this Next.js has breaking changes).
- **Commits:** Monty's rule — stop for Monty's OK before any commit, push or merge unless Monty has authorised commits for this plan. Use `git commit -F <file>` (PowerShell mangles multi-line `-m`).
- Feedback text: trimmed, max **500** characters. No email field.
- Stored feedback holds only: rating, text, mode, vehicle make/model/year, submittedAt, appVersion. **Never** listing text, screenshots, IP addresses, or anything identifying.
- Every feedback item is deleted **30 days after submission**, exported or not.
- IPs are used only as a salted SHA-256 hash in an in-memory rate limiter; never stored or logged.
- Export endpoint requires `Authorization: Bearer <FEEDBACK_EXPORT_TOKEN>`; if the env var is unset, it refuses (401), never serves.
- Feedback control is hidden when the page URL has `rec=1`.
- Feedback control appears only under a fresh check on the home page — not in the Garage, not on `/c/<id>` shared pages.
- Follow the existing theme tokens (carbon/ink/ember, mono uppercase labels) and `REDESIGN_NOTES.md`.

## Review Focus

1. **Double submit** (double-tap on mobile) — expect one stored item; the control disables after the first send.
2. **Empty, whitespace-only or 2,000-character text** — whitespace becomes no text; over-500 is rejected server-side (400), and the textarea's `maxLength` stops it client-side.
3. **Blob store not configured** (preview without token) — `POST /api/feedback` returns 503 and the UI says "Feedback isn't switched on here" instead of a generic error.
4. **`FEEDBACK_EXPORT_TOKEN` missing or wrong** — export returns 401 in both cases; an empty-string header must not match an unset secret.
5. **Vehicle fields missing or "Not specified"** (vague listings) — feedback still saves; vehicle fields are stored as given, truncated to 60 chars, never required.

---

### Task 1: Test runner + feedback validation

**Files:**
- Modify: `package.json` (add `"test": "node --test test/"`)
- Create: `app/_lib/feedback.ts`
- Test: `test/feedback.test.mjs`

**Interfaces:**
- Produces:
  ```ts
  export const FEEDBACK_MAX_TEXT = 500;
  export const FEEDBACK_TTL_DAYS = 30;
  export const FEEDBACK_PREFIX = "feedback/";
  export type FeedbackRating = "up" | "down";
  export type FeedbackInput = {
    rating: FeedbackRating;
    text: string;               // "" when none
    mode: "roast" | "serious";
    vehicle: { make: string; model: string; year: string };
  };
  export type FeedbackItem = FeedbackInput & { submittedAt: string; appVersion: string };
  export function parseFeedbackInput(body: unknown): FeedbackInput | null;
  ```
- `app/_lib/feedback.ts` imports nothing (so `node --test` can load it directly).

- [ ] **Step 1: Write the failing tests** in `test/feedback.test.mjs`, importing `../app/_lib/feedback.ts`:
  - `accepts a minimal thumbs-up` — `{rating:"up", mode:"serious", vehicle:{make:"Honda",model:"S2000",year:"2004"}}` → `text === ""`, other fields equal.
  - `trims text and treats whitespace-only as empty` — `text:"   "` → `""`; `text:"  great  "` → `"great"`.
  - `rejects text over 500 chars` — `"a".repeat(501)` → `null`; `"a".repeat(500)` → not null.
  - `rejects bad rating or mode` — `rating:"meh"` → `null`; `mode:"spicy"` → `null`.
  - `defaults missing vehicle fields to empty strings and truncates to 60` — `vehicle:{}` → all `""`; `make:"x".repeat(80)` → length 60.
  - `rejects non-objects` — `null`, `"hi"`, `[]` → `null`.
  - `ignores extra fields` — input with `ip:"1.2.3.4", listing:"..."` → result has no `ip` or `listing` key.

- [ ] **Step 2: Run** `npm test` — Expected: FAIL (module not found).

- [ ] **Step 3: Implement** the constants, types and `parseFeedbackInput` in `app/_lib/feedback.ts`. Build the result object field by field (never spread the input).

- [ ] **Step 4: Run** `npm test` — Expected: 7 passing.

- [ ] **Step 5: Commit** (after Monty's OK): `feat: feedback input validation + node test runner`.

### Task 2: Rate limiter and bearer check

**Files:**
- Create: `app/_lib/rateLimit.ts`, `app/_lib/bearer.ts`
- Test: `test/rateLimit.test.mjs`, `test/bearer.test.mjs`

**Interfaces:**
- Produces:
  ```ts
  // rateLimit.ts — in-memory, per server instance (good enough at current traffic; spec calls)
  export function createRateLimiter(opts: { limit: number; windowMs: number }):
    { allow(key: string, now?: number): boolean };
  // bearer.ts
  export function bearerMatches(header: string | null, secret: string | undefined): boolean;
  ```
- Neither file imports anything.

- [ ] **Step 1: Write the failing tests:**
  - `allows up to limit then blocks` — limit 3, window 60_000: calls 1–3 at `now=0` → `true`, 4th → `false`.
  - `keys are independent` — key "a" exhausted, key "b" still `true`.
  - `window resets` — after exhausting at `now=0`, `allow("a", 60_001)` → `true`.
  - `prunes old keys` — after 10,000 distinct keys at `now=0` and one call at `now=120_000`, internal size isn't observable; instead assert `allow` still returns `true` for a new key and the test completes under 1s.
  - `bearerMatches`: `("Bearer s3cret","s3cret")` → `true`; `("Bearer wrong","s3cret")` → `false`; `(null,"s3cret")` → `false`; `("Bearer ", undefined)` → `false`; `("Bearer ", "")` → `false`; `("bearer s3cret","s3cret")` → `false` (exact scheme).

- [ ] **Step 2: Run** `npm test` — Expected: new tests FAIL.

- [ ] **Step 3: Implement.** Limiter: `Map<string, {count, resetAt}>`; on each `allow`, if map size > 5,000 delete expired entries. `bearerMatches`: return `false` unless `secret` is a non-empty string; compare with a constant-time comparison of equal-length strings.

- [ ] **Step 4: Run** `npm test` — Expected: all passing.

- [ ] **Step 5: Commit** (after Monty's OK): `feat: in-memory rate limiter and bearer check`.

### Task 3: Feedback store + purge by prefix

**Files:**
- Create: `app/_lib/feedbackStore.ts` (server-only header comment, like `shareStore.ts`)
- Modify: `app/_lib/shareStore.ts` — `purgeExpired(olderThanMs: number, prefix: string = PREFIX)`
- Modify: `app/api/share/purge/route.ts` — also purge feedback

**Interfaces:**
- Consumes: `FeedbackItem`, `FEEDBACK_PREFIX`, `FEEDBACK_TTL_DAYS` (Task 1).
- Produces:
  ```ts
  export function feedbackStoreConfigured(): boolean;
  export async function putFeedback(item: FeedbackItem): Promise<void>;
  export async function listFeedbackSince(sinceMs: number): Promise<FeedbackItem[]>; // oldest first
  ```

- [ ] **Step 1: Implement `feedbackStore.ts`.** Same `hasBlob` / `useLocalFallback` rules as `shareStore.ts` (dev temp dir `motormind-feedback`). Key: `feedback/<submittedAt with : and . replaced by ->-<newShareId(6)>.json`, `access: "private"`, `addRandomSuffix: false`. `listFeedbackSince` lists the prefix, filters by `uploadedAt >= sinceMs`, fetches each with `get(..., { access: "private" })`, skips unreadable ones.

- [ ] **Step 2: Generalise `purgeExpired`** with the `prefix` parameter (default keeps today's `c/` behaviour).

- [ ] **Step 3: Extend the purge route** to run `purgeExpired(FEEDBACK_TTL_DAYS * 86_400_000, FEEDBACK_PREFIX)` after the shares purge and return `{ removed, feedbackRemoved }`.

- [ ] **Step 4: Verify** `npx tsc --noEmit` — Expected: no errors. `npm run lint` — Expected: no new errors.

- [ ] **Step 5: Commit** (after Monty's OK): `feat: feedback blob store; purge feedback after 30 days`.

### Task 4: Feedback API routes + rate limit on share

**Files:**
- Create: `app/api/feedback/route.ts` (POST), `app/api/feedback/export/route.ts` (GET)
- Modify: `app/api/share/route.ts` (rate limit)
- Create: `app/_lib/clientKey.ts`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces:
  ```ts
  // clientKey.ts (server-only; uses node:crypto)
  export function clientKey(req: Request): string; // sha256(RATE_LIMIT_SALT + first x-forwarded-for IP), hex; "anon" when no IP
  ```
  - `POST /api/feedback` body `FeedbackInput` → `200 {ok:true}` | `400 {error}` | `413` | `429 {error}` | `503 {error:"Feedback isn't switched on here."}`
  - `GET /api/feedback/export?since=<ISO>` → `200 {items: FeedbackItem[]}` | `400` (bad `since`) | `401`
  - `since` omitted → last 30 days.

- [ ] **Step 1: Implement `POST /api/feedback`.** Order: configured? (503) → rate limit 5 per 10 min per `clientKey` (429 "Easy — try again in a few minutes.") → body ≤ 4,000 bytes (413) → `parseFeedbackInput` (400) → add `submittedAt: new Date().toISOString()`, `appVersion: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "dev"` → `putFeedback`. Never log the body or the IP.

- [ ] **Step 2: Implement the export route** with `bearerMatches(req.headers.get("authorization"), process.env.FEEDBACK_EXPORT_TOKEN)`.

- [ ] **Step 3: Rate-limit `/api/share`:** 10 per 10 min per `clientKey`, 429 "Slow down — try again in a few minutes." Closes the ROADMAP backlog item.

- [ ] **Step 4: Verify against the dev server** (local fallback, no Blob token). Start with `RATE_LIMIT_SALT=dev FEEDBACK_EXPORT_TOKEN=devtoken npm run dev`, then:
  - `curl -s -X POST localhost:3000/api/feedback -H "content-type: application/json" -d '{"rating":"up","mode":"serious","vehicle":{"make":"Honda","model":"S2000","year":"2004"}}'` → `{"ok":true}`
  - same with `"text":"<501 a's>"` → 400
  - 6th POST within 10 min → 429
  - `curl -s localhost:3000/api/feedback/export` → 401; with `-H "authorization: Bearer devtoken"` → `items` contains the S2000 entry, no `ip` field.

- [ ] **Step 5: Commit** (after Monty's OK): `feat: feedback + export API; rate-limit share`.

### Task 5: Feedback control on fresh checks

**Files:**
- Create: `app/_components/FeedbackPrompt.tsx` (`"use client"`)
- Modify: `app/page.tsx` (render below `<AnalysisResults analysis={result} />`, `key` tied to the result so it resets per check)

**Interfaces:**
- Consumes: `Analysis` (`app/_lib/analysis.ts`), `FEEDBACK_MAX_TEXT`, `POST /api/feedback`.
- Produces: `export default function FeedbackPrompt({ analysis }: { analysis: Analysis })`.

- [ ] **Step 1: Implement.** States: `idle` → (thumb tapped) `rated` (shows optional textarea, `maxLength={FEEDBACK_MAX_TEXT}`, Send button) → `sending` (button disabled) → `sent` ("Cheers — that helps.") or `error` (shows the API's `error` message, allows retry). Thumb buttons disable once tapped. `mode` = `analysis.mode === "roast" ? "roast" : "serious"`. Returns `null` when `new URLSearchParams(window.location.search).get("rec") === "1"` (read in an effect, render nothing until checked, so there's no hydration mismatch). Label copy: "How did we do?"; hint under textarea: "Optional. Don't include your name or contact details."

- [ ] **Step 2: Verify in the browser** (dev server, preview tools): run a check → control appears under the results; tap 👎, type text, Send → "Cheers — that helps." and the export shows the item; double-tap Send → one item; reload `/?rec=1` and run a check → no control; open the Garage and a `/c/<id>` link → no control. Screenshot the control on a mobile viewport (375×812).

- [ ] **Step 3: Commit** (after Monty's OK): `feat: "How did we do?" feedback on fresh checks`.

### Task 6: Vercel Web Analytics + privacy page

**Files:**
- Modify: `package.json` (`npm install @vercel/analytics`; record the installed version in the commit message)
- Modify: `app/layout.tsx` — `import { Analytics } from "@vercel/analytics/next";` render `<Analytics />` after `{children}`
- Modify: `app/privacy/page.tsx`
- Modify: `ROADMAP.md` — mark "Rate limiting on `/api/share`" ✅ and add a short "Feedback & analytics" entry linking the spec

- [ ] **Step 1: Add Analytics** to the layout as above.

- [ ] **Step 2: Update the privacy page.** "Last updated December 2026". Exact copy:
  - **Data we collect:** "Motormind doesn't need an account, login or any identifying information. We collect two things, neither linked to you: optional feedback you choose to send, and anonymous visit counts."
  - New section **Feedback** (after "Shared links"): "If you use "How did we do?" under a check, we store your thumbs up or down, any comment you type, whether it was a Roast Mode check, and the car's make, model and year. Nothing else — not the listing, your screenshots, your IP address or anything that identifies you. Feedback is deleted automatically 30 days after you send it. To help us read it, feedback text is sorted by an AI model through OpenRouter, using only providers that don't keep the data. Please don't include your name or contact details."
  - **AI processing:** keep the OpenAI paragraph; append "Feedback text is processed as described under Feedback."
  - **Cookies & tracking:** "Motormind doesn't use cookies or tracking. We count visits anonymously with Vercel Web Analytics, which records page views and which site sent you, without cookies or personal data."

- [ ] **Step 3: Verify** `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build` — Expected: all succeed. In the browser, the privacy page renders the new sections and the Network tab shows the analytics script loading (`/_vercel/insights/script.js` only on Vercel; locally it logs a debug message instead — expected).

- [ ] **Step 4: Commit** (after Monty's OK): `feat: cookieless Vercel Web Analytics; privacy page for feedback + analytics`.

- [ ] **Step 5: Monty's manual steps** (not code): in the Vercel project **enthusiest-ai** → Analytics → Enable; add env vars `FEEDBACK_EXPORT_TOKEN` (random 32+ chars) and `RATE_LIMIT_SALT` (random) to **Production** (and Preview for testing); open the PR; review and merge.
