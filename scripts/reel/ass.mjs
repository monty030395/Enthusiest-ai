// Converts parsed SRT cues into an ASS subtitle file laid out on a real
// 1080x1920 canvas. Burning SRT directly makes libass use a 4:3 script space,
// which puts captions left-of-centre (or huge) on a vertical video.

const pad = (n, w = 2) => String(n).padStart(w, "0");

function assTime(sec) {
  const cs = Math.round(sec * 100);
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  return `${h}:${pad(m)}:${pad(s)}.${pad(cs % 100)}`;
}

// Braces start ASS override tags; a caption must never be able to inject one
const clean = (text) => text.replace(/\{/g, "(").replace(/\}/g, ")").replace(/\r?\n/g, "\\N");

// White bold Arial, top-centre, on a ~60% black box (BorderStyle 3 draws
// the box in OutlineColour; colours are &HAABBGGRR, AA = transparency)
const STYLE =
  "Style: Reel,Arial,64,&H00FFFFFF,&H00FFFFFF,&H66000000,&H66000000,-1,0,0,0,100,100,0,0,3,18,0,8,70,70,230,1";

/** @param {{ startSec: number, endSec: number, text: string }[]} cues */
export function cuesToAss(cues) {
  return [
    "[Script Info]",
    "ScriptType: v4.00+",
    "PlayResX: 1080",
    "PlayResY: 1920",
    "WrapStyle: 0",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    STYLE,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ...cues.map((c) => `Dialogue: 0,${assTime(c.startSec)},${assTime(c.endSec)},Reel,,0,0,0,,${clean(c.text)}`),
    "",
  ].join("\n");
}
