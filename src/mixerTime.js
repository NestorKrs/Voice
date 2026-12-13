// Pure timeline pointer math. A pointer X is mapped inside a box that has its
// own left origin and width, so a lane that starts after a 208px header is
// measured from the lane, not from the full timeline. The box width and the
// view span are both needed; neither is assumed to be 100 or 0.
export function timeFromX(clientX, boxLeft, boxWidth, startSec, spanSec) {
  if (!(boxWidth > 0) || !(spanSec > 0)) return startSec;
  const x = Math.min(boxWidth, Math.max(0, clientX - boxLeft));
  return startSec + (x / boxWidth) * spanSec;
}

export function xFromTime(time, startSec, spanSec, boxWidth) {
  if (!(boxWidth > 0) || !(spanSec > 0)) return 0;
  return ((time - startSec) / spanSec) * boxWidth;
}