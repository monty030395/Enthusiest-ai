// Builds the FFmpeg command that turns a raw reel recording into the
// postable MP4: 1080x1920, captions burned in at the top, and the
// "Listing is fictional" tag bottom-left for the whole video.

export const FICTIONAL_TAG = "Listing is fictional";

// Arial ships with every Windows install; drawtext needs an explicit font file there
const FONT = "C\\:/Windows/Fonts/arial.ttf";

// Paths inside an FFmpeg filter: forward slashes, the drive colon escaped
// (it's the filter option separator), quotes escaped.
export function escapeFilterPath(path) {
  return path.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
}

export function finishArgs({ input, srt, output }) {
  const filters = [
    "scale=1080:1920:force_original_aspect_ratio=decrease",
    "pad=1080:1920:(ow-iw)/2:(oh-ih)/2",
    `subtitles='${escapeFilterPath(srt)}':force_style='Fontsize=14,Alignment=8,MarginV=60'`,
    [
      `drawtext=fontfile='${FONT}'`,
      `text='${FICTIONAL_TAG}'`,
      "x=24",
      "y=h-th-40",
      "fontsize=34",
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
