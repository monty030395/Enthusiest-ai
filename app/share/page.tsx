import type { Metadata } from "next";
import Masthead from "../_components/Masthead";
import InstallButton from "../_components/InstallButton";
import { IOS_SHORTCUT_URL, shortcutShareUrl } from "../_lib/platform";

export const metadata: Metadata = {
  title: "Share listings to Motormind",
  description: "Send a Trade Me or Facebook Marketplace listing straight to Motormind from your phone's Share button.",
};

// The Shortcut always points at production: it's built once on someone's
// phone and outlives any preview deployment
const SHORTCUT_TEXT = shortcutShareUrl("https://www.motormind.nz");

const b = "text-ink font-semibold";

export default function SharePage() {
  return (
    <div className="min-h-screen bg-carbon-950 text-ink font-sans">
      <Masthead />

      <main className="max-w-3xl mx-auto px-5 py-10 space-y-10">
        <div>
          <h1 className="font-display text-[2.1rem] sm:text-4xl font-bold text-ink leading-[1.05] tracking-tight [text-wrap:balance]">
            Share listings straight to Motormind
          </h1>
          <p className="mt-3 text-ink-muted text-sm leading-relaxed max-w-md">
            Set your phone up once, then tap <b className={b}>Share</b> on any Trade Me or Facebook Marketplace listing and
            send it to Motormind. No copying links.
          </p>
        </div>

        <section id="iphone" className="scroll-mt-20 space-y-4">
          <SectionHeading>iPhone</SectionHeading>

          {IOS_SHORTCUT_URL ? (
            <div className="space-y-3">
              <Steps
                items={[
                  <>Tap the button below, then <b className={b}>Add Shortcut</b>.</>,
                  <>On a listing in the Trade Me app, Facebook or Safari, tap <b className={b}>Share</b>.</>,
                  <>
                    Scroll down past the row of app icons. <b className={b}>Check with Motormind</b> is in the list
                    underneath. Tap it, and we pull the listing and start the check.
                  </>,
                ]}
              />
              <a
                href={IOS_SHORTCUT_URL}
                className="inline-flex items-center min-h-11 px-5 rounded-lg bg-glow-500/15 ring-1 ring-glow-500/50 text-glow-300 font-mono text-xs font-semibold uppercase tracking-[0.12em] hover:bg-glow-500/25 transition-colors"
              >
                Get the Shortcut
              </a>
            </div>
          ) : (
            <p className="text-sm text-ink-muted leading-relaxed">
              iPhone can&apos;t add websites to the Share menu, but an Apple Shortcut can. It takes about two minutes to
              build in the Shortcuts app, and you only do it once.
            </p>
          )}

          <details className="group rounded-xl bg-dial/60 ring-1 ring-line" open={!IOS_SHORTCUT_URL}>
            <summary className="flex items-center justify-between gap-3 px-5 min-h-12 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              <span className="font-display text-sm font-semibold text-glow-400">
                {IOS_SHORTCUT_URL ? "Or build the Shortcut yourself" : "Build the Shortcut"}
              </span>
              <span className="text-ink-faint text-xs transition-transform group-open:rotate-180" aria-hidden="true">▼</span>
            </summary>
            <div className="px-5 pb-5">
              <Steps
                items={[
                  <>Open the <b className={b}>Shortcuts</b> app, tap <b className={b}>+</b>, and name it <b className={b}>Check with Motormind</b>.</>,
                  <>Tap <b className={b}>ⓘ</b> and turn on <b className={b}>Show in Share Sheet</b>. Under Share Sheet Types, keep just <b className={b}>URLs</b> and <b className={b}>Text</b>.</>,
                  <>Add the action <b className={b}>URL Encode</b>. Its input should be <b className={b}>Shortcut Input</b>.</>,
                  <>
                    Add the action <b className={b}>Text</b> and type the address below, then insert the{" "}
                    <b className={b}>URL Encoded Text</b> variable straight after the <code className="font-mono text-glow-400">=</code>.
                    <code className="mt-2 block break-all rounded-lg bg-carbon-900 ring-1 ring-line px-3 py-2 font-mono text-xs text-glow-300 select-all">
                      {SHORTCUT_TEXT}
                    </code>
                  </>,
                  <>Add the action <b className={b}>Open URLs</b>. It opens the Text from the step before.</>,
                  <>Done. On a listing, tap <b className={b}>Share</b>, scroll down past the app icons, and pick <b className={b}>Check with Motormind</b> from the list.</>,
                ]}
              />
            </div>
          </details>

          <Note>
            It won&apos;t be in the row of app icons with Messages and Mail. Shortcuts sit in the list below them. Want it
            nearer the top? Scroll to the bottom of the menu, tap <b className={b}>Edit Actions</b>, and add Check with
            Motormind to your favourites.
          </Note>
          <Note>
            The Shortcut opens Motormind in Safari, so checks you run this way are saved to Safari&apos;s Garage on this
            phone. If you&apos;ve also added Motormind to your Home Screen, that icon keeps a separate Garage.
          </Note>
        </section>

        <section id="android" className="scroll-mt-20 space-y-4">
          <SectionHeading>Android</SectionHeading>
          <InstallButton />
          <Steps
            items={[
              <>Open <b className={b}>motormind.nz</b> in Chrome.</>,
              <>Tap <b className={b}>⋮</b>, then <b className={b}>Install app</b> (on some phones it says <b className={b}>Add to Home screen</b>).</>,
              <>On a listing in the Trade Me app, Facebook or Chrome, tap <b className={b}>Share</b> and pick <b className={b}>Motormind</b>. We pull the listing and start the check.</>,
            ]}
          />
          <Note>
            Not in your Share menu? Give it a minute after installing. If it still isn&apos;t there, remove Motormind from
            your home screen and install it again from Chrome.
          </Note>
        </section>

        <section className="space-y-4">
          <SectionHeading>On a computer</SectionHeading>
          <p className="text-sm text-ink-muted leading-relaxed">
            Copy the listing&apos;s link from the address bar and paste it into the box on the Check page.
          </p>
        </section>
      </main>
    </div>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <>
      <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-glow-400">{children}</h2>
      <div className="h-px bg-line" />
    </>
  );
}

function Steps({ items }: { items: React.ReactNode[] }) {
  return (
    <ol className="space-y-3">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <span className="flex-none w-6 h-6 rounded-full bg-carbon-800 ring-1 ring-line-strong font-mono text-xs text-glow-400 inline-flex items-center justify-center">
            {i + 1}
          </span>
          <div className="text-sm text-ink-muted leading-relaxed pt-0.5 min-w-0">{item}</div>
        </li>
      ))}
    </ol>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-ink-faint leading-relaxed border-l-2 border-line-strong pl-3">{children}</p>;
}
