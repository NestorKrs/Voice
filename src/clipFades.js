// Per-clip linear fades for the clip editor. A fade is { inN, outN }: whole
// samples of linear fade-in at the clip start and linear fade-out at the clip
// end. There is one fade per clip (clips = markers.length + 1), indexed like
// the clip list. Every function is pure: it returns new arrays and objects and
// never mutates its inputs.

const ZERO = { inN: 0, outN: 0 };

function zeroFade() {
  return { inN: 0, outN: 0 };
}

function firstDiff(a, b, fallback) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i += 1) {
    if (a[i] !== b[i]) return i;
  }
  return fallback;
}

export function createFades(count) {
  const fades = [];
  for (let i = 0; i < count; i += 1) fades.push(zeroFade());
  return fades;
}

export function clipLengths(markers, total) {
  if (total <= 0) return [];
  const bounds = [0, ...markers, total];
  const lengths = [];
  for (let i = 1; i < bounds.length; i += 1) lengths.push(bounds[i] - bounds[i - 1]);
  return lengths;
}

export function setFade(fades, index, which, samples, length) {
  if (!Number.isInteger(index) || index < 0 || index >= fades.length) return fades;
  if (which !== 'in' && which !== 'out') return fades;
  const fade = fades[index];
  const key = which === 'in' ? 'inN' : 'outN';
  const other = which === 'in' ? 'outN' : 'inN';
  const max = Math.max(0, length - fade[other]);
  const value = Math.min(max, Math.max(0, Math.round(samples)));
  if (fade[key] === value) return fades;
  const next = fades.slice();
  next[index] = { ...fade, [key]: value };
  return next;
}

export function realignFades(fades, oldMarkers, newMarkers, total) {
  const oldCount = oldMarkers.length + 1;
  const padded = [];
  for (let i = 0; i < oldCount; i += 1) {
    const fade = fades[i];
    padded.push(fade ? { inN: fade.inN, outN: fade.outN } : zeroFade());
  }

  const newCount = newMarkers.length + 1;
  let kept;
  if (newMarkers.length === oldMarkers.length) {
    kept = padded.slice(0, newCount);
  } else if (newMarkers.length === oldMarkers.length + 1) {
    const p = firstDiff(oldMarkers, newMarkers, oldMarkers.length);
    kept = [];
    for (let i = 0; i < p; i += 1) kept.push(padded[i]);
    const old = padded[p] || ZERO;
    kept.push({ inN: old.inN, outN: 0 });
    kept.push({ inN: 0, outN: old.outN });
    for (let i = p + 1; i < oldCount; i += 1) kept.push(padded[i]);
  } else if (newMarkers.length === oldMarkers.length - 1) {
    const p = firstDiff(oldMarkers, newMarkers, newMarkers.length);
    kept = [];
    for (let i = 0; i < p; i += 1) kept.push(padded[i]);
    const left = padded[p] || ZERO;
    const right = padded[p + 1] || ZERO;
    kept.push({ inN: left.inN, outN: right.outN });
    for (let i = p + 2; i < oldCount; i += 1) kept.push(padded[i]);
  } else {
    kept = createFades(newCount);
  }

  const lengths = clipLengths(newMarkers, total);
  const out = [];
  for (let i = 0; i < newCount; i += 1) {
    const length = lengths[i] || 0;
    const fade = kept[i] || ZERO;
    const inN = Math.min(fade.inN, length);
    const outN = Math.min(fade.outN, length - inN);
    out.push({ inN, outN });
  }
  return out;
}

export function fadeGain(fade, length, offset) {
  const at = Math.min(length, Math.max(0, offset));
  const gIn = fade.inN > 0 ? Math.min(1, at / fade.inN) : 1;
  const gOut = fade.outN > 0 ? Math.min(1, (length - at) / fade.outN) : 1;
  return Math.min(gIn, gOut);
}

export function hasAnyFade(fades) {
  return fades.some((fade) => fade.inN > 0 || fade.outN > 0);
}

export function toExportFades(fades) {
  return fades.map((fade) => ({ inN: Math.round(fade.inN), outN: Math.round(fade.outN) }));
}