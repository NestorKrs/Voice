// Renders the clip bus for preview and export. Pure: no DOM, no clock.
// Each clip carries its full-file audio, its trim and its position; the plan
// (src/mixClipPlan.js) supplies the start, the effective gain and the fades.
// A crossfade region multiplies the clip by its curve; the plan zeroes the
// fade the clip would otherwise apply inside that region. One function, one
// set of rules, shared by every clip on every track.
import { gainAtSample } from './mixDuck.js';

function channelsOf(buffer) {
  if (buffer instanceof Float32Array) return [buffer, buffer];
  if (Array.isArray(buffer) && buffer.length > 0) {
    const first = buffer[0];
    return [first, buffer.length > 1 ? buffer[1] : first];
  }
  return null;
}

function fadeAt(clip, j, endOffset, fadeInSamples, fadeOutSamples, fadeInOffset) {
  let fade = 1;
  if (fadeInSamples > 0 && j < fadeInSamples) fade = Math.min(fade, (j + fadeInOffset) / fadeInSamples);
  if (fadeOutSamples > 0 && j >= endOffset - fadeOutSamples) fade = Math.min(fade, (endOffset - j) / fadeOutSamples);
  return fade;
}

function crossfadeAt(clip, sample, rate) {
  let gain = 1;
  for (const region of clip.crossfades || []) {
    const start = region.startSec * rate;
    const end = region.endSec * rate;
    if (sample < start || sample >= end) continue;
    const step = 0.01;
    const index = Math.round((sample / rate - region.startSec) / step);
    const curve = region.curve;
    if (Array.isArray(curve) && curve.length > 0) {
      const at = Math.max(0, Math.min(curve.length - 1, index));
      gain *= curve[at];
    }
  }
  return gain;
}

// One clip, rendered over totalSec. Returns { left, right } or null when the
// clip has no audio.
export function renderClipBus(clip, rate, totalSec, duckEnv) {
  if (!Number.isFinite(rate) || rate <= 0 || !Number.isFinite(totalSec) || totalSec <= 0) return null;
  const channels = channelsOf(clip && clip.channels);
  if (!channels) return null;
  const fullSec = Number.isFinite(clip.fullSec) && clip.fullSec > 0 ? clip.fullSec : channels[0].length / rate;
  const trimStart = Math.min(Math.max(0, Number.isFinite(clip.trimStartSec) ? clip.trimStartSec : 0), fullSec);
  const trimEnd = Math.min(fullSec, Math.max(trimStart, Number.isFinite(clip.trimEndSec) ? clip.trimEndSec : fullSec));
  const length = Math.max(0, Math.round((trimEnd - trimStart) * rate));
  const trimStartSample = Math.round(trimStart * rate);
  const offsetSamples = Math.max(0, Math.round(clip.offsetSec * rate));
  const totalSamples = Math.round(totalSec * rate);
  const end = clip.loop ? totalSamples : Math.min(totalSamples, offsetSamples + length);
  const fadeInSamples = Math.round((Number.isFinite(clip.fadeInSec) ? clip.fadeInSec : 0) * rate);
  const fadeOutSamples = Math.round((Number.isFinite(clip.fadeOutSec) ? clip.fadeOutSec : 0) * rate);
  // The music path before this refactor measured its fade-in from sample 1;
  // keep that one-sample offset for track 1 so the export matches the old
  // build sample for sample. Effects use the plain zero-based ramp.
  const fadeInOffset = clip.track === 1 ? 1 : 0;
  const endOffset = end - offsetSamples;
  const gain = Number.isFinite(clip.effectiveGain) ? clip.effectiveGain : 1;
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);
  for (let i = offsetSamples; i < end; i += 1) {
    const j = i - offsetSamples;
    const source = trimStartSample + (clip.loop ? j % length : j);
    if (source >= channels[0].length) continue;
    let fade = fadeAt(clip, j, endOffset, fadeInSamples, fadeOutSamples, fadeInOffset);
    if (duckEnv) fade *= gainAtSample(duckEnv, i);
    fade *= crossfadeAt(clip, i, rate);
    const value = gain * fade;
    left[i] += channels[0][source] * value;
    right[i] += (channels[1] === channels[0] ? channels[0] : channels[1])[source] * value;
  }
  return { left, right };
}

// The whole bus: every clip added, one set of fade and crossfade rules.
export function renderClipsBus({ clips, rate, totalSec, duckEnvs } = {}) {
  const list = Array.isArray(clips) ? clips : [];
  const total = Number.isFinite(totalSec) && totalSec > 0 ? totalSec : 0;
  if (!Number.isFinite(rate) || rate <= 0 || total <= 0) {
    return { left: new Float32Array(0), right: new Float32Array(0) };
  }
  const n = Math.round(total * rate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const envs = duckEnvs instanceof Map ? duckEnvs : null;
  for (const clip of list) {
    if (!clip) continue;
    const duck = clip.duckEnv || (envs && clip.duck ? envs.get(clip.id) : null) || null;
    const rendered = renderClipBus(clip, rate, total, duck);
    if (!rendered) continue;
    for (let i = 0; i < n; i += 1) {
      left[i] += rendered.left[i];
      right[i] += rendered.right[i];
    }
  }
  return { left, right };
}