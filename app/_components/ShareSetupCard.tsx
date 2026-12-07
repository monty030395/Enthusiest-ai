"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { currentPlatform, type Platform } from "../_lib/platform";
import { promptInstall, useInstallState } from "../_lib/installPrompt";

// Tells phone users they can send a listing straight from Trade Me or
// Marketplace's Share button instead of copying links. Android: install the
// app (it then appears in the share menu). iPhone: add the Shortcut (Safari
// web apps can't join the share menu). Hidden on desktop, on an installed
// Android app, and for good once dismissed — /share keeps the full steps.
const DISMISS_KEY = "motormind.shareSetup.dismissed";
const DISMISS_EVENT = "motormind:sharesetup";

function isDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function dismiss() {
  try {
    window.localStorage.setItem(DISMISS_KEY, "1");
  } catch {
    // private browsing — it'll just come back next visit
  }
  window.dispatchEvent(new Event(DISMISS_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(DISMISS_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(DISMISS_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// Platform never changes within a visit; cache it so the snapshot is stable
let platformCache: Platform | null = null;
function platformSnapshot(): Platform {
  return (platformCache ??= currentPlatform());
}

export default function ShareSetupCard({ variant }: { variant: "top" | "after" }) {
  const dismissed = useSyncExternalStore(subscribe, isDismissed, () => true);
  const platform = useSyncExternalStore(() => () => {}, platformSnapshot, () => null);
  const install = useInstallState();

  if (!platform || platform.os === "desktop") return null;

  // Installing from the card is the moment to say what to do next, so that
  // confirmation shows even though the card would otherwise hide
  if (platform.os === "android" && install === "installed") {
    return (
      <Shell onDismiss={dismiss}>
        <p className="font-display text-sm font-bold text-ink">Installed.</p>
        <p className="text-sm text-ink-muted leading-relaxed">
          Next time you&apos;re on a Trade Me or Marketplace listing, tap <b className="text-ink font-semibold">Share</b> and
          pick <b className="text-ink font-semibold">Motormind</b>. We pull the listing and start the check.
        </p>
      </Shell>
    );
  }

  if (dismissed) return null;
  if (platform.os === "android" && platform.installed) return null;

  const android = platform.os === "android";
  const action =
    android && install === "ready" ? (
      <ActionButton onClick={() => promptInstall()}>Install app</ActionButton>
    ) : (
      <ActionLink href={android ? "/share#android" : "/share#iphone"}>{android ? "Show me how" : "Set it up"}</ActionLink>
    );

  // Above the input it's one compact row, so Start stays on the first
  // phone screen; after a result there's room to explain
  if (variant === "top") {
    return (
      <Shell onDismiss={dismiss} compact>
        <p className="text-sm text-ink-muted leading-snug">
          <b className="text-ink font-semibold">Skip the copy and paste.</b>{" "}
          {android ? "Install the app and share listings straight to it." : "Share listings straight from Trade Me."}
        </p>
        <div className="flex-none">{action}</div>
      </Shell>
    );
  }

  return (
    <Shell onDismiss={dismiss}>
      <p className="font-display text-sm font-bold text-ink">Next time, skip the copy and paste.</p>
      {android ? (
        <p className="text-sm text-ink-muted leading-relaxed">
          Install Motormind, then tap <b className="text-ink font-semibold">Share</b> on any Trade Me or Marketplace listing
          and pick <b className="text-ink font-semibold">Motormind</b>.
        </p>
      ) : (
        <p className="text-sm text-ink-muted leading-relaxed">
          Add the Motormind Shortcut once. Then tap <b className="text-ink font-semibold">Share</b> on any Trade Me or
          Marketplace listing, scroll down past the app icons, and pick{" "}
          <b className="text-ink font-semibold">Check with Motormind</b>.
        </p>
      )}
      {action}
    </Shell>
  );
}

function Shell({ children, onDismiss, compact = false }: { children: React.ReactNode; onDismiss: () => void; compact?: boolean }) {
  const layout = compact ? "flex items-center gap-3 py-2.5" : "py-4 space-y-2";
  return (
    <div className={`relative rounded-xl bg-dial/60 ring-1 ring-glow-500/40 border-l-2 border-glow-400 pl-4 pr-11 ${layout}`}>
      {children}
      <button
        type="button"
        aria-label="Hide this tip"
        onClick={onDismiss}
        className={`absolute right-1.5 w-9 ${compact ? "top-1/2 -translate-y-1/2" : "top-1.5"} h-9 inline-flex items-center justify-center text-ink-faint hover:text-ink-muted transition-colors`}
      >
        <span aria-hidden="true" className="text-lg leading-none">×</span>
      </button>
    </div>
  );
}

const actionClass =
  "inline-flex items-center min-h-10 px-3.5 whitespace-nowrap rounded-lg bg-glow-500/15 ring-1 ring-glow-500/50 text-glow-300 font-mono text-xs font-semibold uppercase tracking-[0.12em] hover:bg-glow-500/25 transition-colors";

function ActionButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={actionClass}>
      {children}
    </button>
  );
}

function ActionLink({ children, href }: { children: React.ReactNode; href: string }) {
  return (
    <Link href={href} className={actionClass}>
      {children}
    </Link>
  );
}
