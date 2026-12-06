"use client";

import { promptInstall, useInstallState } from "../_lib/installPrompt";

// Shown only when Chrome has offered to install (Android, not yet
// installed). Everywhere else the written steps on /share do the job.
export default function InstallButton() {
  const install = useInstallState();

  if (install === "installed") {
    return (
      <p className="text-sm text-ink leading-relaxed">
        Installed. Now tap <b className="font-semibold">Share</b> on a listing and pick{" "}
        <b className="font-semibold">Motormind</b>.
      </p>
    );
  }
  if (install !== "ready") return null;

  return (
    <button
      type="button"
      onClick={() => promptInstall()}
      className="inline-flex items-center min-h-11 px-5 rounded-lg bg-glow-500/15 ring-1 ring-glow-500/50 text-glow-300 font-mono text-xs font-semibold uppercase tracking-[0.12em] hover:bg-glow-500/25 transition-colors"
    >
      Install Motormind
    </button>
  );
}
