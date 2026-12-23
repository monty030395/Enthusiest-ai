import Link from "next/link";
import type { Metadata } from "next";
import Masthead from "../_components/Masthead";

export const metadata: Metadata = {
  title: "Privacy Policy — Motormind",
  description: "Privacy policy for Motormind — NZ Car Buying Copilot.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-carbon-950 text-ink font-sans">

      <Masthead />

      <main className="max-w-3xl mx-auto px-5 py-12 space-y-10">

        <div>
          <h1 className="font-display text-3xl font-extrabold text-ink tracking-tight">Privacy Policy</h1>
          <p className="mt-2 font-mono text-ink-faint text-xs">Last updated December 2026</p>
        </div>

        <section className="space-y-3">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-glow-400">Data we collect</h2>
          <div className="h-px bg-line" />
          <p className="text-ink-muted text-sm leading-relaxed">
            Motormind doesn&apos;t need an account, login or any identifying information. We collect three
            things, none linked to you: optional feedback you choose to send, anonymous visit counts, and a count
            of checks that finished or failed.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-glow-400">Your Garage</h2>
          <div className="h-px bg-line" />
          <p className="text-ink-muted text-sm leading-relaxed">
            Completed checks are saved to your device&apos;s local browser storage (your Garage) so you can
            revisit and compare them. They never leave your device — nothing is uploaded, synced, or visible
            to us. You can remove individual checks or clear the lot at any time from the Garage page, and
            clearing your browser data removes them too. The only exceptions are a check you choose to share
            (see Shared links) and the car&apos;s make, model and year if you send feedback on it (see Feedback).
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-glow-400">Listing data</h2>
          <div className="h-px bg-line" />
          <p className="text-ink-muted text-sm leading-relaxed">
            Listing content you submit — whether screenshots or pasted text — is used solely
            to generate your analysis. It is not stored, logged, or cached after your request is complete.
            Each analysis is generated fresh on demand.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-glow-400">Shared links</h2>
          <div className="h-px bg-line" />
          <p className="text-ink-muted text-sm leading-relaxed">
            This is the one case where a check leaves your device. When you tap Share on a check or a tally,
            that single result is uploaded so it can be viewed at a motormind.nz link — no account, no name,
            nothing about you attached, just the analysis itself. The rest of your Garage stays local.
          </p>
          <p className="text-ink-muted text-sm leading-relaxed">
            Treat a shared link as public: anyone who has it can open it, and search engines could index it if
            it gets posted somewhere public. The stored file itself is private — it can only be read by
            Motormind to build that page, never fetched directly. Shared links are deleted automatically 90
            days after they are created. If you want one removed sooner, email the address below with the link.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-glow-400">Feedback</h2>
          <div className="h-px bg-line" />
          <p className="text-ink-muted text-sm leading-relaxed">
            If you use &ldquo;How did we do?&rdquo; under a check, we store your thumbs up or down, any comment
            you type, whether it was a Roast Mode check, the car&apos;s make, model and year, and when you sent it
            (plus which version of the app you were on). Nothing else —
            not the listing, your screenshots, your IP address or anything that identifies you. Feedback is
            deleted automatically 30 days after you send it. To help us read it, feedback text is sorted by an
            AI model through OpenRouter, using only providers that don&apos;t keep the data. Please don&apos;t
            include your name or contact details.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-glow-400">AI processing</h2>
          <div className="h-px bg-line" />
          <p className="text-ink-muted text-sm leading-relaxed">
            Listing content is sent to OpenAI&apos;s API to generate your analysis. This is subject to{" "}
            <a
              href="https://openai.com/policies/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink underline underline-offset-2 decoration-glow-500/50 hover:decoration-glow-400 transition-colors"
            >
              OpenAI&apos;s privacy policy
            </a>
            . We do not send any personal information to OpenAI — only the listing content you provide.
            Feedback text is processed as described under Feedback.
          </p>
          <p className="text-ink-muted text-sm leading-relaxed">
            When you give us a Trade Me or Facebook Marketplace link, we send that link to{" "}
            <a
              href="https://apify.com/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink underline underline-offset-2 decoration-glow-500/50 hover:decoration-glow-400 transition-colors"
            >
              Apify
            </a>
            , a web-data service, to fetch the public listing. Only the link is sent.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-glow-400">Usage limits</h2>
          <div className="h-px bg-line" />
          <p className="text-ink-muted text-sm leading-relaxed">
            To keep Motormind running for everyone, there&apos;s a daily limit on checks, and a short-term limit on
            sharing and feedback. To count these we turn your IP address into a scrambled code that can&apos;t be
            turned back into the address. The code is held in the server&apos;s memory only, never written to
            storage or logs, and is gone whenever the server restarts.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-glow-400">Cookies &amp; tracking</h2>
          <div className="h-px bg-line" />
          <p className="text-ink-muted text-sm leading-relaxed">
            Motormind doesn&apos;t use cookies or tracking. We count visits anonymously with Vercel Web
            Analytics, which records page views and which site sent you, without cookies or personal data.
          </p>
          <p className="text-ink-muted text-sm leading-relaxed">
            We also count how many checks finish or fail each day, how many Trade Me and Facebook links we
            couldn&apos;t open, and whether the person came through our Instagram, TikTok or YouTube link. If you did, your browser remembers which one until you close the
            tab (in session storage, not a cookie) and sends it along with your check or listing link. Each count
            holds only that, what finished or failed, and when — not the listing, the result, your IP address or anything
            that identifies you. Counts are deleted automatically after 90 days.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-glow-400">Contact</h2>
          <div className="h-px bg-line" />
          <p className="text-ink-muted text-sm leading-relaxed">
            Privacy questions can be sent to{" "}
            <a
              href="mailto:monty.wood1289@gmail.com"
              className="text-ink underline underline-offset-2 decoration-glow-500/50 hover:decoration-glow-400 transition-colors"
            >
              monty.wood1289@gmail.com
            </a>
          </p>
        </section>

        <div className="pt-4">
          <Link
            href="/"
            className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-ink-faint hover:text-ink-muted transition-colors"
          >
            ← Back to app
          </Link>
        </div>

      </main>
    </div>
  );
}
