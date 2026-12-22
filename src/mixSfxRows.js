// The two SFX rows inside one lane. Pure: no DOM, no CSS reads. The lane
// height in, the shared row height and the two row tops out; the rows always
// sum to the lane, so two clips fill it with no third row and no gap.

export function sfxRowLayout(laneHeight) {
  const height = Number(laneHeight);
  if (!Number.isFinite(height) || height <= 0) {
    return { laneHeight: 0, rowHeight: 0, tops: [0, 0], blockHeight: 0 };
  }
  const rowHeight = height / 2;
  return { laneHeight: height, rowHeight, tops: [0, rowHeight], blockHeight: rowHeight };
}

export function sfxRowTop(rowIndex, laneHeight) {
  const { tops } = sfxRowLayout(laneHeight);
  return tops[Math.min(Math.max(Number(rowIndex) || 0, 0), 1)];
}