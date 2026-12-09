// Pure edge-crop maths for the Mixer. No React, no DOM, no audio.

function round3(x) {
  return Math.round(x * 1000) / 1000;
}

// edgeCropMove handles dragging a block left past the lane start (offset 0).
// When the drag would move the block left of 0, the overshoot becomes trimStart.
// offset0: starting offset (can be negative from old state/undo, non-finite counts as 0)
// trimStart0: starting trim start
// trimEnd0: starting trim end
// dSec: delta in seconds (negative = drag left)
// minTrim: minimum trim length (MIN_TRIM_SECONDS)
// Returns { offsetSec, trimStartSec }.
// When total >= 0: offsetSec = round3(total), trimStartSec = trimStart0.
// When total < 0: offsetSec = 0, trimStartSec = min(round3(trimStart0 - total), trimEnd0 - minTrim) (never below trimStart0).
// Non-finite input returns starting values { offsetSec: offset0, trimStartSec: trimStart0 }.
export function edgeCropMove({ offset0, trimStart0, trimEnd0, dSec, minTrim } = {}) {
  const o = Number.isFinite(offset0) ? offset0 : 0;
  const ts = Number.isFinite(trimStart0) ? trimStart0 : 0;
  const te = Number.isFinite(trimEnd0) ? trimEnd0 : 0;
  const d = Number.isFinite(dSec) ? dSec : NaN;
  const mt = Number.isFinite(minTrim) ? minTrim : 0;

  if (!Number.isFinite(d)) {
    return { offsetSec: o, trimStartSec: ts };
  }

  const total = o + d;
  if (total >= 0) {
    return { offsetSec: round3(total), trimStartSec: ts };
  }

  // total < 0: crop the left edge
  const newTrimStart = Math.min(round3(ts - total), te - mt);
  return { offsetSec: 0, trimStartSec: Math.max(newTrimStart, ts) };
}