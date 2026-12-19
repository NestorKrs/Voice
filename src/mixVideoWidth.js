// Pure video width limits for the Mixer dock. No DOM, no imports.

export const VIDEO_MIN_PX = 360;
export const VIDEO_MAX_FRACTION = 0.5;
export const LANES_MIN_PX = 420;
export const FOLDER_PANEL_PX = 280;

// videoWidthLimits(areaPx, reservedPx = 0, maxPx = null) -> { min, max }.
// When areaPx is not finite or not > 0, both min and max are 360.
// Otherwise hi is half the area (floored), roomy is the area minus the
// reserved folder-panel width and the minimum lanes width, and max is
// clamped to at least 360 and no more than hi or roomy. A finite maxPx
// caps that result instead, and can sit below the 360 floor (the portrait
// lane-height fill is 280). min is 360 or max, whichever is smaller.
export function videoWidthLimits(areaPx, reservedPx = 0, maxPx = null) {
  if (!Number.isFinite(areaPx) || !(areaPx > 0)) return { min: VIDEO_MIN_PX, max: VIDEO_MIN_PX };
  const hi = Math.floor(areaPx * VIDEO_MAX_FRACTION);
  const reserved = Number.isFinite(reservedPx) ? reservedPx : 0;
  const roomy = areaPx - reserved - LANES_MIN_PX;
  const limited = Math.min(hi, roomy);
  const max = Number.isFinite(maxPx) && maxPx > 0 ? Math.min(limited, maxPx) : Math.max(VIDEO_MIN_PX, limited);
  const min = Math.min(VIDEO_MIN_PX, max);
  return { min, max };
}

// videoWidthPx(value, areaPx, reservedPx = 0, maxPx = null) -> pixel width.
// value is the slider value 0 to 100; a non-finite or non-number counts as 0,
// then clamped to 0..100. The result is min + (max - min) * value / 100,
// rounded to the nearest pixel, using videoWidthLimits. maxPx caps the
// result's maximum and may be below the 360 minimum.
export function videoWidthPx(value, areaPx, reservedPx = 0, maxPx = null) {
  const v = Number.isFinite(value) && typeof value === 'number' ? value : 0;
  const clamped = Math.min(100, Math.max(0, v));
  const { min, max } = videoWidthLimits(areaPx, reservedPx, maxPx);
  return Math.round(min + (max - min) * clamped / 100);
}
