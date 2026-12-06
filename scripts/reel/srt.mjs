// Parses and validates the captions.srt the Reel Producer agent writes.
// Strict on purpose: a malformed file should stop `reel:finish` with the
// line number, never produce a half-captioned video.

const TIME = /^(\d{2}):(\d{2}):(\d{2}),(\d{3})$/;

function toSec(stamp, lineNo) {
  const m = TIME.exec(stamp.trim());
  if (!m) throw new Error(`captions.srt line ${lineNo}: bad time "${stamp.trim()}" (use HH:MM:SS,mmm)`);
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
}

/**
 * @param {string} text
 * @param {{ maxSec?: number }} [opts]
 * @returns {{ index: number, startSec: number, endSec: number, text: string }[]}
 */
export function parseSrt(text, { maxSec } = {}) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const cues = [];
  let i = 0;

  while (i < lines.length) {
    if (lines[i].trim() === "") {
      i++;
      continue;
    }

    const indexLine = i + 1;
    if (!/^\d+$/.test(lines[i].trim())) {
      throw new Error(`captions.srt line ${indexLine}: expected a cue number`);
    }
    const index = Number(lines[i].trim());

    const timeLineNo = i + 2;
    const timeLine = lines[i + 1] ?? "";
    const parts = timeLine.split("-->");
    if (parts.length !== 2) {
      throw new Error(`captions.srt line ${timeLineNo}: expected "start --> end"`);
    }
    const startSec = toSec(parts[0], timeLineNo);
    const endSec = toSec(parts[1], timeLineNo);
    if (endSec <= startSec) throw new Error(`captions.srt line ${timeLineNo}: end before start`);
    if (maxSec !== undefined && endSec > maxSec) {
      throw new Error(`captions.srt line ${timeLineNo}: runs past the end of the video (${maxSec}s)`);
    }

    const prev = cues[cues.length - 1];
    if (prev && startSec < prev.endSec) {
      throw new Error(`captions.srt line ${timeLineNo}: overlaps the previous caption`);
    }

    i += 2;
    const body = [];
    while (i < lines.length && lines[i].trim() !== "") body.push(lines[i++].trim());
    if (body.length === 0) throw new Error(`captions.srt line ${timeLineNo + 1}: caption has no text`);

    cues.push({ index, startSec, endSec, text: body.join("\n") });
  }

  if (cues.length === 0) throw new Error("captions.srt: no captions found");
  return cues;
}
