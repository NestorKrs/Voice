export const STORE_KEY = 'voice.mixerPosition.v1';

const finite = (value) => typeof value === 'number' && Number.isFinite(value);

export function readMixerPosition(storage) {
  let raw;
  try {
    const target = typeof storage === 'function' ? storage() : storage;
    raw = target.getItem(STORE_KEY);
  } catch {
    return null;
  }
  if (typeof raw !== 'string' || raw === '') return null;
  try {
    const value = JSON.parse(raw);
    if (!value || !finite(value.viewStartSec) || !finite(value.viewSpanSec)
      || !finite(value.positionSec) || !finite(value.rate) || value.rate <= 0) return null;
    return {
      viewStartSec: Math.max(0, value.viewStartSec),
      viewSpanSec: Math.max(0, value.viewSpanSec),
      positionSec: Math.max(0, value.positionSec),
      rate: value.rate,
    };
  } catch {
    return null;
  }
}

export function writeMixerPosition(storage, { view, positionSec, rate }) {
  if (!view || !finite(view.start) || !finite(view.span) || !finite(positionSec)
    || !finite(rate) || rate <= 0) return false;
  try {
    const target = typeof storage === 'function' ? storage() : storage;
    target.setItem(STORE_KEY, JSON.stringify({
      viewStartSec: view.start / rate,
      viewSpanSec: view.span / rate,
      positionSec: Math.max(0, positionSec),
      rate,
    }));
    return true;
  } catch {
    return false;
  }
}

export function restoreMixerPosition(saved, totalSamples, durationSec, rate) {
  if (!saved || !finite(totalSamples) || totalSamples <= 0 || !finite(durationSec)
    || durationSec < 0 || !finite(rate) || rate <= 0) return null;
  const span = Math.min(totalSamples, Math.max(0, Math.round(saved.viewSpanSec * rate)));
  const boundedSpan = span || totalSamples;
  const start = Math.min(totalSamples - boundedSpan, Math.max(0, Math.round(saved.viewStartSec * rate)));
  return {
    view: { start, span: boundedSpan },
    positionSec: Math.min(durationSec, Math.max(0, saved.positionSec)),
  };
}
