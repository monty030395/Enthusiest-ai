import { NextRequest, NextResponse } from "next/server";
import { FEEDBACK_TTL_DAYS } from "../../../_lib/feedback";
import { listFeedbackSince } from "../../../_lib/feedbackStore";
import { bearerMatches } from "../../../_lib/bearer";

// Pulled daily by the Feedback Sorter agent. Refuses outright unless
// FEEDBACK_EXPORT_TOKEN is set and matches — a missing env var never leaves
// this open.
export async function GET(req: NextRequest) {
  if (!bearerMatches(req.headers.get("authorization"), process.env.FEEDBACK_EXPORT_TOKEN)) {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }

  const sinceParam = req.nextUrl.searchParams.get("since");
  let sinceMs = Date.now() - FEEDBACK_TTL_DAYS * 24 * 60 * 60 * 1000;
  if (sinceParam !== null) {
    sinceMs = Date.parse(sinceParam);
    if (Number.isNaN(sinceMs)) {
      return NextResponse.json({ error: "`since` must be an ISO date." }, { status: 400 });
    }
  }

  try {
    const items = await listFeedbackSince(sinceMs);
    return NextResponse.json({ items });
  } catch (err) {
    console.error("Feedback export error:", err);
    return NextResponse.json({ error: "Export failed." }, { status: 500 });
  }
}
