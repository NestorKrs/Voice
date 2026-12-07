// Pure drag maths for the Mixer. No React, no DOM, no audio.
// Used by trim handles (left/right) and fade handles (in/out).

import { MIN_TRIM_SECONDS } from './mixTrim.js';

// Convert pixel delta to seconds. Returns 0 for non-finite inputs or zero pxPerSec.
export function pxToSec(dPx, pxPerSec) {
  if (!Number.isFinite(dPx) || !Number.isFinite(pxPerSec) || pxPerSec <= 0) return 0;
  return dPx / pxPerSec;
}

// Left trim handle drag: start and offset move together by the same dSec.
// The actual delta is clamped so BOTH startSec and offsetSec stay in their limits.
export function trimDragLeft({ startSec0, endSec0, offsetSec0, dSec, offsetMin = -60, offsetMax = 60 } = {}) {
  const d = Number.isFinite(dSec) ? dSec : 0;

  // startSec limits: [0, endSec0 - MIN_TRIM_SECONDS]
  const maxStart = Math.max(endSec0 - MIN_TRIM_SECONDS, 0);
  const minStart = 0;
  const maxStartD = maxStart - startSec0;
  const minStartD = minStart - startSec0;

  // offsetSec limits: [offsetMin, offsetMax]
  const maxOffsetD = offsetMax - offsetSec0;
  const minOffsetD = offsetMin - offsetSec0;

  // Actual delta must satisfy BOTH constraints
  let actualD = d;
  if (d > 0) {
    actualD = Math.min(d, maxStartD, maxOffsetD);
  } else if (d < 0) {
    actualD = Math.max(d, minStartD, minOffsetD);
  }

  const startSec = startSec0 + actualD;
  const offsetSec = offsetSec0 + actualD;

  return { startSec, endSec: endSec0, offsetSec };
}

// Right trim handle drag: only endSec changes. Offset and startSec stay fixed.
export function trimDragRight({ startSec0, endSec0, offsetSec0, dSec, totalSec } = {}) {
  const d = Number.isFinite(dSec) ? dSec : 0;
  const minEnd = startSec0 + MIN_TRIM_SECONDS;
  const maxEnd = Math.min(Number.isFinite(totalSec) ? totalSec : endSec0, Number.isFinite(totalSec) ? totalSec : endSec0);
  const endSec = Math.min(Math.max(endSec0 + d, minEnd), maxEnd);
  return { startSec: startSec0, endSec, offsetSec: offsetSec0 };
}

// Fade handle drag: 'in' or 'out'. Pointer right grows fade in; pointer left grows fade out.
// Result rounded to 0.01s, clamped to [0, clipSec - otherFadeSec].
// If clipSec or otherFadeSec is non-finite, max is 0 (no fade possible).
export function fadeDrag({ edge, fadeSec0, dSec, clipSec, otherFadeSec } = {}) {
  const d = Number.isFinite(dSec) ? dSec : 0;
  const c = Number.isFinite(clipSec) ? clipSec : NaN;
  const o = Number.isFinite(otherFadeSec) ? otherFadeSec : NaN;
  const max = (Number.isFinite(c) && Number.isFinite(o)) ? Math.max(0, c - o) : 0;
  let raw;
  if (edge === 'in') {
    // Pointer moves right (d > 0) → fade in grows
    raw = fadeSec0 + d;
  } else if (edge === 'out') {
    // Pointer moves LEFT (d < 0) → fade out grows. So raw = fadeSec0 - d.
    raw = fadeSec0 - d;
  } else {
    raw = fadeSec0;
  }
  const rounded = Math.round(raw * 100) / 100;
  return Math.min(max, Math.max(0, rounded));
}