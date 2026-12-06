// Scroll timing for reel recordings: an even glide from the top of the
// results to the bottom at reading pace. Long results speed up instead of
// making the reel run long — scrolling never takes more than maxSec.

export function scrollPlan({ startY, endY, viewportHeight, pxPerSec = 120, maxSec = 60, stepMs = 50 }) {
  const target = endY - viewportHeight;
  const distance = target - startY;
  if (distance <= 0) return { steps: [], stepMs, durationSec: 0 };

  const durationSec = Math.min(distance / pxPerSec, maxSec);
  const count = Math.max(1, Math.round((durationSec * 1000) / stepMs));
  const steps = [];
  for (let i = 1; i <= count; i++) {
    steps.push(Math.round(startY + (distance * i) / count));
  }
  return { steps, stepMs, durationSec };
}
