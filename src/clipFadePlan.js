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
    const clamp = (sample) => Math.min(toSample, Math.max(fromSample, sample));
    // Every overlapping clip gets explicit edges, so a clip with no fades
    // returns to gain 1 at the cut instead of inheriting the previous ramp.
    points.push({ sample: clamp(start), gain: fadeGain(fade, length, clamp(start) - start) });
    if (fade.inN > 0) {
      const sample = clamp(start + fade.inN);
      points.push({ sample, gain: fadeGain(fade, length, sample - start) });
    }
    if (fade.outN > 0) {
      const sample = clamp(end - fade.outN);
      points.push({ sample, gain: fadeGain(fade, length, sample - start) });
    }
    points.push({ sample: clamp(end), gain: fadeGain(fade, length, clamp(end) - start) });
  }

  if (!points.some((point) => point.sample === fromSample)) {
    points.push({ sample: fromSample, gain: 1 });
  }
  if (!points.some((point) => point.sample === toSample)) {
    points.push({ sample: toSample, gain: 1 });
  }

  const indexed = points.map((point, index) => ({ point, index }));
  indexed.sort((a, b) => a.point.sample - b.point.sample || a.index - b.index);
  const merged = [];
  for (const { point } of indexed) {
    const previous = merged[merged.length - 1];
    if (!previous || previous.sample !== point.sample || previous.gain !== point.gain) {
      merged.push(point);
    }
  }
  return merged;
}
