// Pure video sizing for the Mixer dock. The panel reads the video element's
// own width/height on loadedmetadata; these helpers turn them (and the
// measured available height) into the portrait fill width. Landscape, square
// and missing metadata keep the existing fixed-size behaviour (null here).
export const VIDEO_PANEL_MIN_WIDTH_PX = 280;

export function videoAspect(videoWidth, videoHeight) {
  const width = Number(videoWidth);
  const height = Number(videoHeight);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
  return width / height;
}

export function isPortraitVideo(videoWidth, videoHeight) {
  const width = Number(videoWidth);
  const height = Number(videoHeight);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return false;
  return height > width;
}

// The frame width that makes a portrait picture exactly availableHeightPx
// tall: width = height * (videoWidth / videoHeight). Null unless portrait.
export function portraitFillWidthPx({ videoWidth, videoHeight, availableHeightPx }) {
  if (!isPortraitVideo(videoWidth, videoHeight)) return null;
  const available = Number(availableHeightPx);
  if (!Number.isFinite(available) || available <= 0) return null;
  return Math.max(1, Math.round(available * videoAspect(videoWidth, videoHeight)));
}
