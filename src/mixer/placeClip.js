// lanes: one array per track (1 to 4) of { start, end } in seconds.
// A looped clip has end = limit (the timeline end).
export function placeClip({ lanes, playhead, length, limit }) {
  const free = (clips) => clips.every((c) => c.end <= playhead || c.start >= playhead + length);
  const here = lanes.findIndex(free);
  if (here >= 0 && playhead < limit) return { lane: here, start: playhead };
  for (let lane = 0; lane < lanes.length; lane += 1) {
    const start = Math.max(0, ...lanes[lane].map((c) => c.end));
    if (start < limit) return { lane, start };
  }
  return null;
}