// Which "share a listing straight to Motormind" setup fits this device.
// Android Chrome can install the app and put it in the share menu. iPhone
// can't — Safari has no web share target — so iPhone users get an Apple
// Shortcut that opens the same /share-target page Android uses. Desktop
// users paste links, so they get neither prompt.
// No imports, so `node --test` can load it directly.

export type Platform = { os: "ios" | "android" | "desktop"; installed: boolean };

export function detectPlatform({
  userAgent,
  maxTouchPoints,
  standalone,
}: {
  userAgent: string;
  maxTouchPoints: number;
  standalone: boolean;
}): Platform {
  // iPadOS asks for the desktop site by default and reports a Mac; a Mac
  // has no touch screen, so touch points tell them apart
  const ios = /iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);
  const os = ios ? "ios" : /Android/i.test(userAgent) ? "android" : "desktop";
  return { os, installed: standalone };
}

export function currentPlatform(): Platform {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return detectPlatform({ userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints ?? 0, standalone });
}

// What the Shortcut's "Text" action is built from: this, then the shared
// item URL-encoded. The share page pulls the listing link out of the text
// the same way it does for an Android share.
export function shortcutShareUrl(origin: string): string {
  return `${origin}/share-target?text=`;
}

// Set in Vercel once the Shortcut has an iCloud link. Until then the setup
// page shows the steps to build it by hand.
export const IOS_SHORTCUT_URL = process.env.NEXT_PUBLIC_IOS_SHORTCUT_URL || "";
