// Remembers which bio link this tab arrived through, so a finished check can
// be counted against it. First link wins. The tag goes when the tab closes.
import { parseSource, sourceFromPath, type Source } from "./checkStats";

const KEY = "mm_src";

export function rememberSource(): void {
  const source = sourceFromPath(window.location.pathname);
  if (source === "none") return;
  try {
    if (!sessionStorage.getItem(KEY)) sessionStorage.setItem(KEY, source);
  } catch {
    // Storage blocked: the check still works, it just counts as "none"
  }
}

export function visitSource(): Source {
  try {
    return parseSource(sessionStorage.getItem(KEY));
  } catch {
    return "none";
  }
}
