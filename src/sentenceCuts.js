// Sentence cuts for the clip editor. Pure: no DOM, no audio, no imports of
// App code. The caller passes the sentence character offsets and the alignment
// function as plain data; this module turns them into sample positions.

// Turns sentence end character offsets into sorted unique sample positions.
// `total` is the audio length in samples. Every cut is inside (0, total) and
// at least minGapMs (default 200) from the previous cut, from 0 and from the
// end. Returns { cuts, skipped }, where skipped counts every dropped position
// (outside the bounds, too close, or a duplicate).
export function cutsAtSentences({ sentenceEnds, indexToTime, total, rate, minGapMs = 200 }) {
  const gap = Math.max(0, Math.round((Number(minGapMs) || 0) * rate / 1000));
  const end = Math.round(Number(total));
  const map = typeof indexToTime === 'function' ? indexToTime : () => 0;
  const list = Array.isArray(sentenceEnds) ? sentenceEnds : [];
  const positions = list
    .map((index) => Math.round(Number(map(index)) * rate))
    .filter((sample) => Number.isFinite(sample))
    .sort((a, b) => a - b);
  const cuts = [];
  const seen = new Set();
  let skipped = 0;
  for (const sample of positions) {
    if (sample <= 0 || sample >= end) { skipped += 1; continue; }
    if (sample < gap || end - sample < gap) { skipped += 1; continue; }
    const previous = cuts[cuts.length - 1];
    if (previous !== undefined && sample - previous < gap) { skipped += 1; continue; }
    if (seen.has(sample)) { skipped += 1; continue; }
    seen.add(sample);
    cuts.push(sample);
  }
  return { cuts, skipped };
}