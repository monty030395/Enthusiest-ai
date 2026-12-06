"use client";

import { useSyncExternalStore } from "react";

// Android Chrome fires beforeinstallprompt once, early in the page load,
// and only offers its install dialog through that event. PwaInit calls
// listenForInstallPrompt on mount so the event is caught however late the
// share card renders; the card then reads it from this store.
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type InstallState = "unavailable" | "ready" | "installed";

let deferred: InstallPromptEvent | null = null;
let state: InstallState = "unavailable";
const listeners = new Set<() => void>();
let listening = false;

function set(next: InstallState) {
  state = next;
  listeners.forEach((l) => l());
}

export function listenForInstallPrompt() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  // The event often fires before React hydrates; the inline script in the
  // root layout parks it on window so it isn't lost
  const early = (window as Window & { __mmInstallPrompt?: InstallPromptEvent }).__mmInstallPrompt;
  if (early) {
    deferred = early;
    set("ready");
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we show our own button instead of Chrome's mini bar
    deferred = e as InstallPromptEvent;
    set("ready");
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    set("installed");
  });
}

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const event = deferred;
  deferred = null; // the event can only be used once
  await event.prompt();
  const { outcome } = await event.userChoice;
  set(outcome === "accepted" ? "installed" : "unavailable");
  return outcome === "accepted";
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => state,
    () => "unavailable"
  );
}
