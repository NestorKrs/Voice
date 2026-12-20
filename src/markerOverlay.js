// Cut markers for the Mixer voice lane, derived from the same store and key
// the clip editor uses. Pure: no storage, no audio, no React.
export function markerOverlay({ markers, rate, startSec, endSec }) {
  if (!Number.isFinite(rate) || rate <= 0) return [];
  if (!Number.isFinite(startSec) || !Number.isFinite(endSec)) return [];
  if (endSec <= startSec) return [];
  const valid = (Array.isArray(markers) ? markers : [])
    .filter((marker) => Number.isFinite(marker) && marker >= 0)
    .sort((a, b) => a - b);
  return valid
    .map((marker, index) => ({
      index: index + 1,
      sec: marker / rate,
      pct: ((marker / rate - startSec) / (endSec - startSec)) * 100,
    }))
    .filter((entry) => entry.sec >= startSec && entry.sec <= endSec);
}