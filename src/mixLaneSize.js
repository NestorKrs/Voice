// Lane height from the video size slider. Pure ESM, no imports.

export const BASE_LANE_PX = 140;

// The slider minimum gives today's 140 px and the maximum gives 280 px.
// A non-finite size, min or max, or an inverted range, falls back to the base.
export function laneHeightPx(size, min, max) {
  if (!Number.isFinite(size) || !Number.isFinite(min) || !Number.isFinite(max) || max <= min) return BASE_LANE_PX;
  const t = Math.min(1, Math.max(0, (size - min) / (max - min)));
  return Math.round(BASE_LANE_PX * (1 + t));
}