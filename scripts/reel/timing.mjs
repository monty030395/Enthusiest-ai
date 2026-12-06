// Frame timing for stitching a reel. A roast check takes ~35 s; watching a
// loading screen that long kills a reel, so the wait (from just after Start
// is pressed to just before the result appears) can be squeezed to a few
// seconds. `map` converts a recording time to its time in the final video,
// so timeline.json matches raw.mp4.

const MIN_FRAME_SEC = 0.001;

/**
 * @param {{ at: number }[]} frames  capture times in seconds, ascending
 * @param {number} endAt             when recording stopped
 * @param {{ from: number, to: number, targetSec: number }} [squeeze]
 */
export function frameDurations(frames, endAt, squeeze) {
  const span = squeeze ? squeeze.to - squeeze.from : 0;
  const factor = squeeze && span > squeeze.targetSec ? squeeze.targetSec / span : 1;

  const map = (t) => {
    if (factor === 1 || t <= squeeze.from) return t;
    if (t <= squeeze.to) return squeeze.from + (t - squeeze.from) * factor;
    return squeeze.from + span * factor + (t - squeeze.to);
  };

  const durations = frames.map((f, i) => {
    const next = i + 1 < frames.length ? frames[i + 1].at : endAt;
    return Math.max(map(next) - map(f.at), MIN_FRAME_SEC);
  });

  return { durations, map };
}
