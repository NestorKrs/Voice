// Pure snap maths for the Mixer. No React, no DOM, no audio.

export const SNAP_PX = 12;

// Snap valueSec to the nearest finite target when within thresholdSec.
// On a tie the smaller target wins.
export function snapSeconds(valueSec, targetsSec, thresholdSec) {
  if (!Number.isFinite(valueSec)) return { value: 0, snapped: false, target: null };
  if (!Array.isArray(targetsSec) || targetsSec.length === 0) return { value: valueSec, snapped: false, target: null };
  if (!Number.isFinite(thresholdSec) || thresholdSec < 0) return { value: valueSec, snapped: false, target: null };
  let best = null;
  let bestDist = Infinity;
  for (const target of targetsSec) {
    if (!Number.isFinite(target)) continue;
    const dist = Math.abs(target - valueSec);
    if (dist < bestDist || (dist === bestDist && best !== null && target < best)) {
      best = target;
      bestDist = dist;
    }
  }
  if (best === null || bestDist > thresholdSec) return { value: valueSec, snapped: false, target: null };
  return { value: best, snapped: true, target: best };
}

// Snap whichever clip edge is closer to a lane end: left edge to 0 or
// right edge (offsetSec + lengthSec) to durationSec.
export function snapClipOffset({ offsetSec, lengthSec, durationSec, thresholdSec } = {}) {
  const offset = Number.isFinite(offsetSec) ? offsetSec : 0;
  const length = Number.isFinite(lengthSec) ? lengthSec : 0;
  const duration = Number.isFinite(durationSec) ? durationSec : 0;
  const threshold = Number.isFinite(thresholdSec) ? thresholdSec : 0;
  if (duration <= 0) return { offsetSec: offset, snapped: null };
  const leftDist = Math.abs(offset);
  const rightDist = Math.abs(offset + length - duration);
  const leftOk = leftDist <= threshold;
  const rightOk = rightDist <= threshold;
  if (leftOk && rightOk) {
    return rightDist < leftDist
      ? { offsetSec: duration - length, snapped: 'right' }
      : { offsetSec: 0, snapped: 'left' };
  }
  if (leftOk) return { offsetSec: 0, snapped: 'left' };
  if (rightOk) return { offsetSec: duration - length, snapped: 'right' };
  return { offsetSec: offset, snapped: null };
}
