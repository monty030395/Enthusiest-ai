"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import Link from "next/link";
import { type Analysis } from "./_lib/analysis";
import { compressImage } from "./_lib/images";
import { saveCheck } from "./_lib/garage";
import { takeSharedListing } from "./_lib/sharedListing";
import { isRoastMode } from "./_lib/roastMode";
import { rememberSource, visitSource } from "./_lib/visitSource";
import { extractTradeMeUrl } from "./_lib/trademe";
import { extractFacebookUrl, FACEBOOK_HINT } from "./_lib/facebook";
import { V_RED } from "./_components/badges";
import { Card, CheckProgress, StartButton, Tacho } from "./_components/ui";
import Masthead from "./_components/Masthead";
import ListingHowTo from "./_components/ListingHowTo";
import ExampleResult from "./_components/ExampleResult";
import AnalysisResults from "./_components/AnalysisResults";
import FeedbackPrompt from "./_components/FeedbackPrompt";
import ShareSetupCard from "./_components/ShareSetupCard";

export default function Home() {
  const [inputMode, setInputMode] = useState<"text" | "images">("text");
  const [images, setImages] = useState<{ file: File; dataUrl: string }[]>([]);
  const [pastedText, setPastedText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Analysis | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [inputCollapsed, setInputCollapsed] = useState(false);
  const [urlHint, setUrlHint] = useState("");
  const [urlHintVisible, setUrlHintVisible] = useState(false);
  // Set when the user arrived via the Android share sheet — remembered so the
  // saved check can link back to the listing it came from
  const [listingUrl, setListingUrl] = useState<string | undefined>();
  const [fetchingListing, setFetchingListing] = useState(false);
  // The listing's title, when we pulled it ourselves and so know its first
  // line is the title. Pasted text has no reliable title, so it gets none
  const [checkingTitle, setCheckingTitle] = useState<string | undefined>();

  // Fetches the listing behind a Trade Me or Facebook link and analyses it
  // straight away. Any failure (not configured, actor down, the site blocking it)
  // drops back to asking for the description, which is where we were before.
  async function pullListing(url: string, fallbackHint: string) {
    setListingUrl(url);
    setError("");
    setUrlHint("");
    setUrlHintVisible(false);
    setFetchingListing(true);
    let text: string | undefined;
    let hint = fallbackHint;
    try {
      const res = await fetch("/api/listing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, source: visitSource() }),
      });
      if (res.ok) text = ((await res.json()) as { text?: string }).text;
      // The Vercel WAF rate-limit rule on /api/listing answers 429 before
      // the function runs — every fetch costs Apify credit
      else if (res.status === 429) hint = "You've pulled a lot of listings in a short space — give it a minute and share it again, or paste the description below.";
    } catch {
      text = undefined;
    } finally {
      setFetchingListing(false);
    }
    if (text) {
      setPastedText(text);
      const firstLine = text.split("\n")[0]?.trim();
      setCheckingTitle(firstLine && firstLine.length <= 90 && !firstLine.includes(":") ? firstLine : undefined);
      analyse(text, url);
    } else {
      setUrlHint(hint);
      setTimeout(() => setUrlHintVisible(true), 10);
      // The input unfolds again (500ms) with the hint under the textarea;
      // take them to it rather than leaving them at the top of the page
      setTimeout(() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        hintRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      }, 550);
    }
  }

  useEffect(() => rememberSource(), []);

  // A share lands in sessionStorage, which doesn't exist during SSR, so it
  // can only be picked up after mount. It's read once and consumed, so it
  // can't be a useSyncExternalStore snapshot, and lazy useState would make
  // the server and first client render disagree. One extra render on
  // arrival from the share sheet is the cost.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const shared = takeSharedListing();
    if (!shared) return;
    setListingUrl(shared.listingUrl);
    if (shared.text) {
      setPastedText(shared.text);
    } else if (extractFacebookUrl(shared.listingUrl)) {
      // Facebook shares a link too — fetch it the same way
      pullListing(shared.listingUrl!, FACEBOOK_HINT);
    } else if (shared.listingUrl) {
      // Trade Me shares a link, not the description — go and get it
      pullListing(
        shared.listingUrl,
        "Got the link, but couldn't pull the listing itself. Copy the listing description and paste it below — that's the part we actually read. The link stays attached to your check."
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, on arrival from the share sheet
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // The progress card renders below the hero, how-to and input, which on a
  // phone is well off screen, so a shared listing looked like it did nothing.
  // While a pull or check runs the input folds away and the progress card
  // sits at the top. A failure unfolds it again with the hint or error.
  // Pull -> analyse hand over in one render, so this fires once per run.
  const working = fetchingListing || loading;
  const collapsed = inputCollapsed || working;
  useEffect(() => {
    if (!working) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }, [working]);

  // Same for a failed check: the error sits by the start button, below the
  // fold once the input has unfolded again
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      errorRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    }, 550);
    return () => clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 350);
    return () => clearTimeout(timer);
  }, [result]);

  function handleReset() {
    setResult(null);
    setInputCollapsed(false);
    setImages([]);
    setPastedText("");
    setError("");
    setUrlHint("");
    setUrlHintVisible(false);
    setListingUrl(undefined);
    setCheckingTitle(undefined);
    if (fileInputRef.current) fileInputRef.current.value = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const addImages = useCallback((files: FileList | File[]) => {
    Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .forEach((file) => {
        compressImage(file).then((dataUrl) =>
          setImages((prev) => [...prev, { file, dataUrl }])
        );
      });
  }, []);

  // Win+Shift+S -> Ctrl+V only ever puts an image on the clipboard, never
  // text, so this never fights the textarea's own onPaste (handlePaste
  // below) — that one only ever sees text-only pastes.
  useEffect(() => {
    function handleGlobalPaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles = Array.from(items)
        .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
        .map((item) => item.getAsFile())
        .filter((f): f is File => f !== null);
      if (imageFiles.length === 0) return;
      e.preventDefault();
      setInputMode("images");
      addImages(imageFiles);
    }
    window.addEventListener("paste", handleGlobalPaste);
    return () => window.removeEventListener("paste", handleGlobalPaste);
  }, [addImages]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      addImages(e.dataTransfer.files);
    },
    [addImages]
  );

  // urlOverride covers calls made before a setListingUrl has re-rendered
  async function analyse(textOverride?: string, urlOverride?: string) {
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const body = inputMode === "text"
        ? { pastedText: textOverride ?? pastedText, roast: isRoastMode(), source: visitSource() }
        : { images: images.map((i) => i.dataUrl), roast: isRoastMode(), source: visitSource() };

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.status === 413) {
        setError("Those screenshots are too big to send in one go — remove a couple, or crop them to the parts of the listing that matter.");
        return;
      }
      // Vercel/proxy errors aren't always JSON — don't let the parse throw
      // masquerade as a network failure
      let data: { error?: string } | Analysis | null = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (!res.ok || !data) {
        setError((data as { error?: string } | null)?.error || "Couldn't finish that check — give it another go.");
      } else {
        const analysis = data as Analysis;
        setResult(analysis);
        setInputCollapsed(true);
        saveCheck(analysis, urlOverride ?? listingUrl);
      }
    } catch {
      setError("Network error — check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const content = e.clipboardData.getData("text");
    if (content.includes("trademe.co.nz")) {
      e.preventDefault();
      setPastedText("");
      const url = extractTradeMeUrl(content);
      const fallbackHint = "Open that listing in Trade Me, copy the full description text and paste it here — we'll handle the rest.";
      if (url) {
        pullListing(url, fallbackHint);
      } else {
        setUrlHint(fallbackHint);
        setUrlHintVisible(false);
        setTimeout(() => setUrlHintVisible(true), 10);
      }
    } else if (extractFacebookUrl(content) && content.trim().startsWith("http")) {
      // A bare Facebook link — go and get the listing behind it
      e.preventDefault();
      setPastedText("");
      pullListing(extractFacebookUrl(content)!, FACEBOOK_HINT);
    } else if (content.length > 50 && !content.startsWith("http")) {
      setUrlHint("");
      setUrlHintVisible(false);
      setTimeout(() => analyse(content), 100);
    } else {
      setUrlHint("");
      setUrlHintVisible(false);
    }
  }

  const canAnalyse = inputMode === "text" ? pastedText.trim().length > 0 : images.length > 0;

  const inputModeLabels: Record<"text" | "images", string> = { text: "Link or Text", images: "Screenshots" };

  return (
    <div className="min-h-screen bg-carbon-950 text-ink font-sans">

      <Masthead active="analyse" />

      {/* Once the input folds away the page starts tight under the masthead,
          so a result's dash sits as high as it can */}
      <main className={`max-w-3xl mx-auto px-5 pb-6 space-y-6 ${collapsed ? "pt-3" : "pt-6"}`}>

        {/* Collapsible: Hero + Input */}
        <div className={`overflow-hidden transition-all duration-500 ease-in-out ${collapsed ? "max-h-0 mb-0 opacity-0 pointer-events-none" : "max-h-[2400px] opacity-100"}`}>
          <div className="space-y-5">

        {/* Hero */}
        <div>
          <h2 className="font-display text-[2.6rem] sm:text-5xl font-bold text-ink leading-[1.02] tracking-tight [text-wrap:balance]">
            Is this car worth your money?
          </h2>
          <p className="mt-3 text-ink-muted text-sm leading-relaxed max-w-md">
            Paste a Trade Me or Facebook Marketplace link. Get the red flags, a price check and what to ask the seller.
          </p>
          <p className="mt-2 text-ink text-sm font-semibold">Free, no sign-up.</p>
        </div>

        {/* Input card — first thing under the headline so Start is on the
            first phone screen; the how-to folds away below it */}
        <div className="rounded-xl bg-dial/60 ring-1 ring-line overflow-hidden">
          <div className="flex border-b border-line">
            {(["text", "images"] as const).map((m) => (
              <button
                key={m}
                onClick={() => { setInputMode(m); setError(""); setCheckingTitle(undefined); }}
                className={`flex-1 min-h-12 font-mono text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                  inputMode === m
                    ? "text-ink border-b-2 border-glow-400 bg-white/[0.03]"
                    : "text-ink-faint hover:text-ink-muted"
                }`}
              >
                {inputModeLabels[m]}
              </button>
            ))}
          </div>

          <div className="p-5 space-y-4">
            {inputMode === "images" && (
              <div>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  className={`border border-dashed rounded-lg p-8 text-center cursor-pointer transition-all ${
                    dragging
                      ? "border-glow-400 bg-glow-500/10"
                      : "border-line-strong hover:border-glow-500/50 hover:bg-white/[0.03]"
                  }`}
                >
                  <p className="text-sm text-ink-muted font-medium">
                    Drop screenshots here or <span className="text-glow-400">tap to browse</span>
                  </p>
                  <p className="font-mono text-xs text-ink-faint mt-2">
                    Screenshot the listing — price, KMs, description, seller notes
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => e.target.files && addImages(e.target.files)}
                />
                {images.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {images.map((img, i) => (
                      <div key={i} className="relative group">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.dataUrl}
                          alt={`Screenshot ${i + 1}`}
                          className="w-16 h-16 object-cover rounded-lg border border-line-strong"
                        />
                        <button
                          aria-label={`Remove screenshot ${i + 1}`}
                          onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-glow-500 rounded-full text-carbon-950 text-sm font-bold flex items-center justify-center leading-none sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {inputMode === "text" && (
              <div className="space-y-2.5">
                <textarea
                  value={pastedText}
                  onChange={(e) => {
                    setPastedText(e.target.value);
                    setCheckingTitle(undefined);
                    if (urlHint) { setUrlHint(""); setUrlHintVisible(false); }
                  }}
                  onPaste={handlePaste}
                  placeholder="Paste a listing link, or the listing's full description — the more detail the better"
                  rows={4}
                  className="w-full bg-carbon-900/80 border border-line rounded-lg px-4 py-3.5 text-base sm:text-sm text-ink placeholder:text-ink-faint placeholder:font-mono focus:outline-none focus:border-glow-500/60 transition-all resize-none"
                />
                {urlHint && (
                  <div
                    ref={hintRef}
                    className="flex gap-2.5 bg-glow-500/10 border border-glow-600/40 rounded-lg px-4 py-3 transition-opacity duration-300"
                    style={{ opacity: urlHintVisible ? 1 : 0 }}
                  >
                    <span className="text-glow-400 flex-shrink-0 font-bold">→</span>
                    <p className="text-glow-300/90 text-sm leading-relaxed">{urlHint}</p>
                  </div>
                )}
              </div>
            )}

            {error && (
              <div ref={errorRef} className="flex gap-3 rounded-lg px-4 py-3" style={{ backgroundColor: V_RED.bg, border: `1px solid ${V_RED.border}` }}>
                <span className="flex-shrink-0 font-bold" style={{ color: V_RED.text }}>!</span>
                <p className="text-sm leading-relaxed" style={{ color: V_RED.text }}>{error}</p>
              </div>
            )}

            <div className="flex items-center gap-5 pt-1">
              <StartButton
                onClick={() => analyse()}
                disabled={!canAnalyse || loading || fetchingListing}
                busy={loading}
              />
              <p className="text-sm text-ink-muted leading-relaxed">
                {loading
                  ? "Getting under the hood…"
                  : canAnalyse
                    ? "Press to check this listing. Takes about 20 seconds."
                    : "Add a listing above, then press start."}
              </p>
            </div>
          </div>
        </div>

        <ExampleResult />

        {/* Phones only: share straight from Trade Me instead of pasting.
            Below the example, so nobody is asked to install before they
            know what they'd get */}
        <ShareSetupCard variant="home" />

        <ListingHowTo />

          </div>{/* end space-y-5 */}
        </div>{/* end collapsible */}

        {/* New Analysis button — visible at top when input is collapsed */}
        {inputCollapsed && (
          <button
            onClick={handleReset}
            className="w-full border border-line hover:border-line-strong text-ink-faint hover:text-ink-muted rounded-lg py-3 font-mono text-xs font-medium uppercase tracking-[0.12em] transition-all flex items-center justify-center gap-2"
          >
            <span className="text-glow-400 text-sm leading-none">+</span> New Check
          </button>
        )}

        {/* Results anchor */}
        <div ref={resultsRef} />

        {/* Pulling a shared/pasted listing from Trade Me or Facebook */}
        {fetchingListing && (
          <Card className="p-12 flex flex-col items-center gap-6">
            <Tacho />
            <p className="font-display text-ink font-bold text-sm uppercase tracking-[0.12em]">Pulling the listing</p>
          </Card>
        )}

        {/* Loading */}
        {loading && (
          <Card className="p-12">
            {/* A roast check makes two calls, so it runs longer */}
            <CheckProgress title={checkingTitle} seconds={isRoastMode() ? 35 : 20} />
          </Card>
        )}

        {/* Results */}
        {result && !loading && (
          <div className="space-y-4">
            <AnalysisResults analysis={result} />

            <FeedbackPrompt analysis={result} />

            <ShareSetupCard variant="after" />

            <p className="font-mono text-xs text-ink-faint text-center">
              Saved to your <Link href="/garage" className="text-glow-400 hover:text-glow-300 transition-colors">Garage</Link> — on this device only.
            </p>

            {/* Reset */}
            <button
              onClick={handleReset}
              className="w-full border border-line hover:border-line-strong text-ink-faint hover:text-ink-muted rounded-lg py-3.5 font-mono text-xs font-medium uppercase tracking-[0.12em] transition-all"
            >
              Check Another Listing
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
