// Linear gain breakpoints for the per-clip fades over a sample range. Pure:
// no globals, no Date, no Web Audio. Every gain comes from fadeGain in
// clipFades.js so the plan cannot drift from the fades applied to the audio.
import { fadeGain } from './clipFades.js';

export function fadePlan(segments, fades, fromSample, toSample) {
  if (!(fromSample < toSample)) return [];

  const points = [];
  for (let i = 0; i < segments.length; i += 1) {
    const segment = segments[i];
    if (!segment) continue;
    const { start, end } = segment;
    if (!(end > start) || end <= fromSample || start >= toSample) continue;

    const fade = fades[i] || { inN: 0, outN: 0 };
    const length = end - start;
    const edges = [];
    if (fade.inN > 0) edges.push(start, start + fade.inN);
    if (fade.outN > 0) edges.push(end - fade.outN, end);
    for (const edge of edges) {
      const sample = Math.min(toSample, Math.max(fromSample, edge));
      points.push({ sample, gain: fadeGain(fade, length, sample - start) });
    }
  }

  if (!points.some((point) => point.sample === fromSample)) {
    points.push({ sample: fromSample, gain: 1 });
  }
  if (!points.some((point) => point.sample === toSample)) {
    points.push({ sample: toSample, gain: 1 });
  }

  const indexed = points.map((point, index) => ({ point, index }));
  indexed.sort((a, b) => a.point.sample - b.point.sample || a.index - b.index);
  return indexed.map(({ point }) => point);
}
