import { NextRequest, NextResponse } from "next/server";
import { SHARE_TTL_DAYS } from "../../../_lib/shared";
import { FEEDBACK_PREFIX, FEEDBACK_TTL_DAYS } from "../../../_lib/feedback";
import { CHECKS_PREFIX, CHECKS_TTL_DAYS } from "../../../_lib/checkStats";
import { purgeExpired, shareStoreConfigured } from "../../../_lib/shareStore";

const DAY_MS = 24 * 60 * 60 * 1000;

// Daily Vercel cron (see vercel.json). Deletes shared links, feedback and check
// counts past the TTLs the privacy policy promises — without this the promises would be
// a lie.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }
  if (!shareStoreConfigured()) {
    return NextResponse.json({ error: "No blob store configured." }, { status: 503 });
  }
  try {
    const removed = await purgeExpired(SHARE_TTL_DAYS * DAY_MS);
    const feedbackRemoved = await purgeExpired(FEEDBACK_TTL_DAYS * DAY_MS, FEEDBACK_PREFIX);
    const checksRemoved = await purgeExpired(CHECKS_TTL_DAYS * DAY_MS, CHECKS_PREFIX);
    return NextResponse.json({ removed, feedbackRemoved, checksRemoved });
  } catch (err) {
    console.error("Purge error:", err);
    return NextResponse.json({ error: "Purge failed." }, { status: 500 });
  }
}
