"use client";

import { useEffect } from "react";
import { listenForInstallPrompt } from "./_lib/installPrompt";

export default function PwaInit() {
  useEffect(() => {
    listenForInstallPrompt();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(console.error);
    }
  }, []);

  return null;
}
