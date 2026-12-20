// Pure ruler tick maths for the clip editor time ruler. No DOM, no app state.
// One shared step table; result shape { sec, label, major }.
const STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];

const pad2 = (n) => String(n).padStart(2, '0');

export function formatTickLabel(sec, step) {
  if (step >= 1) {
    const whole = Math.floor(sec);
    const minutes = Math.floor(whole / 60);
    const seconds = whole % 60;
    return minutes + ':' + pad2(seconds);
  }
  const rounded = Math.round(sec * 10) / 10;
  const whole = Math.floor(rounded);
  const minutes = Math.floor(whole / 60);
  const seconds = whole % 60;
  const tenths = Math.round((rounded - whole) * 10);
  return minutes + ':' + pad2(seconds) + '.' + tenths;
}

export function rulerTicks({ startSec, endSec, widthPx }) {
  if (
    !Number.isFinite(startSec) ||
    !Number.isFinite(endSec) ||
    !Number.isFinite(widthPx) ||
    endSec <= startSec ||
    widthPx <= 0
  ) {
    return [];
  }
  const pxPerSec = widthPx / (endSec - startSec);
  let step = STEPS[STEPS.length - 1];
  for (const s of STEPS) {
    if (s * pxPerSec >= 80) {
      step = s;
      break;
    }
  }
  const ticks = [];
  const kStart = Math.ceil(startSec / step - 1e-9);
  const kEnd = Math.floor(endSec / step + 1e-9);
  for (let k = kStart; k <= kEnd; k += 1) {
    const sec = Number((k * step).toFixed(6));
    ticks.push({ sec, label: formatTickLabel(sec, step), major: true });
  }
  return ticks;
}
