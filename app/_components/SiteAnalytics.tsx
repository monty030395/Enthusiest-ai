"use client";

import { Analytics } from "@vercel/analytics/next";
import { stripQuery } from "../_lib/analyticsEvent";

// Client wrapper so the layout (a server component) can pass beforeSend —
// functions can't cross from server to client components as props.
export default function SiteAnalytics() {
  return <Analytics beforeSend={stripQuery} />;
}
