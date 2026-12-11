// Pure video rules for the Mixer. No React, no DOM, no audio, no fetch.

export const VIDEO_EXTENSIONS = ['.mp4', '.m4v', '.mov', '.webm'];
export const MAX_VIDEO_BYTES = 314572800; // 300 MB
export const MAX_VIDEO_SECONDS = 600;

export function isVideoName(name) {
  if (typeof name !== 'string') return false;
  const lower = name.toLowerCase();
  return VIDEO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

// videoRejection(name, size) returns '' for an acceptable video, otherwise one
// of the three exact messages. The extension is checked first, then the size,
// then the empty file.
export function videoRejection(name, size) {
  if (!isVideoName(name)) return 'Video must be MP4, M4V, MOV or WebM.';
  if (size > MAX_VIDEO_BYTES) return 'Video is larger than 300 MB.';
  if (!size) return 'Video file is empty.';
  return '';
}

// videoTargetSec(positionSec, offsetSec, durationSec) maps the transport
// position to the video's own time: t = position - offset. visible is true
// while 0 <= t < duration; sec is t clamped to [0, duration].
export function videoTargetSec(positionSec, offsetSec, durationSec) {
  const t = positionSec - offsetSec;
  return { sec: Math.min(Math.max(t, 0), durationSec), visible: t >= 0 && t < durationSec };
}

// needsResync(currentSec, targetSec) is true when the two differ by more than
// 0.1 s, the tolerance the video element is allowed to drift before it is
// corrected.
export function needsResync(currentSec, targetSec) {
  return Math.abs(currentSec - targetSec) > 0.1;
}

// videoRailWidth(aspect, baseHeight = 240, min = 200, max = 420) is the width
// of the video rail for a picture baseHeight tall: baseHeight * aspect, rounded,
// clamped to min..max. A non-finite or non-positive aspect falls back to 16:9,
// so a missing metadata event still gives a usable rail.
export function videoRailWidth(aspect, baseHeight = 240, min = 200, max = 420) {
  const ratio = Number.isFinite(aspect) && aspect > 0 ? aspect : 16 / 9;
  return Math.min(max, Math.max(min, Math.round(baseHeight * ratio)));
}