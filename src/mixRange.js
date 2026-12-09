// Pure preview-range maths for the Mixer. All values here are in SECONDS;
// the panel converts to samples for the view and never passes seconds to a
// clipView helper. No DOM, no Date, inputs are never mutated.
export const MIN_RANGE_SECONDS = 0.1;

const round3 = (value) => Math.round(value * 1000) / 1000;
const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);

export function normalizeRange(range, mixSec) {
  if (!range || typeof range !== 'object') return null;
  if (!isFiniteNumber(range.inSec) || !isFiniteNumber(range.outSec)) return null;
  if (!isFiniteNumber(mixSec) || mixSec <= 0) return null;
  let inSec = Math.min(mixSec, Math.max(0, round3(range.inSec)));
  let outSec = Math.min(mixSec, Math.max(0, round3(range.outSec)));
  if (inSec > outSec) {
    const swap = inSec;
    inSec = outSec;
    outSec = swap;
  }
  if (outSec - inSec < MIN_RANGE_SECONDS - 1e-9) return null;
  return { inSec, outSec };
}

export function setIn(range, posSec, mixSec) {
  if (!range || typeof range !== 'object' || !isFiniteNumber(range.outSec) || posSec >= range.outSec) {
    return normalizeRange({ inSec: posSec, outSec: mixSec }, mixSec);
  }
  return normalizeRange({ inSec: posSec, outSec: range.outSec }, mixSec);
}

export function setOut(range, posSec, mixSec) {
  if (!range || typeof range !== 'object' || !isFiniteNumber(range.inSec) || posSec <= range.inSec) {
    return normalizeRange({ inSec: 0, outSec: posSec }, mixSec);
  }
  return normalizeRange({ inSec: range.inSec, outSec: posSec }, mixSec);
}

export function clearRange() {
  return null;
}

export function loopTarget({ positionSec, range, mixSec, enabled } = {}) {
  if (!enabled) return null;
  if (!isFiniteNumber(mixSec) || mixSec <= 0) return null;
  const end = range ? range.outSec : mixSec;
  const start = range ? range.inSec : 0;
  if (!isFiniteNumber(positionSec) || !isFiniteNumber(end) || !isFiniteNumber(start)) return null;
  return positionSec >= end - 0.02 ? start : null;
}

export function startPosition({ positionSec, range, enabled } = {}) {
  if (enabled && range && isFiniteNumber(range.inSec) && isFiniteNumber(range.outSec)) {
    if (positionSec < range.inSec || positionSec >= range.outSec) return range.inSec;
  }
  return positionSec;
}

function copySlice(source, startIdx, endIdx) {
  const part = source.subarray ? source.subarray(startIdx, endIdx) : source.slice(startIdx, endIdx);
  return Float32Array.from(part);
}

export function sliceRange(left, right, rate, range) {
  const leftLength = left ? left.length : 0;
  const rightLength = right ? right.length : 0;
  if (!left || !right || leftLength !== rightLength) throw new Error('Range is outside the mix.');
  if (!range) {
    return { left: copySlice(left, 0, leftLength), right: copySlice(right, 0, rightLength) };
  }
  const startIdx = Math.min(leftLength, Math.max(0, Math.round(range.inSec * rate)));
  const endIdx = Math.min(leftLength, Math.max(0, Math.round(range.outSec * rate)));
  if (endIdx - startIdx <= 0) throw new Error('Range is outside the mix.');
  return { left: copySlice(left, startIdx, endIdx), right: copySlice(right, startIdx, endIdx) };
}

const fmtSeconds = (value) => String(round3(value));

export function rangeSuffix(range) {
  if (!range || !isFiniteNumber(range.inSec) || !isFiniteNumber(range.outSec)) return '';
  return '-' + fmtSeconds(range.inSec) + '-' + fmtSeconds(range.outSec);
}
