"use client";

import { useState } from "react";
import { type Analysis } from "../_lib/analysis";
import { FEEDBACK_MAX_TEXT, type FeedbackRating } from "../_lib/feedback";
import { Card } from "./ui";

type Phase = "idle" | "rated" | "sending" | "sent" | "error";

// Reel recordings load the app at /?rec=1 so this control stays off camera.
// Only ever rendered after a check finishes (client-side), never during
// server rendering, so reading window here can't cause a hydration mismatch.
function isRecording(): boolean {
  return typeof window !== "undefined" && new URLSearchParams(window.location.search).get("rec") === "1";
}

// "How did we do?" — shown under a fresh check on the home page only (not in
// the Garage or on shared links). Sends a thumbs up/down and an optional
// comment; nothing that identifies the person (see the privacy page).
export default function FeedbackPrompt({ analysis }: { analysis: Analysis }) {
  const [recording] = useState(isRecording);
  const [forAnalysis, setForAnalysis] = useState(analysis);
  const [phase, setPhase] = useState<Phase>("idle");
  const [rating, setRating] = useState<FeedbackRating | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  // A new check starts the control over
  if (forAnalysis !== analysis) {
    setForAnalysis(analysis);
    setPhase("idle");
    setRating(null);
    setText("");
    setError("");
  }

  if (recording) return null;

  async function send() {
    if (!rating || phase === "sending" || phase === "sent") return;
    setPhase("sending");
    setError("");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          rating,
          text,
          mode: analysis.mode === "roast" ? "roast" : "serious",
          vehicle: {
            make: analysis.vehicle?.make ?? "",
            model: analysis.vehicle?.model ?? "",
            year: analysis.vehicle?.year ?? "",
          },
        }),
      });
      if (res.ok) {
        setPhase("sent");
        return;
      }
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? "Couldn't send that. Give it another go.");
      setPhase("error");
    } catch {
      setError("Couldn't send that. Check your connection and try again.");
      setPhase("error");
    }
  }

  if (phase === "sent") {
    return (
      <Card className="px-5 py-4">
        <p className="font-mono text-xs text-ink-muted text-center">Cheers — that helps.</p>
      </Card>
    );
  }

  const thumb = (value: FeedbackRating, label: string, glyph: string) => (
    <button
      type="button"
      aria-label={label}
      aria-pressed={rating === value}
      disabled={rating !== null}
      onClick={() => {
        setRating(value);
        setPhase("rated");
      }}
      className={`h-11 w-14 rounded-lg border text-lg transition-all ${
        rating === value
          ? "border-glow-500 bg-glow-500/10"
          : "border-line hover:border-line-strong disabled:opacity-40"
      }`}
    >
      {glyph}
    </button>
  );

  return (
    <Card className="px-5 py-4 space-y-3">
      <div className="flex items-center justify-between gap-4">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
          How did we do?
        </p>
        <div className="flex gap-2">
          {thumb("up", "Good check", "👍")}
          {thumb("down", "Bad check", "👎")}
        </div>
      </div>

      {rating && (
        <div className="space-y-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={FEEDBACK_MAX_TEXT}
            rows={3}
            placeholder={rating === "up" ? "What did it get right? (optional)" : "What did it get wrong? (optional)"}
            className="w-full rounded-lg bg-carbon-950/60 border border-line focus:border-glow-600 outline-none px-3 py-2 text-sm text-ink placeholder:text-ink-faint resize-none"
          />
          <p className="font-mono text-xs text-ink-faint">
            Optional. Don&apos;t include your name or contact details.
          </p>
          <button
            type="button"
            onClick={send}
            disabled={phase === "sending"}
            className="w-full border border-glow-600/50 hover:border-glow-500 disabled:border-line disabled:text-ink-faint text-glow-400 hover:text-glow-300 rounded-lg py-3 font-mono text-xs font-medium uppercase tracking-[0.12em] transition-all"
          >
            {phase === "sending" ? "Sending..." : "Send"}
          </button>
          {phase === "error" && <p className="font-mono text-xs text-ink-muted text-center">{error}</p>}
        </div>
      )}
    </Card>
  );
}
