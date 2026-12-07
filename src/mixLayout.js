// Pure layout helpers for the Mixer strip. No DOM, no audio.

export function clipLayout({ offsetSec, startSec, endSec, durationSec } = {}) {
  const offset = Number.isFinite(offsetSec) ? offsetSec : 0;
  const start = Number.isFinite(startSec) ? startSec : 0;
  const end = Number.isFinite(endSec) ? endSec : 0;
  const duration = Number.isFinite(durationSec) ? durationSec : 0;

  const lengthSec = Math.max(end - start, 0);
  const leftSec = offset;

  let leftPct = 0;
  let widthPct = 0;
  if (duration > 0) {
    leftPct = (leftSec / duration) * 100;
    widthPct = (lengthSec / duration) * 100;
  }

  return { leftSec, lengthSec, leftPct, widthPct };
}

export function peakWindow({ offsetSec, startSec, endSec, durationSec, rate, columns } = {}) {
  const offset = Number.isFinite(offsetSec) ? offsetSec : 0;
  const start = Number.isFinite(startSec) ? startSec : 0;
  const end = Number.isFinite(endSec) ? endSec : 0;
  const duration = Number.isFinite(durationSec) ? durationSec : 0;
  const r = Number.isFinite(rate) ? rate : 0;
  const cols = Number.isFinite(columns) ? columns : 0;

  const lengthSec = Math.max(end - start, 0);

  if (duration <= 0 || r <= 0 || cols <= 0 || lengthSec <= 0) {
    return null;
  }

  const x0 = (offset / duration) * cols;
  const xw = (lengthSec / duration) * cols;

  const vx0 = Math.max(0, x0);
  const vx1 = Math.min(cols, x0 + xw);

  if (vx1 <= vx0) {
    return null;
  }

  const f0 = (vx0 - x0) / xw;
  const f1 = (vx1 - x0) / xw;

  return {
    x: Math.round(vx0),
    width: Math.max(1, Math.round(vx1 - vx0)),
    sampleStart: Math.round((start + f0 * lengthSec) * r),
    sampleEnd: Math.round((start + f1 * lengthSec) * r),
  };
}