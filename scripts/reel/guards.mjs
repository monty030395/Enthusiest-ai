// Small safety checks shared by reel:record and reel:finish.

// Captions are timed against one particular take. After a --force re-record
// they no longer line up, so reel:finish refuses until they're rewritten.
export function captionsOutdated(captionsMtimeMs, timelineMtimeMs) {
  return captionsMtimeMs < timelineMtimeMs;
}

// FFmpeg's filter syntax has no working escape for ' inside a quoted path,
// so a reels folder containing one would fail mid-render.
export function unsafeReelsDir(path) {
  return path.includes("'");
}
