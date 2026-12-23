// Sentence cuts for the clip editor. Pure: no DOM, no audio, no imports of
// App code. The caller passes the sentence character offsets and the alignment
// function as plain data; this module turns them into sample positions.
import { findSilences } from './silenceMap.js';

// Turns sentence end character offsets into sorted unique sample positions.
// `total` is the part length in samples. Every cut is inside (0, total) and
// at least minGapMs (default 200) from the previous cut, from 0 and from the
// end. A cut is only kept when its sentence end falls inside one of the
// `silences` (in seconds, same base as indexToTime); it sits at the middle of
// that pause. A boundary with no matching pause gets no cut and is not a cut.
// `offset` shifts the returned samples by the part's start in whole-text scope.
// Returns { cuts, skipped, matched }, where skipped counts every dropped
// position (outside the bounds, too close, or a duplicate) and matched counts
// the sentence ends that found a pause.
export function cutsAtSentences({ sentenceEnds, indexToTime, total, rate, minGapMs = 200, silences = [], offset = 0 }) {
  const gap = Math.max(0, Math.round((Number(minGapMs) || 0) * rate / 1000));
  const partEnd = Math.round(Number(total));
  const map = typeof indexToTime === 'function' ? indexToTime : () => 0;
  const list = Array.isArray(sentenceEnds) ? sentenceEnds : [];
  const pauseList = Array.isArray(silences) ? silences : [];
  const positions = [];
  let matched = 0;
  for (const index of list) {
    const time = Number(map(index));
    if (!Number.isFinite(time)) continue;
    const pause = pauseList.find((silence) => silence && time >= silence.start && time <= silence.end);
    if (!pause) continue;
    matched += 1;
    positions.push(Math.round(((pause.start + pause.end) / 2) * rate));
  }
  positions.sort((a, b) => a - b);
  const cuts = [];
  const placed = [];
  const seen = new Set();
  let skipped = 0;
  for (const sample of positions) {
    if (sample <= 0 || sample >= partEnd) { skipped += 1; continue; }
    if (sample < gap || partEnd - sample < gap) { skipped += 1; continue; }
    const previous = placed[placed.length - 1];
    if (previous !== undefined && sample - previous < gap) { skipped += 1; continue; }
    if (seen.has(sample)) { skipped += 1; continue; }
    seen.add(sample);
    placed.push(sample);
    cuts.push(sample + offset);
  }
  return { cuts, skipped, matched };
}

// Pause-based cuts for the clip editor. Pure: no DOM, no audio, no imports of
// App code. For each part, calls findSilences with minSilence = CUT_MIN_PAUSE_SEC
// (0.3 s) and adds a cut in the middle of every pause. No text or alignment.
// Skips cuts within CUT_MIN_GAP_SEC (0.2 s) of an existing cut or of the start/end.
// One undo step. Returns { cuts, skipped, message }.
export const CUT_MIN_PAUSE_SEC = 0.3;
export const CUT_MIN_GAP_SEC = 0.2;

export function cutsAtPauses({ offsets, audio, total, rate, cuts }) {
  const gap = Math.round(CUT_MIN_GAP_SEC * rate);
  const partEnd = Math.round(total);
  const existingMarkers = cuts ? cuts.markers : [];
  const allCuts = [];
  let skipped = 0;
  for (let i = 0; i < offsets.length; i += 1) {
    const start = offsets[i];
    const end = i + 1 < offsets.length ? offsets[i + 1] : total;
    if (end <= start) continue;
    const partSamples = audio.samples.subarray(start, end);
    const silenceResult = findSilences(partSamples, rate, { minSilence: CUT_MIN_PAUSE_SEC });
    for (const pause of silenceResult.silences) {
      const mid = Math.round(((pause.start + pause.end) / 2) * rate) + start;
      if (mid <= 0 || mid >= partEnd) { skipped += 1; continue; }
      if (mid < gap || partEnd - mid < gap) { skipped += 1; continue; }
      const tooClose = existingMarkers.some((marker) => Math.abs(marker - mid) < gap);
      if (tooClose) { skipped += 1; continue; }
      const alreadyInAll = allCuts.some((c) => Math.abs(c - mid) < gap);
      if (alreadyInAll) { skipped += 1; continue; }
      allCuts.push(mid);
    }
  }
  allCuts.sort((a, b) => a - b);
  return { cuts: allCuts, skipped, message: allCuts.length > 0 ? `Added ${allCuts.length} cuts at pauses.` : `No pause of ${CUT_MIN_PAUSE_SEC} s or longer.` };
}