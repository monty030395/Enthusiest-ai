// Builds the FFmpeg command that turns a raw reel recording into the
// postable MP4: 1080x1920, captions burned in at the top, and the
// "Listing is fictional" tag bottom-left for the whole video.
// Caption styling lives in the ASS file (see ass.mjs), not here.

export const FICTIONAL_TAG = "Listing is fictional";

// Arial ships with every Windows install; drawtext needs an explicit font file there
const FONT = "C\\:/Windows/Fonts/arial.ttf";

// Paths inside an FFmpeg filter: forward slashes, the drive colon escaped
// (it's the filter option separator), quotes escaped.
export function escapeFilterPath(path) {
  return path.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
}

/** @param {{ input: string, subs: string, output: string }} opts  subs = an .ass file */
export function finishArgs({ input, subs, output }) {
  const filters = [
    "scale=1080:1920:force_original_aspect_ratio=decrease",
    "pad=1080:1920:(ow-iw)/2:(oh-ih)/2",
    `subtitles='${escapeFilterPath(subs)}'`,
    [
      `drawtext=fontfile='${FONT}'`,
      `text='${FICTIONAL_TAG}'`,
      "x=24",
      // Above the bottom ~20% that Reels/TikTok cover with username, caption and buttons
      "y=h-th-420",
      "fontsize=40",
      "fontcolor=white",
      "box=1",
      "boxcolor=black@0.5",
      "boxborderw=12",
    ].join(":"),
  ].join(",");

  return [
    "-i", input,
    "-vf", filters,
    "-r", "30",
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-an",
    "-movflags", "+faststart",
    "-y",
    output,
  ];
}
