import { NextRequest, NextResponse } from "next/server";
import { parseFeedbackInput, type FeedbackItem } from "../../_lib/feedback";
import { feedbackStoreConfigured, putFeedback } from "../../_lib/feedbackStore";
import { createRateLimiter } from "../../_lib/rateLimit";
import { clientKey } from "../../_lib/clientKey";

// A feedback body is a few hundred bytes; anything much bigger isn't ours
const MAX_BYTES = 4_000;
const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });

// "How did we do?" under a fresh check. Never log the body or the caller's
// IP — the privacy page says feedback isn't linked to you.
export async function POST(req: NextRequest) {
  if (!feedbackStoreConfigured()) {
    return NextResponse.json({ error: "Feedback isn't switched on here." }, { status: 503 });
  }

  if (!limiter.allow(clientKey(req))) {
    return NextResponse.json({ error: "Easy — try again in a few minutes." }, { status: 429 });
  }

  const raw = await req.text();
  if (raw.length > MAX_BYTES) {
    return NextResponse.json({ error: "That's too long to send." }, { status: 413 });
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Couldn't read that feedback." }, { status: 400 });
  }

  const input = parseFeedbackInput(parsedBody);
  if (!input) {
    return NextResponse.json({ error: "Couldn't read that feedback." }, { status: 400 });
  }

  const item: FeedbackItem = {
    ...input,
    submittedAt: new Date().toISOString(),
    appVersion: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "dev",
  };

  try {
    await putFeedback(item);
    return NextResponse.json({ ok: true });
  } catch {
    console.error("Feedback store error");
    return NextResponse.json({ error: "Couldn't send that. Give it another go." }, { status: 500 });
  }
}
