// Pure ruler tick maths for the Mixer's zoomed view. No DOM, no app state.

const STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];

export function formatTickLabel(sec, step) {
  if (step >= 1) {
    const whole = Math.floor(sec);
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor((whole % 3600) / 60);
    const seconds = whole % 60;
    const pad = (n) => String(n).padStart(2, '0');
    if (hours >= 1) return hours + ':' + pad(minutes) + ':' + pad(seconds);
    return minutes + ':' + pad(seconds);
  }
  const rounded = Math.round(sec * 10) / 10;
  const whole = Math.floor(rounded);
  const tenths = Math.round((rounded - whole) * 10);
  const minutes = Math.floor(whole / 60);
  const seconds = whole % 60;
  return minutes + ':' + String(seconds).padStart(2, '0') + '.' + tenths;
}

export function rulerTicks({ viewStartSec, viewSpanSec, widthPx, minGapPx = 70 } = {}) {
  const valid = (n) => Number.isFinite(n) && n > 0;
  if (!Number.isFinite(viewStartSec) || !valid(viewSpanSec) || !valid(widthPx) || !valid(minGapPx)) return [];
  let step = STEPS[STEPS.length - 1];
  for (const s of STEPS) {
    if ((s / viewSpanSec) * widthPx >= minGapPx) { step = s; break; }
  }
  const endSec = viewStartSec + viewSpanSec;
  const ticks = [];
  for (let k = Math.ceil(viewStartSec / step - 1e-9); ; k += 1) {
    const sec = Math.round(k * step * 1000) / 1000 + 0;
    if (sec > endSec + 1e-9) break;
    ticks.push({ sec, x: ((sec - viewStartSec) / viewSpanSec) * widthPx, label: formatTickLabel(sec, step) });
  }
  return ticks;
}
