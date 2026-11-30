// Left/Right seek maths (task 2.83b). Pure: no audio, no DOM, no requests.
// A nudge is clamped to what is already loaded, so a forward target past the
// last ready audio stops at the end and a backward target stops at 0.

export function nudgeTarget(position, total, deltaSeconds) {
  const from = Number.isFinite(position) ? position : 0;
  const length = Number.isFinite(total) && total > 0 ? total : 0;
  const wanted = from + deltaSeconds;
  if (wanted <= 0) return 0;
  if (wanted >= length) return length;
  return wanted;
}