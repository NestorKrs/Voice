// Pure sound-effects bus renderer for the Mixer. No DOM, no limiter here:
// contributions of all clips are added and a later mixer step limits.
// Used by renderMix (src/mixExport.js); an optional duck envelope
// (src/mixDuck.js shape) scales every contribution by voice activity.
import { sliceTrim } from './mixTrim.js';
import { normalizeSfxClip } from './mixSfx.js';
import { gainAtSample } from './mixDuck.js';

function channelsOf(buffer) {
  if (buffer instanceof Float32Array) return [buffer, buffer];
  if (Array.isArray(buffer) && buffer.length > 0) {
    const first = buffer[0];
    const second = buffer.length > 1 ? buffer[1] : first;
    return [first, second];
  }
  return null;
}

export function renderSfxBus({ clips, rate, totalSec, duckEnv } = {}) {
  if (!Number.isFinite(rate) || rate <= 0 || !Number.isFinite(totalSec) || totalSec <= 0) {
    return { left: new Float32Array(0), right: new Float32Array(0) };
  }
  const n = Math.round(totalSec * rate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const list = Array.isArray(clips) ? clips : [];

  for (const clip of list) {
    if (!clip) continue;
    const channels = channelsOf(clip.buffer);
    if (!channels) continue;
    const fullSec = channels[0].length / rate;
    const norm = normalizeSfxClip({ ...clip, fullSec, id: 'x' });
    const slices = channels.map((channel) => sliceTrim(channel, rate, norm.trimStartSec, norm.trimEndSec));
    const len = slices[0].length;
    if (len === 0) continue;

    const offsetSamples = Math.round(norm.offsetSec * rate);
    const endIdx = norm.loop ? n - offsetSamples : len;
    const fadeInSamples = Math.round(norm.fadeInSec * rate);
    const fadeOutSamples = Math.round(norm.fadeOutSec * rate);

    const from = Math.max(0, offsetSamples);
    const to = norm.loop ? n : Math.min(n, offsetSamples + len);
    for (let i = from; i < to; i += 1) {
      const j = i - offsetSamples;
      if (j < 0) continue;
      const src = norm.loop ? j % len : j;
      let fade = 1;
      if (fadeInSamples > 0 && j < fadeInSamples) fade = Math.min(fade, j / fadeInSamples);
      if (fadeOutSamples > 0 && j >= endIdx - fadeOutSamples) {
        fade = Math.min(fade, (endIdx - j) / fadeOutSamples);
      }
      const gain = norm.gain * fade * (duckEnv ? gainAtSample(duckEnv, i) : 1);
      if (src < slices[0].length) left[i] += slices[0][src] * gain;
      if (src < slices[1].length) right[i] += slices[1][src] * gain;
    }
  }

  return { left, right };
}
