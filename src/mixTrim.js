// Pure trim maths for the Mixer's music clip. No audio, no React.

export const MIN_TRIM_SECONDS = 0.1;

// Keeps a trim range inside [0, totalSec] and at least MIN_TRIM_SECONDS wide.
// Non-finite input means "the whole clip"; reversed values are swapped first.
export function clampTrim({ startSec, endSec, totalSec } = {}) {
  if (!Number.isFinite(totalSec) || totalSec <= 0) return { startSec: 0, endSec: 0 };
  if (totalSec < MIN_TRIM_SECONDS) return { startSec: 0, endSec: totalSec };
  if (!Number.isFinite(startSec) || !Number.isFinite(endSec)) {
    return { startSec: 0, endSec: totalSec };
  }
  let start = Math.min(startSec, endSec);
  let end = Math.max(startSec, endSec);
  start = Math.min(Math.max(start, 0), totalSec);
  end = Math.min(Math.max(end, 0), totalSec);
  if (end - start < MIN_TRIM_SECONDS) {
    end = Math.min(start + MIN_TRIM_SECONDS, totalSec);
    start = Math.max(end - MIN_TRIM_SECONDS, 0);
  }
  return { startSec: start, endSec: end };
}

export function trimmedSeconds(startSec, endSec) {
  return Math.max(endSec - startSec, 0);
}

// A fresh Float32Array copy of samples between startSec and endSec.
export function sliceTrim(samples, rate, startSec, endSec) {
  const source = samples instanceof Float32Array ? samples : Float32Array.from(samples);
  const from = Math.min(Math.max(Math.round(startSec * rate), 0), source.length);
  const to = Math.min(Math.max(Math.round(endSec * rate), 0), source.length);
  if (to <= from) return new Float32Array(0);
  return source.slice(from, to);
}