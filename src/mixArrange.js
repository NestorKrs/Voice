// Arranges clip ranges into one mono buffer for the Mixer. Pure: no DOM, no
// audio, no imports beyond the shared slice helper in clipSlices.js.
import { sliceClip } from './clipSlices.js';

export const MAX_ARRANGED_SECONDS = 600;

// Linear fades with the batch rule: fadeIn clamped to the clip length, fadeOut
// to length - fadeIn. The first sample of a fade-in is 0 and the last sample
// of a fade-out is 0, matching the clip editor's slice convention.
function applyFades(samples, fadeInN, fadeOutN) {
  const length = samples.length;
  const fadeIn = Math.min(Math.max(0, Math.round(Number(fadeInN) || 0)), length);
  const fadeOut = Math.min(Math.max(0, Math.round(Number(fadeOutN) || 0)), length - fadeIn);
  for (let i = 0; i < fadeIn; i += 1) samples[i] *= i / fadeIn;
  for (let j = 0; j < fadeOut; j += 1) samples[length - 1 - j] *= j / fadeOut;
  return samples;
}

// Places each clip at offsetSec with linear fades, sums overlaps and clamps
// the result to [-1, 1]. Indexes are clamped to the buffer, a negative offset
// cuts the front, and anything past totalSec is cut. Returns a NEW array.
export function arrangeClips({ samples, rate, clips, totalSec }) {
  const total = Math.max(0, Math.round(Number(totalSec) * rate));
  const out = new Float32Array(total);
  if (!(rate > 0) || total === 0) return out;
  const list = Array.isArray(clips) ? clips : [];
  for (const clip of list) {
    if (!clip) continue;
    const offset = Math.round(Number(clip.offsetSec) * rate);
    const drop = offset < 0 ? -offset : 0;
    const place = Math.max(0, offset);
    if (place >= total) continue;
    const faded = applyFades(
      sliceClip(samples, Number(clip.startSample) + drop, clip.endSample, 0),
      clip.fadeInN,
      clip.fadeOutN,
    );
    if (faded.length === 0) continue;
    const length = Math.min(faded.length, total - place);
    for (let i = 0; i < length; i += 1) out[place + i] += faded[i];
  }
  for (let i = 0; i < out.length; i += 1) out[i] = Math.min(1, Math.max(-1, out[i]));
  return out;
}

// Offsets back to back in clip order with gapSec between them, first at 0.
// Returns new clips; the input is not modified.
export function defaultLayout(clips, rate, gapSec) {
  const list = Array.isArray(clips) ? clips : [];
  const gap = Math.max(0, Number(gapSec) || 0);
  let cursor = 0;
  return list.map((clip) => {
    const length = Math.max(0, (Number(clip.endSample) - Number(clip.startSample)) / rate);
    const laid = { ...clip, offsetSec: cursor };
    cursor += length + gap;
    return laid;
  });
}

// End of the latest block in seconds, with no trailing gap.
export function arrangedSeconds(clips, rate) {
  const list = Array.isArray(clips) ? clips : [];
  let end = 0;
  for (const clip of list) {
    if (!clip) continue;
    const length = Math.max(0, (Number(clip.endSample) - Number(clip.startSample)) / rate);
    end = Math.max(end, Number(clip.offsetSec) + length);
  }
  return end;
}