// Pure caption cue lookup. A cue is the segment that contains the time:
// start <= time < end, so a cue is empty at its end and the next one starts.
// Segments may use start/end or startSec/endSec; the mixer builds the former
// and the SRT builder normalizes the latter. Pure: no DOM, no React.
export function captionCueAt(segments, time) {
  if (!Array.isArray(segments) || !Number.isFinite(time)) return null;
  for (const segment of segments) {
    if (!segment || typeof segment !== 'object') continue;
    const start = Number(segment.start !== undefined ? segment.start : segment.startSec);
    const end = Number(segment.end !== undefined ? segment.end : segment.endSec);
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
    if (time >= start && time < end) return segment;
  }
  return null;
}