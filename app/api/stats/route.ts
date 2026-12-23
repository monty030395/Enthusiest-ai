import { NextRequest, NextResponse } from "next/server";
import { bearerMatches } from "../../_lib/bearer";
import { MAX_RANGE_DAYS, parseRange, tallyDay } from "../../_lib/checkStats";
import { listCheckPathnames } from "../../_lib/checkStore";

// Finished checks and failures per NZ day and bio link, for the weekly reel review.
// Refuses outright unless STATS_TOKEN is set and matches — a missing env var
// never leaves this open.
export async function GET(req: NextRequest) {
  if (!bearerMatches(req.headers.get("authorization"), process.env.STATS_TOKEN)) {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }

  const params = req.nextUrl.searchParams;
  const range = parseRange(params.get("from"), params.get("to"));
  if (!range) {
    return NextResponse.json(
      { error: `\`from\` and \`to\` must be YYYY-MM-DD, in order, and at most ${MAX_RANGE_DAYS} days.` },
      { status: 400 }
    );
  }

  try {
    const entries = await Promise.all(
      range.days.map(async (day) => [day, tallyDay(day, await listCheckPathnames(day))] as const)
    );
    return NextResponse.json({ days: Object.fromEntries(entries) });
  } catch (err) {
    console.error("Stats error:", err);
    return NextResponse.json({ error: "Stats failed." }, { status: 500 });
  }
}
